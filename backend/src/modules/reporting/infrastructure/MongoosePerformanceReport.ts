import mongoose, { Schema } from 'mongoose';
import { TopicFeedbackItem } from '../domain/PerformanceReport.js';

export interface IPerformanceReportDocument {
  _id: string;
  sessionId: string;
  userId: string;
  reportVersion: string;
  overallScore: number;
  grade: string;
  categoryScores: {
    technical: number;
    communication: number;
    problemSolving: number;
    behavioral: number;
  };
  competencyBreakdown: {
    technicalAccuracy: number;
    conceptualDepth: number;
    problemSolving: number;
    communication: number;
  };
  strengths: string[];
  weaknesses: string[];
  topicWiseFeedback: TopicFeedbackItem[];
  recommendations: string[];
  suggestedTopicsToStudy: string[];
  learningRoadmap: Array<{
    topic: string;
    recommendation: string;
  }>;
  generatedAt: Date;
}

const PerformanceReportSchema = new Schema<IPerformanceReportDocument>(
  {
    _id: { type: String, required: true },
    sessionId: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    reportVersion: { type: String, default: '2.0' },
    overallScore: { type: Number, required: true },
    grade: { type: String, required: true },
    categoryScores: {
      technical: { type: Number, default: 0 },
      communication: { type: Number, default: 0 },
      problemSolving: { type: Number, default: 0 },
      behavioral: { type: Number, default: 0 },
    },
    competencyBreakdown: {
      technicalAccuracy: { type: Number, required: true },
      conceptualDepth: { type: Number, required: true },
      problemSolving: { type: Number, required: true },
      communication: { type: Number, required: true },
    },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    topicWiseFeedback: [Schema.Types.Mixed],
    recommendations: { type: [String], default: [] },
    suggestedTopicsToStudy: { type: [String], default: [] },
    learningRoadmap: [Schema.Types.Mixed],
    generatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    _id: false,
  }
);

PerformanceReportSchema.index({ userId: 1, generatedAt: -1 });

export const PerformanceReportModel =
  mongoose.models.PerformanceReport ||
  mongoose.model<IPerformanceReportDocument>('PerformanceReport', PerformanceReportSchema);
