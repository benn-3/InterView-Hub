import mongoose from 'mongoose';

const flashcardSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    subject: {
      type: String,
      default: 'all',
      trim: true,
    },
    topicId: {
      type: String,
      default: 'all',
      trim: true,
    },
    mode: {
      type: String,
      enum: ['due', 'due_only', 'forgotten', 'all'],
      default: 'due',
    },
    cardIds: {
      type: [String],
      required: true,
      default: [],
    },
    completedCardIds: {
      type: [String],
      default: [],
    },
    currentIndex: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratingsSummary: {
      again: { type: Number, default: 0 },
      hard: { type: Number, default: 0 },
      good: { type: Number, default: 0 },
      easy: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['in_progress', 'paused', 'completed'],
      default: 'in_progress',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

flashcardSessionSchema.index({ userId: 1, status: 1, updatedAt: -1 });

export const FlashcardSession = mongoose.model('FlashcardSession', flashcardSessionSchema);
