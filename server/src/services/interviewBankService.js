/**
 * Canonical Interview Bank Service
 * Reuses existing interviewQuestionsData (260), codingProblemsData (5), sqlProblemsData (5),
 * verified companiesData questions (without inventing company data), and HR/Managerial prompts.
 */

import { interviewQuestionsData } from '../../../client/src/data/interviewQuestions.js';
import { codingProblemsData } from '../../../client/src/data/codingProblems.js';
import { sqlProblemsData } from '../../../client/src/data/sqlProblems.js';
import { getCompanyById } from '../../../client/src/data/companiesData.js';
import { CAREER_ROLES, normalizeSubjectSlug } from '../../../shared/data/curriculumCatalog.js';
import { BEHAVIORAL_PROMPT_TEMPLATES } from '../../../shared/utils/interviewSimulationEngine.js';

const TYPE_SUBJECT_FILTERS = {
  technical: null, // uses configured subject or role subjects
  coding: ['dsa', 'oop'],
  system_design: ['system-design'],
  fullstack: ['webdev', 'oop', 'dsa', 'dbms', 'sql', 'networks', 'system-design'],
  devops: ['devops', 'docker', 'kubernetes', 'terraform', 'linux', 'aws', 'devsecops'],
  cloud_support: ['aws', 'networks', 'linux', 'os', 'docker', 'devsecops'],
  hr: ['hr'],
  managerial: ['managerial'],
};

function mapCodingToQuestion(prob) {
  return {
    id: prob.id,
    subject: prob.subject || 'DSA',
    category: 'Coding Challenge',
    difficulty: prob.difficulty || 'medium',
    interviewerPrompt: `${prob.title}: ${prob.description}\nExample: ${prob.example}`,
    idealAnswer: `${prob.expectedApproach}\n\nReference Implementation:\n${prob.solution}`,
    keyPoints: [
      prob.expectedApproach,
      `Constraints handled: ${String(prob.constraints || '').replace(/\n/g, '; ')}`,
      'Optimal time and space complexity explained',
    ],
    expectedConcepts: [prob.subject || 'Algorithm', 'Time Complexity', 'Space Complexity', 'Edge Cases'],
    relatedTopicId: prob.subject === 'OOP' || prob.subject === 'Java' ? 'oop_oop-interview-study-material' : 'dsa_arrays-and-memory',
    sourceType: 'coding',
  };
}

function mapSqlToQuestion(sql) {
  return {
    id: sql.id,
    subject: 'SQL',
    category: 'SQL Query Design',
    difficulty: sql.difficulty || 'medium',
    interviewerPrompt: `${sql.title}: ${sql.question}\nSchema:\n${sql.schema}`,
    idealAnswer: `${sql.explanation}\n\nExpected Query:\n${sql.expectedQuery}`,
    keyPoints: [
      sql.explanation,
      'Handles NULL / tie / edge cases cleanly',
      'Uses appropriate grouping, joins, or window functions',
    ],
    expectedConcepts: ['SQL', 'Aggregation', 'Joins', 'Edge Cases'],
    relatedTopicId: 'sql_joins',
    sourceType: 'sql',
  };
}

function mapCompanyQuestion(cq, company) {
  return {
    id: cq.id,
    subject: cq.topic || 'General',
    category: `${company.name} — ${cq.round || 'Interview Round'}`,
    difficulty: cq.difficulty || 'medium',
    interviewerPrompt: cq.question,
    idealAnswer: cq.answer,
    keyPoints: [cq.answer.slice(0, 140), cq.followUp || 'Production trade-offs and edge cases'],
    expectedConcepts: [cq.topic, cq.round || 'Architecture', 'Trade-offs'],
    followUp: cq.followUp || null,
    relatedTopicId: null,
    sourceType: 'company',
    companyName: company.name,
  };
}

const QUESTION_LOOKUP = new Map();
for (const q of interviewQuestionsData) QUESTION_LOOKUP.set(q.id, { ...q, sourceType: 'canonical' });
for (const p of codingProblemsData) QUESTION_LOOKUP.set(p.id, mapCodingToQuestion(p));
for (const s of sqlProblemsData) QUESTION_LOOKUP.set(s.id, mapSqlToQuestion(s));
for (const q of BEHAVIORAL_PROMPT_TEMPLATES.hr) QUESTION_LOOKUP.set(q.id, { ...q, sourceType: 'behavioral' });
for (const q of BEHAVIORAL_PROMPT_TEMPLATES.managerial) QUESTION_LOOKUP.set(q.id, { ...q, sourceType: 'behavioral' });

export function getInterviewQuestionById(questionId, companyId = null) {
  if (!questionId) return null;
  if (QUESTION_LOOKUP.has(questionId)) return QUESTION_LOOKUP.get(questionId);
  if (companyId) {
    const company = getCompanyById(companyId);
    const cq = company?.questions?.find((x) => x.id === questionId);
    if (cq) return mapCompanyQuestion(cq, company);
  }
  return null;
}

/**
 * Builds an adaptive candidate question pool scoped by configuration.
 * Never invents company-specific questions; uses only companiesData when companyId is passed.
 */
export function buildInterviewQuestionPool({
  interviewType = 'technical',
  targetRoleId = 'swe',
  subject = 'all',
  companyId = null,
} = {}) {
  if (interviewType === 'hr') {
    return BEHAVIORAL_PROMPT_TEMPLATES.hr.map((q) => ({ ...q, sourceType: 'behavioral' }));
  }
  if (interviewType === 'managerial') {
    return BEHAVIORAL_PROMPT_TEMPLATES.managerial.map((q) => ({ ...q, sourceType: 'behavioral' }));
  }

  const normalizedSubj = subject && subject !== 'all' ? normalizeSubjectSlug(subject) : null;
  const roleObj = CAREER_ROLES.find((r) => r.id === targetRoleId);
  const typeSubjects = TYPE_SUBJECT_FILTERS[interviewType];

  let allowedSubjectSet = null;
  if (normalizedSubj) {
    allowedSubjectSet = new Set([normalizedSubj]);
  } else if (typeSubjects) {
    allowedSubjectSet = new Set(typeSubjects);
  } else if (roleObj?.requiredSubjects?.length) {
    allowedSubjectSet = new Set(roleObj.requiredSubjects);
  }

  const pool = [];
  const seen = new Set();

  const addItem = (item) => {
    if (!item || seen.has(item.id)) return;
    seen.add(item.id);
    pool.push(item);
  };

  // Optional verified company questions when a specific company is selected
  if (companyId && companyId !== 'none') {
    const company = getCompanyById(companyId);
    if (company?.questions?.length) {
      for (const cq of company.questions) {
        addItem(mapCompanyQuestion(cq, company));
      }
    }
  }

  // Coding problems prioritized for coding/fullstack/technical DSA sessions
  if (interviewType === 'coding' || (!normalizedSubj && roleObj?.codingRequired)) {
    for (const p of codingProblemsData) {
      const mapped = mapCodingToQuestion(p);
      if (!allowedSubjectSet || allowedSubjectSet.has(normalizeSubjectSlug(mapped.subject))) {
        addItem(mapped);
      }
    }
  }

  // Canonical SQL problems if SQL or DBMS/Fullstack/Backend/SWE
  if (!allowedSubjectSet || allowedSubjectSet.has('sql') || allowedSubjectSet.has('dbms')) {
    for (const s of sqlProblemsData) {
      if (!normalizedSubj || normalizedSubj === 'sql') {
        addItem(mapSqlToQuestion(s));
      }
    }
  }

  // Canonical 260 technical interview questions
  for (const q of interviewQuestionsData) {
    const slug = normalizeSubjectSlug(q.subject);
    if (!allowedSubjectSet || allowedSubjectSet.has(slug)) {
      addItem({ ...q, sourceType: 'canonical' });
    }
  }

  // Fallback to full canonical bank if narrow filter has too few questions
  if (pool.length < 3) {
    for (const q of interviewQuestionsData) {
      addItem({ ...q, sourceType: 'canonical' });
      if (pool.length >= 12) break;
    }
  }

  return pool;
}
