import { CandidateProfile } from './CandidateProfile.js';

export interface ICandidateProfileRepository {
  findByUserId(userId: string): Promise<CandidateProfile | null>;
  create(profile: CandidateProfile): Promise<CandidateProfile>;
  update(profile: CandidateProfile): Promise<CandidateProfile>;
}
