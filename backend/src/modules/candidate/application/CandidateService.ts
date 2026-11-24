import { v4 as uuidv4 } from 'uuid';
import { ICandidateProfileRepository } from '../domain/ICandidateProfileRepository.js';
import { CandidateProfile } from '../domain/CandidateProfile.js';

export interface UpdateCandidateProfileDTO {
  headline?: string;
  experienceYears?: number;
  experienceTier?: 'entry' | 'mid' | 'senior' | 'lead';
  targetRoles?: string[];
  primarySkills?: string[];
  summary?: string;
}

export class CandidateService {
  constructor(private candidateProfileRepo: ICandidateProfileRepository) {}

  async getProfile(userId: string): Promise<CandidateProfile> {
    let profile = await this.candidateProfileRepo.findByUserId(userId);
    if (!profile) {
      // Auto-create blank profile for new user
      profile = new CandidateProfile({
        id: `prof_${uuidv4().replace(/-/g, '').slice(0, 16)}`,
        userId,
        headline: '',
        experienceYears: 0,
        experienceTier: 'entry',
        targetRoles: [],
        primarySkills: [],
        summary: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1,
      });
      profile = await this.candidateProfileRepo.create(profile);
    }
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateCandidateProfileDTO): Promise<CandidateProfile> {
    let profile = await this.candidateProfileRepo.findByUserId(userId);
    if (!profile) {
      profile = new CandidateProfile({
        id: `prof_${uuidv4().replace(/-/g, '').slice(0, 16)}`,
        userId,
        headline: dto.headline || '',
        experienceYears: dto.experienceYears ?? 0,
        experienceTier: dto.experienceTier || 'entry',
        targetRoles: dto.targetRoles || [],
        primarySkills: dto.primarySkills || [],
        summary: dto.summary || '',
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1,
      });
      return this.candidateProfileRepo.create(profile);
    }

    if (dto.headline !== undefined) profile.headline = dto.headline;
    if (dto.experienceYears !== undefined) profile.experienceYears = dto.experienceYears;
    if (dto.experienceTier !== undefined) profile.experienceTier = dto.experienceTier;
    if (dto.targetRoles !== undefined) profile.targetRoles = dto.targetRoles;
    if (dto.primarySkills !== undefined) profile.primarySkills = dto.primarySkills;
    if (dto.summary !== undefined) profile.summary = dto.summary;

    return this.candidateProfileRepo.update(profile);
  }
}
