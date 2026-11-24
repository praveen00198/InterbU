import { Resume } from './Resume.js';

export interface IResumeRepository {
  findById(id: string): Promise<Resume | null>;
  findByUserId(userId: string): Promise<Resume[]>;
  create(resume: Resume): Promise<Resume>;
  update(resume: Resume): Promise<Resume>;
  delete(id: string): Promise<boolean>;
}
