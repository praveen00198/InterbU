import { IAnswerEvaluationRepository } from '../domain/IAnswerEvaluationRepository.js';
import { AnswerEvaluation } from '../domain/AnswerEvaluation.js';
import { AnswerEvaluationModel, IAnswerEvaluationDocument } from './MongooseAnswerEvaluation.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class AnswerEvaluationRepository implements IAnswerEvaluationRepository {
  private memoryEvaluations: AnswerEvaluation[] = [];

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('answer_evaluations');
    for (const [, item] of loaded) {
      this.memoryEvaluations.push(
        new AnswerEvaluation({
          id: item.id,
          sessionId: item.sessionId,
          turnId: item.turnId,
          questionText: item.questionText,
          candidateAnswer: item.candidateAnswer,
          topic: item.topic,
          isFollowUp: item.isFollowUp ?? false,
          rubricVersion: item.rubricVersion || '2.0',
          completenessScore: item.completenessScore ?? Math.round((item.scores?.technicalAccuracy || 0) / 10),
          technicalDepthScore: item.technicalDepthScore ?? Math.round((item.scores?.conceptualDepth || 0) / 10),
          clarityScore: item.clarityScore ?? Math.round((item.scores?.communicationClarity || 0) / 10),
          gaps: item.gaps ?? item.missingConcepts ?? [],
          strengths: item.strengths ?? item.demonstratedConcepts ?? [],
          verdict: item.verdict ?? 'average',
          scores: item.scores,
          demonstratedConcepts: item.demonstratedConcepts || [],
          partiallyUnderstoodConcepts: item.partiallyUnderstoodConcepts || [],
          missingConcepts: item.missingConcepts || [],
          misconceptions: item.misconceptions || [],
          evidenceQuotations: item.evidenceQuotations || [],
          feedback: item.feedback || '',
          evaluatedAt: new Date(item.evaluatedAt),
        })
      );
    }
  }

  private mapDocumentToDomain(doc: IAnswerEvaluationDocument): AnswerEvaluation {
    return new AnswerEvaluation({
      id: doc._id,
      sessionId: doc.sessionId,
      turnId: doc.turnId,
      questionText: doc.questionText,
      candidateAnswer: doc.candidateAnswer,
      topic: doc.topic,
      isFollowUp: doc.isFollowUp ?? false,
      rubricVersion: doc.rubricVersion,
      completenessScore: doc.completenessScore,
      technicalDepthScore: doc.technicalDepthScore,
      clarityScore: doc.clarityScore,
      gaps: doc.gaps || [],
      strengths: doc.strengths || [],
      verdict: doc.verdict || 'average',
      scores: doc.scores,
      demonstratedConcepts: doc.demonstratedConcepts,
      partiallyUnderstoodConcepts: doc.partiallyUnderstoodConcepts,
      missingConcepts: doc.missingConcepts,
      misconceptions: doc.misconceptions,
      evidenceQuotations: doc.evidenceQuotations,
      feedback: doc.feedback,
      evaluatedAt: doc.evaluatedAt,
    });
  }

  async findBySessionId(sessionId: string): Promise<AnswerEvaluation[]> {
    if (isDatabaseConnected()) {
      const docs = await AnswerEvaluationModel.find({ sessionId }).exec();
      return docs.map((doc) => this.mapDocumentToDomain(doc));
    }
    return this.memoryEvaluations.filter((e) => e.sessionId === sessionId);
  }

  async findByTurnId(turnId: string): Promise<AnswerEvaluation | null> {
    if (isDatabaseConnected()) {
      const doc = await AnswerEvaluationModel.findOne({ turnId }).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memoryEvaluations.find((e) => e.turnId === turnId) || null;
  }

  async create(evaluation: AnswerEvaluation): Promise<AnswerEvaluation> {
    if (isDatabaseConnected()) {
      const created = await AnswerEvaluationModel.create({
        _id: evaluation.id,
        sessionId: evaluation.sessionId,
        turnId: evaluation.turnId,
        questionText: evaluation.questionText,
        candidateAnswer: evaluation.candidateAnswer,
        topic: evaluation.topic,
        isFollowUp: evaluation.isFollowUp,
        rubricVersion: evaluation.rubricVersion,
        completenessScore: evaluation.completenessScore,
        technicalDepthScore: evaluation.technicalDepthScore,
        clarityScore: evaluation.clarityScore,
        gaps: evaluation.gaps,
        strengths: evaluation.strengths,
        verdict: evaluation.verdict,
        scores: evaluation.scores,
        demonstratedConcepts: evaluation.demonstratedConcepts,
        partiallyUnderstoodConcepts: evaluation.partiallyUnderstoodConcepts,
        missingConcepts: evaluation.missingConcepts,
        misconceptions: evaluation.misconceptions,
        evidenceQuotations: evaluation.evidenceQuotations,
        feedback: evaluation.feedback,
        evaluatedAt: evaluation.evaluatedAt,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memoryEvaluations.push(evaluation);
    const evalMap = new Map<string, AnswerEvaluation>();
    this.memoryEvaluations.forEach((e) => evalMap.set(e.id, e));
    PersistentFileStore.saveCollection('answer_evaluations', evalMap);
    return evaluation;
  }
}
