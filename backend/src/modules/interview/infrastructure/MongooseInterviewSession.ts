import mongoose, { Schema } from 'mongoose';
import { TopicCoverageItem } from '../domain/InterviewSession.js';

export interface IInterviewSessionDocument {
  _id: string;
  userId: string;
  sessionSource: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  targetDurationMinutes: number;
  status: string;
  currentTurnSequence: number;
  maxTurns: number;
  resumeId?: string;
  resumeSnapshot?: Record<string, unknown>;
  learningContextId?: string;
  learningObjectives?: string[];
  topicCoverage: TopicCoverageItem[];
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

const InterviewSessionSchema = new Schema<IInterviewSessionDocument>(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true },
    sessionSource: { type: String, enum: ['direct', 'platform_a'], default: 'direct' },
    interviewMode: { type: String, enum: ['technical', 'behavioral', 'mixed', 'module_based'], required: true },
    persona: { type: String, enum: ['professional', 'friendly', 'challenging', 'strict'], default: 'professional' },
    targetRole: { type: String, required: true },
    difficulty: { type: String, enum: ['junior', 'mid', 'senior', 'staff'], default: 'mid' },
    targetDurationMinutes: { type: Number, default: 30 },
    status: { type: String, required: true, default: 'created' },
    currentTurnSequence: { type: Number, default: 0 },
    maxTurns: { type: Number, default: 6 },
    resumeId: { type: String },
    resumeSnapshot: { type: Schema.Types.Mixed },
    learningContextId: { type: String },
    learningObjectives: { type: [String], default: [] },
    topicCoverage: [Schema.Types.Mixed],
    startedAt: { type: Date },
    completedAt: { type: Date },
    version: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    _id: false,
    versionKey: 'version',
  }
);

InterviewSessionSchema.index({ userId: 1, createdAt: -1 });
InterviewSessionSchema.index({ userId: 1, status: 1 });

export const InterviewSessionModel =
  mongoose.models.InterviewSession ||
  mongoose.model<IInterviewSessionDocument>('InterviewSession', InterviewSessionSchema);
