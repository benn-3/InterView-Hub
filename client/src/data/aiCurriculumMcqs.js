// AI & Data Science MCQs View (105 MCQs across 7 AI/Data subjects)
// Derived from the single canonical question bank in shared/data/mcqBank.js
import { canonicalMcqsData } from '../../../shared/data/mcqBank.js';

const AI_CURRICULUM_SUBJECTS = new Set([
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Data Engineering',
  'Deep Learning',
  'LLMs and Generative AI',
  'MLOps and AI Engineering',
]);

export const aiCurriculumMcqs = canonicalMcqsData.filter((q) =>
  AI_CURRICULUM_SUBJECTS.has(q.subject)
);
