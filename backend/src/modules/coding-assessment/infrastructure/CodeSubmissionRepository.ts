import { ICodeSubmissionRepository, CodeSubmission } from '../domain/CodeSubmission.js';
import { CodeSubmissionModel, ICodeSubmissionDocument } from './MongooseCodeSubmission.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class CodeSubmissionRepository implements ICodeSubmissionRepository {
  private memorySubmissions: CodeSubmission[] = [];

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('code_submissions');
    for (const [, item] of loaded) {
      this.memorySubmissions.push(
        new CodeSubmission({
          id: item.id,
          sessionId: item.sessionId,
          turnId: item.turnId,
          userId: item.userId,
          language: item.language,
          sourceCode: item.sourceCode,
          status: item.status,
          executionDurationMs: item.executionDurationMs,
          stdout: item.stdout,
          stderr: item.stderr,
          createdAt: new Date(item.createdAt),
        })
      );
    }
  }

  private mapDocumentToDomain(doc: ICodeSubmissionDocument): CodeSubmission {
    return new CodeSubmission({
      id: doc._id,
      sessionId: doc.sessionId,
      turnId: doc.turnId,
      userId: doc.userId,
      language: doc.language,
      sourceCode: doc.sourceCode,
      status: doc.status,
      executionDurationMs: doc.executionDurationMs,
      stdout: doc.stdout,
      stderr: doc.stderr,
      createdAt: doc.createdAt,
    });
  }

  async findById(id: string): Promise<CodeSubmission | null> {
    if (isDatabaseConnected()) {
      const doc = await CodeSubmissionModel.findById(id).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memorySubmissions.find((s) => s.id === id) || null;
  }

  async findBySessionId(sessionId: string): Promise<CodeSubmission[]> {
    if (isDatabaseConnected()) {
      const docs = await CodeSubmissionModel.find({ sessionId }).sort({ createdAt: -1 }).exec();
      return docs.map((doc) => this.mapDocumentToDomain(doc));
    }
    return this.memorySubmissions.filter((s) => s.sessionId === sessionId);
  }

  async create(submission: CodeSubmission): Promise<CodeSubmission> {
    if (isDatabaseConnected()) {
      const created = await CodeSubmissionModel.create({
        _id: submission.id,
        sessionId: submission.sessionId,
        turnId: submission.turnId,
        userId: submission.userId,
        language: submission.language,
        sourceCode: submission.sourceCode,
        status: submission.status,
        executionDurationMs: submission.executionDurationMs,
        stdout: submission.stdout,
        stderr: submission.stderr,
        createdAt: submission.createdAt,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memorySubmissions.push(submission);
    const subMap = new Map<string, CodeSubmission>();
    this.memorySubmissions.forEach((s) => subMap.set(s.id, s));
    PersistentFileStore.saveCollection('code_submissions', subMap);
    return submission;
  }
}
