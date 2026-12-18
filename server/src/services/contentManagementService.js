import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ManagedSubject,
  ManagedMcq,
  ManagedFlashcard,
  ManagedStudyMaterial,
  ManagedCodingProblem,
  ContentVersion,
} from '../models/ManagedContent.js';
import { isDbConnected } from '../config/database.js';
import { dataService } from './dataService.js';
import { CANONICAL_SUBJECTS } from '../../../shared/data/curriculumCatalog.js';
import { canonicalMcqsData } from '../../../shared/data/mcqBank.js';
import { canonicalFlashcardsData } from '../../../shared/data/flashcardBank.js';
import { codingProblemsCatalog } from '../../../shared/data/codingBank.js';
import {
  upsertMcqBankItem,
  replaceMcqBankFromDb,
} from './mcqBankService.js';
import {
  upsertFlashcardBankItem,
  replaceFlashcardBankFromDb,
  resolveCanonicalSubjectKey,
} from './flashcardBankService.js';
import {
  getAuthoritativeProblemForExecution,
  upsertCodingBankItem,
  replaceCodingBankFromDb,
} from './codingBankService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_ROOT = path.resolve(__dirname, '../../../client/src/content');

const ENTITY_MODELS = {
  subjects: ManagedSubject,
  mcqs: ManagedMcq,
  flashcards: ManagedFlashcard,
  materials: ManagedStudyMaterial,
  coding: ManagedCodingProblem,
};

// In-memory stores (seeded lazily from canonical code banks when MongoDB is disconnected)
const memStores = {
  subjects: new Map(),
  mcqs: new Map(),
  flashcards: new Map(),
  materials: new Map(),
  coding: new Map(),
};
const memVersions = [];
let memSeeded = false;
let memSeq = 0;
let dbCacheSynced = false;
let dbSyncPromise = null;

export function invalidatePublishedContentCache() {
  dbCacheSynced = false;
}

function parseSimpleYamlFrontmatter(rawText) {
  const match = String(rawText || '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: String(rawText || '') };
  const yaml = match[1];
  const body = match[2] || '';
  const meta = {};
  const lines = yaml.split(/\r?\n/);
  let currentKey = null;
  for (const line of lines) {
    if (/^\s*-\s+(.+)$/.test(line) && currentKey) {
      if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
      meta[currentKey].push(line.replace(/^\s*-\s+/, '').trim());
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      const val = kv[2].trim();
      if (val) {
        meta[currentKey] = val.replace(/^["']|["']$/g, '');
      } else {
        meta[currentKey] = [];
      }
    }
  }
  return { meta, body };
}

function loadCanonicalStudyMaterialsFromDisk() {
  const items = [];
  if (!fs.existsSync(CONTENT_ROOT)) return items;

  const subjectFolders = fs.readdirSync(CONTENT_ROOT, { withFileTypes: true }).filter((d) => d.isDirectory());
  for (const dir of subjectFolders) {
    const subjSlug = dir.name;
    const dirPath = path.join(CONTENT_ROOT, subjSlug);
    const mdFiles = fs.readdirSync(dirPath).filter((f) => f.endsWith('.md'));
    for (const file of mdFiles) {
      const slug = file.replace(/\.md$/, '');
      const itemId = `${subjSlug}_${slug}`;
      const raw = fs.readFileSync(path.join(dirPath, file), 'utf8');
      const { meta, body } = parseSimpleYamlFrontmatter(raw);
      const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
      const estimatedMinutes = Number(meta.estimatedMinutes) || Math.max(3, Math.ceil(wordCount / 180));
      items.push({
        itemId,
        title: meta.title || slug.replace(/-/g, ' '),
        subject: meta.subject || subjSlug.toUpperCase(),
        subjectId: subjSlug,
        category: meta.category || 'Study Guide',
        difficulty: meta.difficulty || 'medium',
        importance: meta.importance || 'high',
        estimatedMinutes,
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        markdownBody: body,
        status: 'published',
        isDeleted: false,
        version: 1,
        source: 'migrated',
      });
    }
  }
  return items;
}

function buildCanonicalPayloads() {
  const subjects = CANONICAL_SUBJECTS.map((s) => ({
    itemId: s.id || s.slug,
    title: s.title,
    shortTitle: s.shortTitle || s.title,
    category: s.category || 'Core Computer Science',
    icon: s.icon || 'BookOpen',
    color: s.color || '#6366f1',
    description: s.description || '',
    status: 'published',
    isDeleted: false,
    version: 1,
    source: 'migrated',
  }));

  const mcqs = canonicalMcqsData.map((q) => ({
    itemId: q.id,
    subject: q.subject,
    difficulty: q.difficulty || 'medium',
    question: q.question,
    options: Array.isArray(q.options) ? q.options : [],
    answer: Number(q.answer ?? 0),
    explanation: q.explanation || '',
    relatedTopicId: q.relatedTopicId || null,
    tags: Array.isArray(q.tags) ? q.tags : [],
    status: 'published',
    isDeleted: false,
    version: 1,
    source: 'migrated',
  }));

  const flashcards = canonicalFlashcardsData.map((c) => ({
    itemId: c.id,
    subject: c.subject,
    difficulty: c.difficulty || 'medium',
    question: c.question,
    answer: c.answer,
    explanation: c.explanation || '',
    relatedTopicId: c.relatedTopicId || null,
    tags: Array.isArray(c.tags) ? c.tags : [],
    status: 'published',
    isDeleted: false,
    version: 1,
    source: 'migrated',
  }));

  const materials = loadCanonicalStudyMaterialsFromDisk();

  const coding = codingProblemsCatalog.map((p) => {
    const auth = getAuthoritativeProblemForExecution(p.id, true);
    return {
      itemId: p.id,
      title: p.title,
      subject: p.subject,
      subjectId: p.subjectId || 'dsa',
      difficulty: p.difficulty || 'medium',
      tags: Array.isArray(p.tags) ? p.tags : [],
      supportedLanguages: Array.isArray(p.supportedLanguages)
        ? p.supportedLanguages
        : ['javascript', 'python', 'java', 'cpp'],
      relatedTopicId: p.relatedTopicId || null,
      description: p.description,
      inputFormat: p.inputFormat || '',
      outputFormat: p.outputFormat || '',
      example: p.example || '',
      examples: Array.isArray(p.examples) ? p.examples : [],
      constraints: p.constraints || '',
      expectedApproach: p.expectedApproach || '',
      expectedComplexity: p.expectedComplexity || { time: 'O(n)', space: 'O(n)' },
      hints: Array.isArray(p.hints) ? p.hints : [],
      starterCode: p.starterCode || {},
      publicTestCases: Array.isArray(p.publicTestCases) ? p.publicTestCases : [],
      hiddenTestCases: Array.isArray(auth?.hiddenTests) ? auth.hiddenTests : [],
      solution: p.solution || '',
      compilerUrl: p.compilerUrl || '',
      status: 'published',
      isDeleted: false,
      version: 1,
      source: 'migrated',
    };
  });

  return { subjects, mcqs, flashcards, materials, coding };
}

function ensureMemorySeeded() {
  if (memSeeded) return;
  const payloads = buildCanonicalPayloads();
  for (const [type, list] of Object.entries(payloads)) {
    for (const item of list) {
      memStores[type].set(item.itemId, {
        _id: `mem_${type}_${item.itemId}`,
        ...item,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }
  memSeeded = true;
}

function syncRuntimeBankOverlay(entityType, doc) {
  if (!doc) return;
  if (entityType === 'mcqs') upsertMcqBankItem(doc);
  else if (entityType === 'flashcards') upsertFlashcardBankItem(doc);
  else if (entityType === 'coding') upsertCodingBankItem(doc);
}

/**
 * Ensures runtime question/flashcard/coding banks reflect published, non-deleted DB content.
 * Auto-seeds empty collections on initial startup so student routes always have published content
 * without dropping or overwriting admin-managed edits.
 */
export async function ensurePublishedContentLoaded(force = false) {
  if (!isDbConnected()) {
    ensureMemorySeeded();
    return;
  }

  if (dbCacheSynced && !force) return;
  if (dbSyncPromise && !force) {
    return dbSyncPromise;
  }

  dbSyncPromise = (async () => {
    try {
      const payloads = buildCanonicalPayloads();
      for (const [entityType, list] of Object.entries(payloads)) {
        const Model = ENTITY_MODELS[entityType];
        const totalExisting = await Model.countDocuments({});
        if (totalExisting === 0 && list.length > 0) {
          await Model.insertMany(
            list.map((m) => ({ ...m, updatedBy: null })),
            { ordered: false }
          );
          await ContentVersion.insertMany(
            list.map((m) => ({
              entityType,
              itemId: m.itemId,
              versionNumber: 1,
              action: 'migrated',
              snapshot: m,
              changedBy: null,
              changedByEmail: 'auto_bootstrap',
              changeNote: 'Automatic initial content seed from canonical codebase bank',
            })),
            { ordered: false }
          );
        }
      }

      const [publishedMcqs, publishedFlashcards, publishedCoding] = await Promise.all([
        ManagedMcq.find({ status: 'published', isDeleted: false }).lean(),
        ManagedFlashcard.find({ status: 'published', isDeleted: false }).lean(),
        ManagedCodingProblem.find({ status: 'published', isDeleted: false }).lean(),
      ]);

      replaceMcqBankFromDb(publishedMcqs);
      replaceFlashcardBankFromDb(publishedFlashcards);
      replaceCodingBankFromDb(publishedCoding);
      dbCacheSynced = true;
    } finally {
      dbSyncPromise = null;
    }
  })();

  return dbSyncPromise;
}

async function recordVersionSnapshot({
  entityType,
  itemId,
  versionNumber,
  action,
  snapshot,
  actor = null,
  changeNote = '',
}) {
  const entry = {
    entityType,
    itemId,
    versionNumber,
    action,
    snapshot: JSON.parse(JSON.stringify(snapshot)),
    changedBy: actor?._id || null,
    changedByEmail: actor?.email || 'system',
    changeNote,
  };

  if (isDbConnected()) {
    return await ContentVersion.create(entry);
  }
  const memEntry = { _id: `cv_${Date.now()}_${++memSeq}`, ...entry, createdAt: new Date() };
  memVersions.unshift(memEntry);
  return memEntry;
}

export async function migrateCanonicalContentToDb(actor = null) {
  const payloads = buildCanonicalPayloads();
  const inserted = { subjects: 0, mcqs: 0, flashcards: 0, materials: 0, coding: 0 };

  if (isDbConnected()) {
    for (const [entityType, list] of Object.entries(payloads)) {
      const Model = ENTITY_MODELS[entityType];
      const existingIds = new Set((await Model.find({}).select('itemId').lean()).map((d) => d.itemId));
      const missing = list.filter((item) => !existingIds.has(item.itemId));
      if (missing.length > 0) {
        await Model.insertMany(
          missing.map((m) => ({ ...m, updatedBy: actor?._id || null })),
          { ordered: false }
        );
        inserted[entityType] = missing.length;
        await ContentVersion.insertMany(
          missing.map((m) => ({
            entityType,
            itemId: m.itemId,
            versionNumber: 1,
            action: 'migrated',
            snapshot: m,
            changedBy: actor?._id || null,
            changedByEmail: actor?.email || 'cli_migration',
            changeNote: 'Initial migration from canonical codebase bank',
          })),
          { ordered: false }
        );
      }
      // Refresh full runtime bank overlays from published DB docs
      const activeDocs = await Model.find({ status: 'published', isDeleted: false }).lean();
      if (entityType === 'mcqs') replaceMcqBankFromDb(activeDocs);
      else if (entityType === 'flashcards') replaceFlashcardBankFromDb(activeDocs);
      else if (entityType === 'coding') replaceCodingBankFromDb(activeDocs);
    }
    dbCacheSynced = true;
  } else {
    ensureMemorySeeded();
    for (const [entityType, list] of Object.entries(payloads)) {
      for (const item of list) {
        if (!memStores[entityType].has(item.itemId)) {
          memStores[entityType].set(item.itemId, {
            _id: `mem_${entityType}_${item.itemId}`,
            ...item,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
          inserted[entityType] += 1;
        }
      }
    }
  }

  if (actor?._id) {
    await dataService.createAdminAuditLog({
      actorId: actor._id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CONTENT_MIGRATED',
      targetType: 'content',
      targetId: 'canonical_sync',
      targetSummary: `Synced canonical content to database (${Object.entries(inserted).map(([k, v]) => `${k}:+${v}`).join(', ')})`,
      metadata: { inserted },
    });
  }

  return { inserted, totals: await getContentSummary() };
}

export async function getContentSummary() {
  if (isDbConnected()) {
    const [subjects, mcqs, flashcards, materials, coding, versions] = await Promise.all([
      ManagedSubject.countDocuments({ isDeleted: false }),
      ManagedMcq.countDocuments({ isDeleted: false }),
      ManagedFlashcard.countDocuments({ isDeleted: false }),
      ManagedStudyMaterial.countDocuments({ isDeleted: false }),
      ManagedCodingProblem.countDocuments({ isDeleted: false }),
      ContentVersion.countDocuments({}),
    ]);
    return {
      subjects,
      mcqs,
      flashcards,
      materials,
      coding,
      versions,
      needsMigration: subjects === 0 && mcqs === 0 && flashcards === 0,
    };
  }

  ensureMemorySeeded();
  const countActive = (map) => Array.from(map.values()).filter((x) => !x.isDeleted).length;
  return {
    subjects: countActive(memStores.subjects),
    mcqs: countActive(memStores.mcqs),
    flashcards: countActive(memStores.flashcards),
    materials: countActive(memStores.materials),
    coding: countActive(memStores.coding),
    versions: memVersions.length,
    needsMigration: false,
  };
}

export async function listManagedContent(
  entityType,
  { search = '', subject = 'all', status = 'all', includeDeleted = false, page = 1, limit = 20 } = {}
) {
  const Model = ENTITY_MODELS[entityType];
  if (!Model) throw new Error(`Unsupported content entityType: ${entityType}`);

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const skip = (safePage - 1) * safeLimit;
  const cleanSearch = String(search || '').trim();

  if (isDbConnected()) {
    const query = {};
    if (!includeDeleted) query.isDeleted = false;
    if (status && status !== 'all') query.status = status;
    if (subject && subject !== 'all') query.subject = subject;
    if (cleanSearch) {
      const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { itemId: regex },
        { title: regex },
        { question: regex },
        { subject: regex },
      ];
    }
    const [items, total] = await Promise.all([
      Model.find(query).sort({ updatedAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Model.countDocuments(query),
    ]);
    return { items, total, page: safePage, limit: safeLimit };
  }

  ensureMemorySeeded();
  let list = Array.from(memStores[entityType].values());
  if (!includeDeleted) list = list.filter((x) => !x.isDeleted);
  if (status && status !== 'all') list = list.filter((x) => x.status === status);
  if (subject && subject !== 'all') {
    list = list.filter((x) => String(x.subject || '').toLowerCase() === String(subject).toLowerCase());
  }
  if (cleanSearch) {
    const q = cleanSearch.toLowerCase();
    list = list.filter((x) =>
      [x.itemId, x.title, x.question, x.subject].join(' ').toLowerCase().includes(q)
    );
  }
  list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return {
    items: list.slice(skip, skip + safeLimit),
    total: list.length,
    page: safePage,
    limit: safeLimit,
  };
}

export async function createManagedContentItem(entityType, payload, actor) {
  const Model = ENTITY_MODELS[entityType];
  if (!Model) throw new Error(`Unsupported content entityType: ${entityType}`);

  const itemId = String(payload.itemId || `${entityType.slice(0, 3)}_${Date.now()}`).trim();
  const docData = {
    ...payload,
    itemId,
    status: payload.status === 'draft' ? 'draft' : 'published',
    isDeleted: false,
    deletedAt: null,
    deletedBy: null,
    version: 1,
    source: 'admin',
    updatedBy: actor?._id || null,
  };

  let created;
  if (isDbConnected()) {
    created = (await Model.create(docData)).toObject();
  } else {
    ensureMemorySeeded();
    if (memStores[entityType].has(itemId)) {
      const dup = new Error(`Content item ${itemId} already exists.`);
      dup.code = 11000;
      dup.keyValue = { itemId };
      throw dup;
    }
    created = {
      _id: `mem_${entityType}_${itemId}`,
      ...docData,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    memStores[entityType].set(itemId, created);
  }

  syncRuntimeBankOverlay(entityType, created);
  await recordVersionSnapshot({
    entityType,
    itemId,
    versionNumber: 1,
    action: 'created',
    snapshot: created,
    actor,
    changeNote: 'Created via Master Admin CMS',
  });

  if (actor?._id) {
    await dataService.createAdminAuditLog({
      actorId: actor._id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CONTENT_CREATED',
      targetType: 'content',
      targetId: `${entityType}:${itemId}`,
      targetSummary: `Created ${entityType} item "${created.title || created.question?.slice(0, 50) || itemId}"`,
      metadata: { entityType, itemId, status: created.status },
    });
  }

  return created;
}

export async function updateManagedContentItem(entityType, itemId, updates, actor, explicitAction = 'updated') {
  const Model = ENTITY_MODELS[entityType];
  if (!Model) throw new Error(`Unsupported content entityType: ${entityType}`);

  const immutableStripped = { ...updates };
  delete immutableStripped._id;
  delete immutableStripped.itemId;
  delete immutableStripped.version;

  let updated;
  if (isDbConnected()) {
    const existing = await Model.findOne({ itemId });
    if (!existing) return null;
    const nextVersion = Number(existing.version || 1) + 1;
    Object.assign(existing, immutableStripped, {
      version: nextVersion,
      updatedBy: actor?._id || null,
    });
    updated = (await existing.save()).toObject();
  } else {
    ensureMemorySeeded();
    const existing = memStores[entityType].get(itemId);
    if (!existing) return null;
    const nextVersion = Number(existing.version || 1) + 1;
    updated = {
      ...existing,
      ...immutableStripped,
      version: nextVersion,
      updatedBy: actor?._id || null,
      updatedAt: new Date(),
    };
    memStores[entityType].set(itemId, updated);
  }

  syncRuntimeBankOverlay(entityType, updated);
  await recordVersionSnapshot({
    entityType,
    itemId,
    versionNumber: updated.version,
    action: explicitAction,
    snapshot: updated,
    actor,
    changeNote: `Action: ${explicitAction}`,
  });

  if (actor?._id) {
    await dataService.createAdminAuditLog({
      actorId: actor._id,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: `CONTENT_${explicitAction.toUpperCase()}`,
      targetType: 'content',
      targetId: `${entityType}:${itemId}`,
      targetSummary: `${explicitAction} ${entityType} item "${itemId}" (v${updated.version})`,
      metadata: { entityType, itemId, version: updated.version, status: updated.status, isDeleted: updated.isDeleted },
    });
  }

  return updated;
}

export async function getContentVersionHistory(entityType, itemId) {
  if (isDbConnected()) {
    return await ContentVersion.find({ entityType, itemId })
      .sort({ versionNumber: -1 })
      .limit(25)
      .lean();
  }
  return memVersions
    .filter((v) => v.entityType === entityType && v.itemId === itemId)
    .slice(0, 25);
}

function sanitizePublishedItem(entityType, item) {
  if (!item) return null;
  if (entityType === 'mcqs') {
    const { answer, explanation, ...safe } = item;
    return { ...safe, id: safe.itemId };
  }
  if (entityType === 'coding') {
    const { hiddenTestCases, ...safe } = item;
    return {
      ...safe,
      id: safe.itemId,
      hiddenTestCount: Array.isArray(hiddenTestCases) ? hiddenTestCases.length : 0,
    };
  }
  return { ...item, id: item.itemId };
}

function compareNaturalItemOrder(a, b) {
  const idA = String(a?.itemId || a?.id || '');
  const idB = String(b?.itemId || b?.id || '');
  const numA = idA.match(/_(\d+)$/);
  const numB = idB.match(/_(\d+)$/);
  if (numA && numB && idA.replace(/_\d+$/, '') === idB.replace(/_\d+$/, '')) {
    return Number(numA[1]) - Number(numB[1]);
  }
  return idA.localeCompare(idB);
}

/**
 * Student-safe published content lookup (NEVER includes MCQ answers/explanations or coding hidden test cases).
 */
export async function listStudentPublishedContent(
  entityType,
  { subject = 'all', difficulty = 'all', search = '', page = 1, limit = 500 } = {}
) {
  const Model = ENTITY_MODELS[entityType];
  if (!Model) throw new Error(`Unsupported content entityType: ${entityType}`);

  await ensurePublishedContentLoaded();

  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const safePage = Math.max(Number(page) || 1, 1);
  const targetSubject = String(subject || 'all').trim();
  const targetDifficulty = String(difficulty || 'all').trim().toLowerCase();
  const cleanSearch = String(search || '').trim().toLowerCase();

  let docs = [];
  if (isDbConnected()) {
    docs = await Model.find({ status: 'published', isDeleted: false }).lean();
  } else {
    docs = Array.from(memStores[entityType].values()).filter(
      (item) => item.status === 'published' && !item.isDeleted
    );
  }

  let filtered = docs;
  if (targetSubject && targetSubject.toLowerCase() !== 'all') {
    const targetKey = resolveCanonicalSubjectKey(targetSubject);
    filtered = filtered.filter((item) => {
      const candidate =
        entityType === 'subjects'
          ? item.itemId || item.title
          : entityType === 'materials'
            ? item.subjectId || item.subject
            : item.subject || item.subjectId;
      return resolveCanonicalSubjectKey(candidate) === targetKey;
    });
  }

  if (targetDifficulty && targetDifficulty !== 'all') {
    filtered = filtered.filter(
      (item) => String(item.difficulty || '').toLowerCase() === targetDifficulty
    );
  }

  if (cleanSearch) {
    filtered = filtered.filter((item) => {
      const haystack = [
        item.itemId,
        item.title,
        item.shortTitle,
        item.description,
        item.question,
        item.subject,
        item.category,
        ...(Array.isArray(item.tags) ? item.tags : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(cleanSearch);
    });
  }

  filtered.sort(compareNaturalItemOrder);

  const total = filtered.length;
  const skip = (safePage - 1) * safeLimit;
  const paged = filtered.slice(skip, skip + safeLimit).map((item) => sanitizePublishedItem(entityType, item));

  return {
    items: paged,
    total,
    page: safePage,
    limit: safeLimit,
  };
}

/**
 * Single-item student-safe published lookup. Returns null when unpublished, soft-deleted, or missing.
 */
export async function getStudentPublishedContentItem(entityType, itemId) {
  const Model = ENTITY_MODELS[entityType];
  if (!Model) throw new Error(`Unsupported content entityType: ${entityType}`);
  const cleanId = String(itemId || '').trim();
  if (!cleanId) return null;

  await ensurePublishedContentLoaded();

  let doc = null;
  if (isDbConnected()) {
    doc = await Model.findOne({ itemId: cleanId, status: 'published', isDeleted: false }).lean();
  } else {
    const candidate = memStores[entityType].get(cleanId);
    if (candidate && candidate.status === 'published' && !candidate.isDeleted) {
      doc = candidate;
    }
  }

  return doc ? sanitizePublishedItem(entityType, doc) : null;
}
