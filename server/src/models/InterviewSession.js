import mongoose from 'mongoose';

const rubricSchema = new mongoose.Schema(
  {
    technicalCorrectness: { type: Number, default: 0, min: 0, max: 10 },
    conceptualUnderstanding: { type: Number, default: 0, min: 0, max: 10 },
    completeness: { type: Number, default: 0, min: 0, max: 10 },
    practicalApplication: { type: Number, default: 0, min: 0, max: 10 },
    communicationClarity: { type: Number, default: 0, min: 0, max: 10 },
  },
  { _id: false }
);

const evaluationSchema = new mongoose.Schema(
  {
    evaluationSource: {
      type: String,
      enum: ['ai_provider', 'rule_based_fallback'],
      default: 'rule_based_fallback',
    },
    providerName: { type: String, default: 'deterministic_rubric' },
    aiUnavailableReason: { type: String, default: null },
    overallScore: { type: Number, default: 0, min: 0, max: 10 },
    rubricScores: { type: rubricSchema, default: () => ({}) },
    correctConcepts: { type: [String], default: [] },
    missingConcepts: { type: [String], default: [] },
    incorrectStatements: { type: [String], default: [] },
    strengths: { type: [String], default: [] },
    improvementAreas: { type: [String], default: [] },
    suggestedAnswer: { type: String, default: '' },
    followUpQuestion: { type: String, default: '' },
    difficultyAdjustment: {
      type: String,
      enum: ['increase', 'maintain', 'decrease'],
      default: 'maintain',
    },
    feedbackSummary: { type: String, default: '' },
  },
  { _id: false }
);

const sessionQuestionSchema = new mongoose.Schema(
  {
    index: { type: Number, required: true },
    questionId: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    category: { type: String, default: 'Core', trim: true },
    difficulty: { type: String, default: 'medium', trim: true },
    interviewerPrompt: { type: String, required: true },
    expectedConcepts: { type: [String], default: [] },
    relatedTopicId: { type: String, default: null },
    sourceType: { type: String, default: 'canonical' },
    companyName: { type: String, default: null },
    adaptationReason: { type: String, default: '' },
  },
  { _id: false }
);

const sessionAnswerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true, trim: true },
    answerText: { type: String, default: '' },
    skipped: { type: Boolean, default: false },
    submissionEventId: { type: String, default: null, trim: true },
    submittedAt: { type: Date, default: Date.now },
    followUpPrompt: { type: String, default: null },
    followUpAnswer: { type: String, default: null },
    followUpSubmittedAt: { type: Date, default: null },
    followUpFeedback: { type: mongoose.Schema.Types.Mixed, default: null },
    evaluation: { type: evaluationSchema, default: null },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    targetRoleId: { type: String, default: 'swe', trim: true },
    companyId: { type: String, default: null, trim: true },
    companyName: { type: String, default: null, trim: true },
    config: {
      interviewType: { type: String, default: 'technical' },
      difficulty: { type: String, default: 'intermediate' },
      currentQuestionDifficulty: { type: String, default: 'medium' },
      durationMinutes: { type: Number, default: 30 },
      questionCount: { type: Number, default: 5 },
      subject: { type: String, default: 'all' },
      experienceLevel: { type: String, default: 'mid' },
    },
    questions: { type: [sessionQuestionSchema], default: [] },
    answers: { type: [sessionAnswerSchema], default: [] },
    difficultyProgression: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    identifiedGaps: { type: [String], default: [] },
    startedAt: { type: Date, default: Date.now },
    pausedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    finalScore: { type: Number, default: 0, min: 0, max: 10 },
    rubricAverages: { type: rubricSchema, default: () => ({}) },
    status: {
      type: String,
      enum: ['in_progress', 'paused', 'completed'],
      default: 'in_progress',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

interviewSessionSchema.index({ userId: 1, updatedAt: -1 });
interviewSessionSchema.index({ userId: 1, status: 1 });

export const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
