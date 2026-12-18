import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    submissionId: {
      type: String,
      trim: true,
      default: undefined,
    },
    quizId: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['practice', 'assessment', 'timed'],
      default: 'practice',
      index: true,
    },
    isTimed: {
      type: Boolean,
      default: false,
    },
    timedOut: {
      type: Boolean,
      default: false,
    },
    difficultyFilter: {
      type: String,
      default: 'all',
      trim: true,
    },
    timeLimitSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    questionIds: {
      type: [String],
      default: [],
    },
    gradingStatus: {
      type: String,
      enum: ['verified', 'partial', 'unverified'],
      default: 'verified',
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },
    correctAnswers: {
      type: Number,
      required: true,
      min: 0,
    },
    scorePercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
    answers: [
      {
        questionId: { type: String, required: true },
        selectedOption: { type: Number, required: true },
        correctOption: { type: Number, default: undefined },
        isCorrect: { type: Boolean, required: true },
        isUnanswered: { type: Boolean, default: false },
        subject: { type: String, default: '' },
        difficulty: { type: String, default: '' },
        explanation: { type: String, default: '' },
        verified: { type: Boolean, default: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Compound index for querying a user's attempts per subject
quizAttemptSchema.index({ userId: 1, subject: 1, completedAt: -1 });

// Unique idempotency index for submissions that provide a submissionId
quizAttemptSchema.index(
  { submissionId: 1 },
  {
    unique: true,
    partialFilterExpression: { submissionId: { $type: 'string' } },
  }
);

export const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);
