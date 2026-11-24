import { ICandidateProfileRepository } from '../domain/ICandidateProfileRepository.js';
import { CandidateProfile } from '../domain/CandidateProfile.js';
import { CandidateProfileModel, ICandidateProfileDocument } from './MongooseCandidateProfile.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class CandidateProfileRepository implements ICandidateProfileRepository {
  private memoryProfiles = new Map<string, CandidateProfile>();

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('candidate_profiles');
    for (const [, item] of loaded) {
      if (item.userId) {
        this.memoryProfiles.set(
          item.userId,
          new CandidateProfile({
            id: item.id,
            userId: item.userId,
            headline: item.headline,
            experienceYears: item.experienceYears,
            experienceTier: item.experienceTier,
            targetRoles: item.targetRoles,
            primarySkills: item.primarySkills,
            summary: item.summary,
            createdAt: new Date(item.createdAt),
            updatedAt: new Date(item.updatedAt),
            version: item.version,
          })
        );
      }
    }
  }

  private mapDocumentToDomain(doc: ICandidateProfileDocument): CandidateProfile {
    return new CandidateProfile({
      id: doc._id,
      userId: doc.userId,
      headline: doc.headline,
      experienceYears: doc.experienceYears,
      experienceTier: doc.experienceTier,
      targetRoles: doc.targetRoles,
      primarySkills: doc.primarySkills,
      summary: doc.summary,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      version: doc.version,
    });
  }

  async findByUserId(userId: string): Promise<CandidateProfile | null> {
    if (isDatabaseConnected()) {
      const doc = await CandidateProfileModel.findOne({ userId }).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memoryProfiles.get(userId) || null;
  }

  async create(profile: CandidateProfile): Promise<CandidateProfile> {
    if (isDatabaseConnected()) {
      const created = await CandidateProfileModel.create({
        _id: profile.id,
        userId: profile.userId,
        headline: profile.headline,
        experienceYears: profile.experienceYears,
        experienceTier: profile.experienceTier,
        targetRoles: profile.targetRoles,
        primarySkills: profile.primarySkills,
        summary: profile.summary,
        version: profile.version,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memoryProfiles.set(profile.userId, profile);
    PersistentFileStore.saveCollection('candidate_profiles', this.memoryProfiles);
    return profile;
  }

  async update(profile: CandidateProfile): Promise<CandidateProfile> {
    profile.updatedAt = new Date();
    profile.version += 1;
    if (isDatabaseConnected()) {
      const updated = await CandidateProfileModel.findOneAndUpdate(
        { userId: profile.userId },
        {
          headline: profile.headline,
          experienceYears: profile.experienceYears,
          experienceTier: profile.experienceTier,
          targetRoles: profile.targetRoles,
          primarySkills: profile.primarySkills,
          summary: profile.summary,
          updatedAt: profile.updatedAt,
          version: profile.version,
        },
        { new: true, upsert: true }
      ).exec();
      return this.mapDocumentToDomain(updated);
    }
    this.memoryProfiles.set(profile.userId, profile);
    PersistentFileStore.saveCollection('candidate_profiles', this.memoryProfiles);
    return profile;
  }
}
