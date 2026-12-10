import mongoose from 'mongoose';

const flashcardReviewLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    flashcardId: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    relatedTopicId: {
      type: String,
      default: null,
      trim: true,
    },
    rating: {
      type: String,
      required: true,
      enum: ['again', 'hard', 'good', 'easy'],
    },
    previousIntervalDays: {
      type: Number,
      default: 0,
    },
    newIntervalDays: {
      type: Number,
      required: true,
    },
    previousEaseFactor: {
      type: Number,
      default: 2.5,
    },
    newEaseFactor: {
      type: Number,
      required: true,
    },
    nextReviewAt: {
      type: Date,
      required: true,
    },
    reviewedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    sessionId: {
      type: String,
      default: null,
      trim: true,
    },
    clientEventId: {
      type: String,
      default: undefined,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

flashcardReviewLogSchema.index({ userId: 1, reviewedAt: -1 });
flashcardReviewLogSchema.index(
  { userId: 1, clientEventId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientEventId: { $type: 'string' } },
  }
);

export const FlashcardReviewLog = mongoose.model('FlashcardReviewLog', flashcardReviewLogSchema);
