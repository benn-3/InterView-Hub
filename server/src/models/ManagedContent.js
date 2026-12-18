import mongoose from 'mongoose';

const baseLifecycleFields = {
  itemId: { type: String, required: true, unique: true, trim: true },
  status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  version: { type: Number, default: 1, min: 1 },
  source: { type: String, enum: ['migrated', 'admin'], default: 'admin' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
};

const managedSubjectSchema = new mongoose.Schema(
  {
    ...baseLifecycleFields,
    title: { type: String, required: true, trim: true },
    shortTitle: { type: String, required: true, trim: true },
    category: { type: String, default: 'Core Computer Science', trim: true },
    icon: { type: String, default: 'BookOpen', trim: true },
    color: { type: String, default: '#6366f1', trim: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

const managedMcqSchema = new mongoose.Schema(
  {
    ...baseLifecycleFields,
    subject: { type: String, required: true, trim: true, index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
    question: { type: String, required: true },
    options: { type: [String], required: true },
    answer: { type: Number, required: true, min: 0 },
    explanation: { type: String, default: '' },
    relatedTopicId: { type: String, default: null, trim: true },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

const managedFlashcardSchema = new mongoose.Schema(
  {
    ...baseLifecycleFields,
    subject: { type: String, required: true, trim: true, index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    explanation: { type: String, default: '' },
    relatedTopicId: { type: String, default: null, trim: true },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

const managedStudyMaterialSchema = new mongoose.Schema(
  {
    ...baseLifecycleFields,
    subject: { type: String, required: true, trim: true, index: true },
    subjectId: { type: String, required: true, trim: true, index: true },
    category: { type: String, default: 'Study Guide', trim: true },
    title: { type: String, required: true, trim: true },
    difficulty: { type: String, default: 'intermediate', trim: true },
    importance: { type: String, default: 'High', trim: true },
    estimatedMinutes: { type: Number, default: 10, min: 1 },
    tags: { type: [String], default: [] },
    markdownBody: { type: String, default: '' },
  },
  { timestamps: true }
);

const managedCodingProblemSchema = new mongoose.Schema(
  {
    ...baseLifecycleFields,
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true, index: true },
    subjectId: { type: String, default: 'dsa', trim: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
    tags: { type: [String], default: [] },
    supportedLanguages: { type: [String], default: ['javascript', 'python', 'java', 'cpp'] },
    relatedTopicId: { type: String, default: null, trim: true },
    description: { type: String, required: true },
    inputFormat: { type: String, default: '' },
    outputFormat: { type: String, default: '' },
    example: { type: String, default: '' },
    examples: { type: [mongoose.Schema.Types.Mixed], default: [] },
    constraints: { type: String, default: '' },
    expectedApproach: { type: String, default: '' },
    expectedComplexity: { type: mongoose.Schema.Types.Mixed, default: { time: 'O(n)', space: 'O(n)' } },
    hints: { type: [String], default: [] },
    starterCode: { type: mongoose.Schema.Types.Mixed, default: {} },
    publicTestCases: { type: [mongoose.Schema.Types.Mixed], default: [] },
    hiddenTestCases: { type: [mongoose.Schema.Types.Mixed], default: [] },
    solution: { type: String, default: '' },
    compilerUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

const contentVersionSchema = new mongoose.Schema(
  {
    entityType: {
      type: String,
      required: true,
      enum: ['subjects', 'mcqs', 'flashcards', 'materials', 'coding'],
      index: true,
    },
    itemId: { type: String, required: true, trim: true, index: true },
    versionNumber: { type: Number, required: true, min: 1 },
    action: {
      type: String,
      required: true,
      enum: ['migrated', 'created', 'updated', 'published', 'drafted', 'soft_deleted', 'restored'],
    },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    changedByEmail: { type: String, default: 'system', trim: true },
    changeNote: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

contentVersionSchema.index({ entityType: 1, itemId: 1, versionNumber: -1 });

export const ManagedSubject = mongoose.model('ManagedSubject', managedSubjectSchema);
export const ManagedMcq = mongoose.model('ManagedMcq', managedMcqSchema);
export const ManagedFlashcard = mongoose.model('ManagedFlashcard', managedFlashcardSchema);
export const ManagedStudyMaterial = mongoose.model('ManagedStudyMaterial', managedStudyMaterialSchema);
export const ManagedCodingProblem = mongoose.model('ManagedCodingProblem', managedCodingProblemSchema);
export const ContentVersion = mongoose.model('ContentVersion', contentVersionSchema);
