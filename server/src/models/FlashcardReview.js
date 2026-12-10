import mongoose from 'mongoose';

const flashcardReviewSchema = new mongoose.Schema(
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
    easeFactor: {
      type: Number,
      required: true,
      default: 2.5,
      min: 1.3,
    },
    intervalDays: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    repetitionCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lapseCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    nextReviewAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    lastRating: {
      type: String,
      enum: ['again', 'hard', 'good', 'easy', null],
      default: null,
    },
    status: {
      type: String,
      enum: ['new', 'learning', 'relearning', 'mastered'],
      default: 'learning',
    },
    reviewCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

flashcardReviewSchema.index({ userId: 1, flashcardId: 1 }, { unique: true });
flashcardReviewSchema.index({ userId: 1, nextReviewAt: 1 });
flashcardReviewSchema.index({ userId: 1, subject: 1 });

export const FlashcardReview = mongoose.model('FlashcardReview', flashcardReviewSchema);
