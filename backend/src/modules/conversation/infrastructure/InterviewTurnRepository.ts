import { IInterviewTurnRepository } from '../domain/IInterviewTurnRepository.js';
import { InterviewTurn } from '../domain/InterviewTurn.js';
import { InterviewTurnModel, IInterviewTurnDocument } from './MongooseInterviewTurn.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class InterviewTurnRepository implements IInterviewTurnRepository {
  private memoryTurns: InterviewTurn[] = [];

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('interview_turns');
    for (const [, item] of loaded) {
      this.memoryTurns.push(
        new InterviewTurn({
          id: item.id,
          sessionId: item.sessionId,
          sequence: item.sequence,
          speaker: item.speaker,
          messageType: item.messageType,
          text: item.text,
          topic: item.topic,
          isFollowUp: item.isFollowUp,
          expectedConcepts: item.expectedConcepts,
          audioUrl: item.audioUrl,
          latencyMs: item.latencyMs,
          createdAt: new Date(item.createdAt),
        })
      );
    }
  }

  private mapDocumentToDomain(doc: IInterviewTurnDocument): InterviewTurn {
    return new InterviewTurn({
      id: doc._id,
      sessionId: doc.sessionId,
      sequence: doc.sequence,
      speaker: doc.speaker,
      messageType: doc.messageType,
      text: doc.text,
      topic: doc.topic,
      isFollowUp: doc.isFollowUp,
      expectedConcepts: doc.expectedConcepts,
      audioUrl: doc.audioUrl,
      latencyMs: doc.latencyMs,
      createdAt: doc.createdAt,
    });
  }

  async findBySessionId(sessionId: string): Promise<InterviewTurn[]> {
    if (isDatabaseConnected()) {
      const docs = await InterviewTurnModel.find({ sessionId }).sort({ sequence: 1 }).exec();
      return docs.map((doc) => this.mapDocumentToDomain(doc));
    }
    return this.memoryTurns
      .filter((t) => t.sessionId === sessionId)
      .sort((a, b) => a.sequence - b.sequence);
  }

  async findBySessionIdAndSequence(sessionId: string, sequence: number): Promise<InterviewTurn | null> {
    if (isDatabaseConnected()) {
      const doc = await InterviewTurnModel.findOne({ sessionId, sequence }).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memoryTurns.find((t) => t.sessionId === sessionId && t.sequence === sequence) || null;
  }

  async create(turn: InterviewTurn): Promise<InterviewTurn> {
    if (isDatabaseConnected()) {
      const created = await InterviewTurnModel.create({
        _id: turn.id,
        sessionId: turn.sessionId,
        sequence: turn.sequence,
        speaker: turn.speaker,
        messageType: turn.messageType,
        text: turn.text,
        topic: turn.topic,
        isFollowUp: turn.isFollowUp,
        expectedConcepts: turn.expectedConcepts,
        audioUrl: turn.audioUrl,
        latencyMs: turn.latencyMs,
        createdAt: turn.createdAt,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memoryTurns.push(turn);
    const turnMap = new Map<string, InterviewTurn>();
    this.memoryTurns.forEach((t) => turnMap.set(t.id, t));
    PersistentFileStore.saveCollection('interview_turns', turnMap);
    return turn;
  }
}
