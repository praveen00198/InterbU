import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/db.js';
import { readCollection, writeCollection } from '../utils/fileStore.js';

const ReportSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  candidateId: { type: String, required: true, index: true },
  overallScore: { type: Number, required: true },
  categoryScores: {
    technical: { type: Number, default: 0 },
    communication: { type: Number, default: 0 },
    problemSolving: { type: Number, default: 0 },
    behavioral: { type: Number, default: 0 },
  },
  strengths: { type: [String], default: [] },
  weaknesses: { type: [String], default: [] },
  topicWiseFeedback: {
    type: [
      {
        topic: String,
        score: Number,
        feedback: String,
      },
    ],
    default: [],
  },
  recommendations: { type: [String], default: [] },
  suggestedTopicsToStudy: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
});

const ReportMongo = mongoose.models.Report || mongoose.model('Report', ReportSchema);
const COLLECTION = 'reports';

export const ReportModel = {
  async create(doc) {
    if (isDatabaseConnected()) {
      const created = await ReportMongo.findOneAndUpdate(
        { sessionId: doc.sessionId },
        { $set: doc },
        { upsert: true, new: true }
      ).lean();
      return created;
    }
    const items = readCollection(COLLECTION).filter((r) => r.sessionId !== doc.sessionId);
    const record = { ...doc, createdAt: doc.createdAt || new Date().toISOString() };
    items.unshift(record);
    writeCollection(COLLECTION, items);
    return record;
  },

  async findBySessionId(sessionId) {
    if (isDatabaseConnected()) {
      return ReportMongo.findOne({ sessionId }).lean();
    }
    return readCollection(COLLECTION).find((r) => r.sessionId === sessionId) || null;
  },

  async findAll() {
    if (isDatabaseConnected()) {
      return ReportMongo.find().sort({ createdAt: -1 }).lean();
    }
    return readCollection(COLLECTION);
  },
};
