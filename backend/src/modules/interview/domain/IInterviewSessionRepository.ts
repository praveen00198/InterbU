import { InterviewSession } from './InterviewSession.js';

export interface IInterviewSessionRepository {
  findById(id: string): Promise<InterviewSession | null>;
  findByUserId(userId: string): Promise<InterviewSession[]>;
  create(session: InterviewSession): Promise<InterviewSession>;
  update(session: InterviewSession): Promise<InterviewSession>;
}
