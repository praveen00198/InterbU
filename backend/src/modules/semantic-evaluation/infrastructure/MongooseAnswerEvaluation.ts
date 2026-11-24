import mongoose, { Schema } from 'mongoose';
import { AnswerEvaluationScores } from '../domain/AnswerEvaluation.js';

export interface IAnswerEvaluationDocument {
  _id: string;
  sessionId: string;
  turnId: string;
  questionText: string;
  candidateAnswer: string;
  rubricVersion: string;
  scores: AnswerEvaluationScores;
  demonstratedConcepts: string[];
  partiallyUnderstoodConcepts: string[];
  missingConcepts: string[];
  misconceptions: string[];
  evidenceQuotations: string[];
  feedback: string;
  evaluatedAt: Date;
}

const AnswerEvaluationSchema = new Schema<IAnswerEvaluationDocument>(
  {
    _id: { type: String, required: true },
    sessionId: { type: String, required: true },
    turnId: { type: String, required: true, unique: true },
    questionText: { type: String, required: true },
    candidateAnswer: { type: String, required: true },
    rubricVersion: { type: String, default: '1.0' },
    scores: {
      technicalAccuracy: { type: Number, required: true },
      conceptualDepth: { type: Number, required: true },
      reasoningLogic: { type: Number, required: true },
      communicationClarity: { type: Number, required: true },
      compositeScore: { type: Number, required: true },
    },
    demonstratedConcepts: { type: [String], default: [] },
    partiallyUnderstoodConcepts: { type: [String], default: [] },
    missingConcepts: { type: [String], default: [] },
    misconceptions: { type: [String], default: [] },
    evidenceQuotations: { type: [String], default: [] },
    feedback: { type: String, default: '' },
    evaluatedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    _id: false,
  }
);

AnswerEvaluationSchema.index({ sessionId: 1 });

export const AnswerEvaluationModel =
  mongoose.models.AnswerEvaluation ||
  mongoose.model<IAnswerEvaluationDocument>('AnswerEvaluation', AnswerEvaluationSchema);
