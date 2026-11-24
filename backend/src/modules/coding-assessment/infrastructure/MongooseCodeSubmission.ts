import mongoose, { Schema } from 'mongoose';

export interface ICodeSubmissionDocument {
  _id: string;
  sessionId?: string;
  turnId?: string;
  userId: string;
  language: 'typescript' | 'javascript' | 'python';
  sourceCode: string;
  status: 'passed' | 'failed' | 'timeout' | 'error';
  executionDurationMs: number;
  stdout: string;
  stderr: string;
  createdAt: Date;
}

const CodeSubmissionSchema = new Schema<ICodeSubmissionDocument>(
  {
    _id: { type: String, required: true },
    sessionId: { type: String },
    turnId: { type: String },
    userId: { type: String, required: true },
    language: { type: String, enum: ['typescript', 'javascript', 'python'], required: true },
    sourceCode: { type: String, required: true },
    status: { type: String, enum: ['passed', 'failed', 'timeout', 'error'], required: true },
    executionDurationMs: { type: Number, default: 0 },
    stdout: { type: String, default: '' },
    stderr: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    _id: false,
  }
);

CodeSubmissionSchema.index({ sessionId: 1, createdAt: -1 });

export const CodeSubmissionModel =
  mongoose.models.CodeSubmission ||
  mongoose.model<ICodeSubmissionDocument>('CodeSubmission', CodeSubmissionSchema);
