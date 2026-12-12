import mongoose from 'mongoose';

const codingSubmissionSchema = new mongoose.Schema(
  {
    submissionId: {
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
    problemId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'java', 'cpp'],
      required: true,
    },
    sourceCode: {
      type: String,
      required: true,
    },
    mode: {
      type: String,
      enum: ['execute', 'submit', 'interview'],
      default: 'submit',
    },
    submissionEventId: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      enum: [
        'Accepted',
        'Wrong Answer',
        'Compilation Error',
        'Runtime Error',
        'Time Limit Exceeded',
        'Execution Unavailable',
      ],
      required: true,
    },
    executionMode: {
      type: String,
      enum: ['docker_sandbox', 'remote_sandbox', 'mock_preview', 'unavailable'],
      default: 'unavailable',
    },
    isVerifiedExecution: {
      type: Boolean,
      default: false,
    },
    publicResults: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    hiddenPassed: {
      type: Number,
      default: 0,
    },
    hiddenTotal: {
      type: Number,
      default: 0,
    },
    totalPassed: {
      type: Number,
      default: 0,
    },
    totalTests: {
      type: Number,
      default: 0,
    },
    runtimeMs: {
      type: Number,
      default: 0,
    },
    memoryKb: {
      type: Number,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    aiReview: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

codingSubmissionSchema.index({ userId: 1, problemId: 1, createdAt: -1 });
codingSubmissionSchema.index(
  { userId: 1, submissionEventId: 1 },
  { unique: true, partialFilterExpression: { submissionEventId: { $type: 'string' } } }
);

export const CodingSubmission = mongoose.model('CodingSubmission', codingSubmissionSchema);
