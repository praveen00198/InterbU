import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/db.js';
import { readCollection, writeCollection } from '../utils/fileStore.js';

const SessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  candidateId: { type: String, required: true, index: true },
  candidateName: { type: String, default: 'Candidate' },
  interviewType: { type: String, enum: ['technical', 'behavioral', 'mixed'], required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  currentDifficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  maxQuestions: { type: Number, default: 8 },
  mainQuestionsAsked: { type: Number, default: 0 },
  currentTopic: { type: String, default: '' },
  followUpsOnCurrentTopic: { type: Number, default: 0 },
  askedTopics: { type: [String], default: [] },
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date, default: null },
});

const SessionMongo = mongoose.models.Session || mongoose.model('Session', SessionSchema);
const COLLECTION = 'sessions';

export const SessionModel = {
  async create(doc) {
    if (isDatabaseConnected()) {
      const created = await SessionMongo.create(doc);
      return created.toObject();
    }
    const items = readCollection(COLLECTION);
    const record = { ...doc, startTime: doc.startTime || new Date().toISOString() };
    items.unshift(record);
    writeCollection(COLLECTION, items);
    return record;
  },

  async findById(sessionId) {
    if (isDatabaseConnected()) {
      return SessionMongo.findOne({ sessionId }).lean();
    }
    return readCollection(COLLECTION).find((s) => s.sessionId === sessionId) || null;
  },

  async findAll() {
    if (isDatabaseConnected()) {
      return SessionMongo.find().sort({ startTime: -1 }).lean();
    }
    return readCollection(COLLECTION);
  },

  async update(sessionId, patch) {
    if (isDatabaseConnected()) {
      return SessionMongo.findOneAndUpdate({ sessionId }, { $set: patch }, { new: true }).lean();
    }
    const items = readCollection(COLLECTION);
    const idx = items.findIndex((s) => s.sessionId === sessionId);
    if (idx === -1) return null;
    items[idx] = { ...items[idx], ...patch };
    writeCollection(COLLECTION, items);
    return items[idx];
  },
};
