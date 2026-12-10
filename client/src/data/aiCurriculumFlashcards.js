// AI & Data Science Flashcards View (105 Flashcards across 7 AI/Data subjects)
// Derived from the single canonical flashcard bank in shared/data/flashcardBank.js
import { canonicalFlashcardsData } from '../../../shared/data/flashcardBank.js';

const AI_CURRICULUM_SUBJECTS = new Set([
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Data Engineering',
  'Deep Learning',
  'LLMs and Generative AI',
  'MLOps and AI Engineering',
]);

export const aiCurriculumFlashcards = canonicalFlashcardsData.filter((c) =>
  AI_CURRICULUM_SUBJECTS.has(c.subject)
);
