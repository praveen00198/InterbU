import mongoose, { Schema } from 'mongoose';

export interface ICandidateProfileDocument {
  _id: string;
  userId: string;
  headline: string;
  experienceYears: number;
  experienceTier: 'entry' | 'mid' | 'senior' | 'lead';
  targetRoles: string[];
  primarySkills: string[];
  summary: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

const CandidateProfileSchema = new Schema<ICandidateProfileDocument>(
  {
    _id: { type: String, required: true },
    userId: { type: String, required: true, unique: true },
    headline: { type: String, default: '' },
    experienceYears: { type: Number, default: 0 },
    experienceTier: { type: String, enum: ['entry', 'mid', 'senior', 'lead'], default: 'entry' },
    targetRoles: { type: [String], default: [] },
    primarySkills: { type: [String], default: [] },
    summary: { type: String, default: '' },
    version: { type: Number, default: 1 },
  },
  {
    timestamps: true,
    _id: false,
    versionKey: 'version',
  }
);



export const CandidateProfileModel =
  mongoose.models.CandidateProfile ||
  mongoose.model<ICandidateProfileDocument>('CandidateProfile', CandidateProfileSchema);
