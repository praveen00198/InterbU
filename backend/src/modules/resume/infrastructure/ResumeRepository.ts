import { IResumeRepository } from '../domain/IResumeRepository.js';
import { Resume } from '../domain/Resume.js';
import { ResumeModel, IResumeDocument } from './MongooseResume.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class ResumeRepository implements IResumeRepository {
  private memoryResumes = new Map<string, Resume>();

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('resumes');
    for (const [id, item] of loaded) {
      this.memoryResumes.set(
        id,
        new Resume({
          id: item.id,
          userId: item.userId,
          storageKey: item.storageKey,
          originalFilename: item.originalFilename,
          mimeType: item.mimeType,
          fileSizeBytes: item.fileSizeBytes,
          checksumSha256: item.checksumSha256,
          processingStatus: item.processingStatus,
          resumeText: item.resumeText,
          analysis: item.analysis,
          uploadedAt: new Date(item.uploadedAt),
        })
      );
    }
  }

  private mapDocumentToDomain(doc: IResumeDocument): Resume {
    return new Resume({
      id: doc._id,
      userId: doc.userId,
      storageKey: doc.storageKey,
      originalFilename: doc.originalFilename,
      mimeType: doc.mimeType,
      fileSizeBytes: doc.fileSizeBytes,
      checksumSha256: doc.checksumSha256,
      processingStatus: doc.processingStatus,
      resumeText: doc.resumeText,
      analysis: doc.analysis,
      uploadedAt: doc.uploadedAt,
    });
  }

  async findById(id: string): Promise<Resume | null> {
    if (isDatabaseConnected()) {
      const doc = await ResumeModel.findById(id).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memoryResumes.get(id) || null;
  }

  async findByUserId(userId: string): Promise<Resume[]> {
    if (isDatabaseConnected()) {
      const docs = await ResumeModel.find({ userId }).sort({ uploadedAt: -1 }).exec();
      return docs.map((doc) => this.mapDocumentToDomain(doc));
    }
    return Array.from(this.memoryResumes.values())
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
  }

  async create(resume: Resume): Promise<Resume> {
    if (isDatabaseConnected()) {
      const created = await ResumeModel.create({
        _id: resume.id,
        userId: resume.userId,
        storageKey: resume.storageKey,
        originalFilename: resume.originalFilename,
        mimeType: resume.mimeType,
        fileSizeBytes: resume.fileSizeBytes,
        checksumSha256: resume.checksumSha256,
        processingStatus: resume.processingStatus,
        resumeText: resume.resumeText,
        analysis: resume.analysis,
        uploadedAt: resume.uploadedAt,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memoryResumes.set(resume.id, resume);
    PersistentFileStore.saveCollection('resumes', this.memoryResumes);
    return resume;
  }

  async update(resume: Resume): Promise<Resume> {
    if (isDatabaseConnected()) {
      const updated = await ResumeModel.findByIdAndUpdate(
        resume.id,
        {
          processingStatus: resume.processingStatus,
          resumeText: resume.resumeText,
          analysis: resume.analysis,
        },
        { new: true }
      ).exec();
      if (!updated) throw new Error('Resume not found for update');
      return this.mapDocumentToDomain(updated);
    }
    this.memoryResumes.set(resume.id, resume);
    PersistentFileStore.saveCollection('resumes', this.memoryResumes);
    return resume;
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      const res = await ResumeModel.findByIdAndDelete(id).exec();
      return !!res;
    }
    return this.memoryResumes.delete(id);
  }
}
