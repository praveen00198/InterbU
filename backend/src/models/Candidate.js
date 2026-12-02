import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/db.js';
import { readCollection, writeCollection } from '../utils/fileStore.js';

const CandidateSchema = new mongoose.Schema({
  candidateId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, default: 'Candidate' },
  originalFilename: { type: String, default: 'resume.txt' },
  profile: {
    name: { type: String, default: 'Candidate' },
    education: { type: [String], default: [] },
    skills: {
      languages: { type: [String], default: [] },
      frameworks: { type: [String], default: [] },
      tools: { type: [String], default: [] },
      concepts: { type: [String], default: [] },
    },
    projects: {
      type: [
        {
          title: String,
          description: String,
          techStack: [String],
        },
      ],
      default: [],
    },
    experience: {
      type: [
        {
          role: String,
          company: String,
          duration: String,
          responsibilities: [String],
        },
      ],
      default: [],
    },
  },
  resumeText: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const CandidateMongo = mongoose.models.Candidate || mongoose.model('Candidate', CandidateSchema);
const COLLECTION = 'candidates';

export const CandidateModel = {
  async create(doc) {
    if (isDatabaseConnected()) {
      const created = await CandidateMongo.create(doc);
      return created.toObject();
    }
    const items = readCollection(COLLECTION);
    const record = { ...doc, createdAt: doc.createdAt || new Date().toISOString() };
    items.unshift(record);
    writeCollection(COLLECTION, items);
    return record;
  },

  async findAll() {
    if (isDatabaseConnected()) {
      return CandidateMongo.find().sort({ createdAt: -1 }).lean();
    }
    return readCollection(COLLECTION);
  },

  async findById(candidateId) {
    if (isDatabaseConnected()) {
      return CandidateMongo.findOne({ candidateId }).lean();
    }
    return readCollection(COLLECTION).find((c) => c.candidateId === candidateId) || null;
  },

  async updateProfile(candidateId, profile) {
    const name = profile?.name || 'Candidate';
    if (isDatabaseConnected()) {
      return CandidateMongo.findOneAndUpdate(
        { candidateId },
        { $set: { profile, name } },
        { new: true }
      ).lean();
    }
    const items = readCollection(COLLECTION);
    const idx = items.findIndex((c) => c.candidateId === candidateId);
    if (idx === -1) return null;
    items[idx] = { ...items[idx], profile, name };
    writeCollection(COLLECTION, items);
    return items[idx];
  },

  async deleteById(candidateId) {
    if (isDatabaseConnected()) {
      const res = await CandidateMongo.deleteOne({ candidateId });
      return res.deletedCount > 0;
    }
    const items = readCollection(COLLECTION);
    const filtered = items.filter((c) => c.candidateId !== candidateId);
    writeCollection(COLLECTION, filtered);
    return filtered.length !== items.length;
  },
};
