/**
 * Canonical Server-Side Flashcard Bank Service
 * Consumes the single canonical flashcard dataset from shared/data/flashcardBank.js.
 */

import { canonicalFlashcardsData } from '../../../shared/data/flashcardBank.js';

const flashcardMap = new Map();
for (const card of canonicalFlashcardsData) {
  flashcardMap.set(card.id, card);
}

const SUBJECT_ALIASES = {
  oop: ['oop', 'programming', 'java', 'object-oriented-programming'],
  dsa: ['dsa', 'data-structures', 'algorithms', 'data-structures-and-algorithms'],
  dbms: ['dbms', 'database-management-systems'],
  sql: ['sql', 'relational-databases'],
  os: ['os', 'operating-systems'],
  networks: ['networks', 'networking', 'computer-networks'],
  webdev: ['webdev', 'web-dev', 'web-development'],
  linux: ['linux', 'shell-scripting'],
  aws: ['aws', 'cloud-computing'],
  devops: ['devops', 'ci-cd'],
  docker: ['docker', 'containers'],
  kubernetes: ['kubernetes', 'k8s'],
  terraform: ['terraform', 'iac'],
  devsecops: ['devsecops', 'observability'],
  'system-design': ['system-design', 'distributed-systems'],
  ai: ['ai', 'artificial-intelligence'],
  ml: ['ml', 'machine-learning'],
  'data-science': ['data-science'],
  'data-engineering': ['data-engineering'],
  'deep-learning': ['deep-learning'],
  'llms-genai': ['llms-genai', 'llms-and-generative-ai', 'generative-ai', 'llms'],
  mlops: ['mlops', 'mlops-and-ai-engineering'],
};

const normalizeToken = (val) =>
  String(val || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');

export function resolveCanonicalSubjectKey(value) {
  const norm = normalizeToken(value);
  for (const [canonical, aliases] of Object.entries(SUBJECT_ALIASES)) {
    if (canonical === norm || aliases.includes(norm)) return canonical;
  }
  return norm;
}

export function matchesFlashcardSubject(cardSubject, targetSubject) {
  if (!targetSubject || targetSubject === 'all') return true;
  return resolveCanonicalSubjectKey(cardSubject) === resolveCanonicalSubjectKey(targetSubject);
}

export function getCanonicalFlashcard(flashcardId) {
  if (!flashcardId) return null;
  return flashcardMap.get(String(flashcardId)) || null;
}

export function upsertFlashcardBankItem(item) {
  if (!item?.itemId) return;
  if (item.isDeleted || item.status !== 'published') {
    flashcardMap.delete(item.itemId);
    return;
  }
  flashcardMap.set(item.itemId, {
    id: item.itemId,
    subject: item.subject,
    difficulty: item.difficulty || 'medium',
    question: item.question,
    answer: item.answer,
    explanation: item.explanation || '',
    relatedTopicId: item.relatedTopicId || null,
    tags: Array.isArray(item.tags) ? item.tags : [],
  });
}

export function replaceFlashcardBankFromDb(publishedDocs = []) {
  flashcardMap.clear();
  for (const doc of publishedDocs) {
    upsertFlashcardBankItem(doc);
  }
}

export function getAllCanonicalFlashcards() {
  return canonicalFlashcardsData;
}

export function getFlashcardBankSize() {
  return flashcardMap.size;
}
