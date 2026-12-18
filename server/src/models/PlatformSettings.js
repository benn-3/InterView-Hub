import mongoose from 'mongoose';

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    platformName: {
      type: String,
      default: 'Interview Hub',
      trim: true,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maintenanceMessage: {
      type: String,
      default: 'Scheduled platform maintenance is in progress.',
      trim: true,
    },
    allowNewRegistrations: {
      type: Boolean,
      default: true,
    },
    allowAiMockInterviews: {
      type: Boolean,
      default: true,
    },
    allowCodingWorkspace: {
      type: Boolean,
      default: true,
    },
    defaultDailyGoalTopics: {
      type: Number,
      default: 5,
      min: 1,
      max: 50,
    },
    defaultDailyGoalQuestions: {
      type: Number,
      default: 8,
      min: 1,
      max: 100,
    },
    sessionTtlDays: {
      type: Number,
      default: 14,
      min: 1,
      max: 90,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedByEmail: {
      type: String,
      default: null,
      trim: true,
    },
  },
  { timestamps: true }
);

export const PlatformSettings = mongoose.model('PlatformSettings', platformSettingsSchema);
