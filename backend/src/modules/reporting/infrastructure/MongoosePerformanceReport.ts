import mongoose, { Schema } from 'mongoose';

export interface IPerformanceReportDocument {
  _id: string;
  sessionId: string;
  userId: string;
  reportVersion: string;
  overallScore: number;
  grade: string;
  competencyBreakdown: {
    technicalAccuracy: number;
    conceptualDepth: number;
    problemSolving: number;
    communication: number;
  };
  strengths: string[];
  weaknesses: string[];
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
    reportVersion: { type: String, default: '1.0' },
    overallScore: { type: Number, required: true },
    grade: { type: String, required: true },
    competencyBreakdown: {
      technicalAccuracy: { type: Number, required: true },
      conceptualDepth: { type: Number, required: true },
      problemSolving: { type: Number, required: true },
      communication: { type: Number, required: true },
    },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    learningRoadmap: [Schema.Types.Mixed],
    generatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    _id: false,
  }
);

PerformanceReportSchema.index({ sessionId: 1 }, { unique: true });
PerformanceReportSchema.index({ userId: 1, generatedAt: -1 });

export const PerformanceReportModel =
  mongoose.models.PerformanceReport ||
  mongoose.model<IPerformanceReportDocument>('PerformanceReport', PerformanceReportSchema);
