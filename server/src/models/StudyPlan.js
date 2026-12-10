import mongoose from 'mongoose';

const studyPlanTaskSchema = new mongoose.Schema(
  {
    taskId: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, default: 'study_guide', trim: true },
    subject: { type: String, default: 'General', trim: true },
    relatedTopicId: { type: String, default: null },
    link: { type: String, default: '/subjects' },
    estimatedMinutes: { type: Number, default: 15, min: 1 },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    reason: { type: String, default: '' },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    actualMinutes: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const studyPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    planDate: {
      type: String, // YYYY-MM-DD in user's timezone
      required: true,
      trim: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      default: 60,
      min: 15,
      max: 300,
    },
    focusSubject: {
      type: String,
      default: 'all',
      trim: true,
    },
    tasks: {
      type: [studyPlanTaskSchema],
      default: [],
    },
    completedCount: {
      type: Number,
      default: 0,
    },
    totalTasks: {
      type: Number,
      default: 0,
    },
    completionPercent: {
      type: Number,
      default: 0,
    },
    estimatedTotalMinutes: {
      type: Number,
      default: 0,
    },
    actualStudyMinutes: {
      type: Number,
      default: 0,
    },
    regeneratedCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

studyPlanSchema.index({ userId: 1, planDate: 1 }, { unique: true });

export const StudyPlan = mongoose.model('StudyPlan', studyPlanSchema);
