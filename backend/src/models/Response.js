import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/db.js';
import { readCollection, writeCollection } from '../utils/fileStore.js';

const ResponseSchema = new mongoose.Schema({
  responseId: { type: String, required: true, unique: true },
  sessionId: { type: String, required: true, index: true },
  questionNumber: { type: Number, required: true },
  questionText: { type: String, required: true },
  topic: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  answer: { type: String, default: '' },
  evaluation: {
    type: {
      completenessScore: Number,
      technicalDepthScore: Number,
      clarityScore: Number,
      gaps: [String],
      strengths: [String],
      verdict: { type: String, enum: ['weak', 'average', 'good'] },
      feedback: String,
    },
    default: null,
  },
  isFollowUp: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
});

const ResponseMongo = mongoose.models.Response || mongoose.model('Response', ResponseSchema);
const COLLECTION = 'responses';

export const ResponseModel = {
  async create(doc) {
    if (isDatabaseConnected()) {
      const created = await ResponseMongo.create(doc);
      return created.toObject();
    }
    const items = readCollection(COLLECTION);
    const record = { ...doc, timestamp: doc.timestamp || new Date().toISOString() };
    items.push(record);
    writeCollection(COLLECTION, items);
    return record;
  },

  async findBySessionId(sessionId) {
    if (isDatabaseConnected()) {
      return ResponseMongo.find({ sessionId }).sort({ questionNumber: 1, timestamp: 1 }).lean();
    }
    return readCollection(COLLECTION)
      .filter((r) => r.sessionId === sessionId)
      .sort((a, b) => a.questionNumber - b.questionNumber);
  },

  async updateAnswerAndEvaluation(responseId, answer, evaluation) {
    if (isDatabaseConnected()) {
      return ResponseMongo.findOneAndUpdate(
        { responseId },
        { $set: { answer, evaluation, timestamp: new Date() } },
        { new: true }
      ).lean();
    }
    const items = readCollection(COLLECTION);
    const idx = items.findIndex((r) => r.responseId === responseId);
    if (idx === -1) return null;
    items[idx] = { ...items[idx], answer, evaluation, timestamp: new Date().toISOString() };
    writeCollection(COLLECTION, items);
    return items[idx];
  },
};
