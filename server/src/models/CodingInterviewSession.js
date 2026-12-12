import mongoose from 'mongoose';

const codingInterviewSessionSchema = new mongoose.Schema(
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
    targetRoleId: {
      type: String,
      default: 'swe',
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['all', 'easy', 'medium', 'hard'],
      default: 'all',
    },
    problemCount: {
      type: Number,
      default: 2,
      min: 1,
      max: 6,
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 10,
      max: 180,
    },
    problems: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    submissionsByProblem: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    draftsByProblem: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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
    resumedAt: {
      type: Date,
      default: Date.now,
    },
    accumulatedActiveSeconds: {
      type: Number,
      default: 0,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    elapsedSeconds: {
      type: Number,
      default: 0,
    },
    finalScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

codingInterviewSessionSchema.index({ userId: 1, updatedAt: -1 });
codingInterviewSessionSchema.index({ userId: 1, status: 1 });

export const CodingInterviewSession = mongoose.model(
  'CodingInterviewSession',
  codingInterviewSessionSchema
);
