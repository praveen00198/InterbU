import mongoose, { Schema } from 'mongoose';

export interface IInterviewTurnDocument {
  _id: string;
  sessionId: string;
  sequence: number;
  speaker: 'interviewer' | 'candidate';
  messageType: 'question' | 'answer' | 'clarification' | 'code_prompt';
  text: string;
  topic?: string;
  isFollowUp?: boolean;
  expectedConcepts?: string[];
  audioUrl?: string;
  latencyMs?: number;
  createdAt: Date;
}

const InterviewTurnSchema = new Schema<IInterviewTurnDocument>(
  {
    _id: { type: String, required: true },
    sessionId: { type: String, required: true },
    sequence: { type: Number, required: true },
    speaker: { type: String, enum: ['interviewer', 'candidate'], required: true },
    messageType: { type: String, enum: ['question', 'answer', 'clarification', 'code_prompt'], required: true },
    text: { type: String, required: true },
    topic: { type: String, default: '' },
    isFollowUp: { type: Boolean, default: false },
    expectedConcepts: { type: [String], default: [] },
    audioUrl: { type: String },
    latencyMs: { type: Number },
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    _id: false,
  }
);

// Include speaker in the unique index so question (turn N) and answer (turn N) do not collide
InterviewTurnSchema.index({ sessionId: 1, sequence: 1, speaker: 1 }, { unique: true });
InterviewTurnSchema.index({ sessionId: 1, createdAt: 1 });

export const InterviewTurnModel =
  mongoose.models.InterviewTurn || mongoose.model<IInterviewTurnDocument>('InterviewTurn', InterviewTurnSchema);
