import { IInterviewSessionRepository } from '../domain/IInterviewSessionRepository.js';
import { InterviewSession, InterviewLifecycleStatus } from '../domain/InterviewSession.js';
import { InterviewSessionModel, IInterviewSessionDocument } from './MongooseInterviewSession.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';
import { normalizeDifficulty } from '../../ai-orchestration/infrastructure/llmService.js';

export class InterviewSessionRepository implements IInterviewSessionRepository {
  private memorySessions = new Map<string, InterviewSession>();

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('interview_sessions');
    for (const [id, item] of loaded) {
      this.memorySessions.set(
        id,
        new InterviewSession({
          id: item.id,
          userId: item.userId,
          sessionSource: item.sessionSource,
          interviewMode: item.interviewMode,
          persona: item.persona,
          targetRole: item.targetRole,
          difficulty: normalizeDifficulty(item.difficulty),
          targetDurationMinutes: item.targetDurationMinutes,
          status: item.status as InterviewLifecycleStatus,
          currentTurnSequence: item.currentTurnSequence,
          maxTurns: item.maxTurns,
          mainQuestionCount: item.mainQuestionCount ?? item.currentTurnSequence ?? 0,
          maxMainQuestions: item.maxMainQuestions ?? 8,
          currentTopic: item.currentTopic ?? '',
          followUpCountForCurrentTopic: item.followUpCountForCurrentTopic ?? 0,
          askedTopics: item.askedTopics ?? [],
          resumeId: item.resumeId,
          resumeSnapshot: item.resumeSnapshot,
          learningContextId: item.learningContextId,
          learningObjectives: item.learningObjectives,
          topicCoverage: item.topicCoverage,
          startedAt: item.startedAt ? new Date(item.startedAt) : undefined,
          completedAt: item.completedAt ? new Date(item.completedAt) : undefined,
          createdAt: new Date(item.createdAt),
          updatedAt: new Date(item.updatedAt),
          version: item.version,
        })
      );
    }
  }

  private mapDocumentToDomain(doc: IInterviewSessionDocument): InterviewSession {
    return new InterviewSession({
      id: doc._id,
      userId: doc.userId,
      sessionSource: doc.sessionSource,
      interviewMode: doc.interviewMode,
      persona: doc.persona,
      targetRole: doc.targetRole,
      difficulty: normalizeDifficulty(doc.difficulty),
      targetDurationMinutes: doc.targetDurationMinutes,
      status: doc.status as InterviewLifecycleStatus,
      currentTurnSequence: doc.currentTurnSequence,
      maxTurns: doc.maxTurns,
      mainQuestionCount: doc.mainQuestionCount ?? 0,
      maxMainQuestions: doc.maxMainQuestions ?? 8,
      currentTopic: doc.currentTopic ?? '',
      followUpCountForCurrentTopic: doc.followUpCountForCurrentTopic ?? 0,
      askedTopics: doc.askedTopics ?? [],
      resumeId: doc.resumeId,
      resumeSnapshot: doc.resumeSnapshot,
      learningContextId: doc.learningContextId,
      learningObjectives: doc.learningObjectives,
      topicCoverage: doc.topicCoverage,
      startedAt: doc.startedAt,
      completedAt: doc.completedAt,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      version: doc.version,
    });
  }

  async findById(id: string): Promise<InterviewSession | null> {
    if (isDatabaseConnected()) {
      const doc = await InterviewSessionModel.findById(id).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memorySessions.get(id) || null;
  }

  async findByUserId(userId: string): Promise<InterviewSession[]> {
    if (isDatabaseConnected()) {
      const docs = await InterviewSessionModel.find({ userId }).sort({ createdAt: -1 }).exec();
      return docs.map((doc) => this.mapDocumentToDomain(doc));
    }
    return Array.from(this.memorySessions.values())
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async create(session: InterviewSession): Promise<InterviewSession> {
    if (isDatabaseConnected()) {
      const created = await InterviewSessionModel.create({
        _id: session.id,
        userId: session.userId,
        sessionSource: session.sessionSource,
        interviewMode: session.interviewMode,
        persona: session.persona,
        targetRole: session.targetRole,
        difficulty: session.difficulty,
        targetDurationMinutes: session.targetDurationMinutes,
        status: session.status,
        currentTurnSequence: session.currentTurnSequence,
        maxTurns: session.maxTurns,
        mainQuestionCount: session.mainQuestionCount,
        maxMainQuestions: session.maxMainQuestions,
        currentTopic: session.currentTopic,
        followUpCountForCurrentTopic: session.followUpCountForCurrentTopic,
        askedTopics: session.askedTopics,
        resumeId: session.resumeId,
        resumeSnapshot: session.resumeSnapshot,
        learningContextId: session.learningContextId,
        learningObjectives: session.learningObjectives,
        topicCoverage: session.topicCoverage,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        version: session.version,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memorySessions.set(session.id, session);
    PersistentFileStore.saveCollection('interview_sessions', this.memorySessions);
    return session;
  }

  async update(session: InterviewSession): Promise<InterviewSession> {
    if (isDatabaseConnected()) {
      const updated = await InterviewSessionModel.findByIdAndUpdate(
        session.id,
        {
          status: session.status,
          difficulty: session.difficulty,
          currentTurnSequence: session.currentTurnSequence,
          mainQuestionCount: session.mainQuestionCount,
          currentTopic: session.currentTopic,
          followUpCountForCurrentTopic: session.followUpCountForCurrentTopic,
          askedTopics: session.askedTopics,
          topicCoverage: session.topicCoverage,
          startedAt: session.startedAt,
          completedAt: session.completedAt,
          updatedAt: session.updatedAt,
          version: session.version,
        },
        { new: true }
      ).exec();
      if (!updated) throw new Error('Session not found for update');
      return this.mapDocumentToDomain(updated);
    }
    this.memorySessions.set(session.id, session);
    PersistentFileStore.saveCollection('interview_sessions', this.memorySessions);
    return session;
  }
}
