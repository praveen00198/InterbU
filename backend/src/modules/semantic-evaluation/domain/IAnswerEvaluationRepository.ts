import { AnswerEvaluation } from './AnswerEvaluation.js';

export interface IAnswerEvaluationRepository {
  findBySessionId(sessionId: string): Promise<AnswerEvaluation[]>;
  findByTurnId(turnId: string): Promise<AnswerEvaluation | null>;
  create(evaluation: AnswerEvaluation): Promise<AnswerEvaluation>;
}
