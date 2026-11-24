import { InterviewTurn } from './InterviewTurn.js';

export interface IInterviewTurnRepository {
  findBySessionId(sessionId: string): Promise<InterviewTurn[]>;
  findBySessionIdAndSequence(sessionId: string, sequence: number): Promise<InterviewTurn | null>;
  create(turn: InterviewTurn): Promise<InterviewTurn>;
}
