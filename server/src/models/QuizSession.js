import mongoose from 'mongoose';

const quizSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    submissionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    mode: {
      type: String,
      enum: ['assessment', 'timed'],
      default: 'assessment',
    },
    difficultyFilter: {
      type: String,
      default: 'all',
      trim: true,
    },
    questionIds: {
      type: [String],
      required: true,
    },
    timeLimitSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
    },
    attemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizAttempt',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically expire stale abandoned sessions after 24 hours
quizSessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

export const QuizSession = mongoose.model('QuizSession', quizSessionSchema);
