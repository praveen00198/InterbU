import mongoose, { Schema } from 'mongoose';
import { TopicCoverageItem } from '../domain/InterviewSession.js';

export interface IInterviewSessionDocument {
  _id: string;
  userId: string;
  sessionSource: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: 'easy' | 'medium' | 'hard';
  targetDurationMinutes: number;
  status: string;
  currentTurnSequence: number;
  maxTurns: number;
  mainQuestionCount: number;
  maxMainQuestions: number;
  currentTopic: string;
  followUpCountForCurrentTopic: number;
  askedTopics: string[];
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
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    targetDurationMinutes: { type: Number, default: 30 },
    status: { type: String, required: true, default: 'created' },
    currentTurnSequence: { type: Number, default: 0 },
    maxTurns: { type: Number, default: 24 },
    mainQuestionCount: { type: Number, default: 0 },
    maxMainQuestions: { type: Number, default: 8 },
    currentTopic: { type: String, default: '' },
    followUpCountForCurrentTopic: { type: Number, default: 0 },
    askedTopics: { type: [String], default: [] },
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
