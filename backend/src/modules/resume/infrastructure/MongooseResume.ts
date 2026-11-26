import mongoose, { Schema } from 'mongoose';
import { ResumeAnalysisData } from '../domain/Resume.js';

export interface IResumeDocument {
  _id: string;
  userId: string;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  checksumSha256: string;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  resumeText?: string;
  analysis?: ResumeAnalysisData;
  uploadedAt: Date;
}

const ResumeSchema = new Schema<IResumeDocument>(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true },
    storageKey: { type: String, required: true },
    originalFilename: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true },
    checksumSha256: { type: String, required: true },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    resumeText: { type: String, default: '' },
    analysis: {
      type: Schema.Types.Mixed,
      default: null,
    },
    uploadedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    _id: false,
  }
);

ResumeSchema.index({ userId: 1, uploadedAt: -1 });

export const ResumeModel =
  mongoose.models.Resume || mongoose.model<IResumeDocument>('Resume', ResumeSchema);
