import { IPerformanceReportRepository, PerformanceReport } from '../domain/PerformanceReport.js';
import { PerformanceReportModel, IPerformanceReportDocument } from './MongoosePerformanceReport.js';
import { isDatabaseConnected } from '../../../infrastructure/database/connection.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export class PerformanceReportRepository implements IPerformanceReportRepository {
  private memoryReports: PerformanceReport[] = [];

  constructor() {
    const loaded = PersistentFileStore.loadCollection<any>('performance_reports');
    for (const [, item] of loaded) {
      const cb = item.competencyBreakdown || { technicalAccuracy: 0, conceptualDepth: 0, problemSolving: 0, communication: 0 };
      this.memoryReports.push(
        new PerformanceReport({
          id: item.id,
          sessionId: item.sessionId,
          userId: item.userId,
          reportVersion: item.reportVersion || '2.0',
          overallScore: item.overallScore,
          grade: item.grade,
          categoryScores: item.categoryScores || {
            technical: cb.technicalAccuracy,
            communication: cb.communication,
            problemSolving: cb.problemSolving,
            behavioral: cb.communication,
          },
          competencyBreakdown: cb,
          strengths: item.strengths || [],
          weaknesses: item.weaknesses || [],
          topicWiseFeedback: item.topicWiseFeedback || [],
          recommendations: item.recommendations || [],
          suggestedTopicsToStudy: item.suggestedTopicsToStudy || [],
          learningRoadmap: item.learningRoadmap || [],
          generatedAt: new Date(item.generatedAt),
        })
      );
    }
  }

  private mapDocumentToDomain(doc: IPerformanceReportDocument): PerformanceReport {
    return new PerformanceReport({
      id: doc._id,
      sessionId: doc.sessionId,
      userId: doc.userId,
      reportVersion: doc.reportVersion,
      overallScore: doc.overallScore,
      grade: doc.grade,
      categoryScores: doc.categoryScores || {
        technical: doc.competencyBreakdown.technicalAccuracy,
        communication: doc.competencyBreakdown.communication,
        problemSolving: doc.competencyBreakdown.problemSolving,
        behavioral: doc.competencyBreakdown.communication,
      },
      competencyBreakdown: doc.competencyBreakdown,
      strengths: doc.strengths,
      weaknesses: doc.weaknesses,
      topicWiseFeedback: doc.topicWiseFeedback || [],
      recommendations: doc.recommendations || [],
      suggestedTopicsToStudy: doc.suggestedTopicsToStudy || [],
      learningRoadmap: doc.learningRoadmap,
      generatedAt: doc.generatedAt,
    });
  }

  async findBySessionId(sessionId: string): Promise<PerformanceReport | null> {
    if (isDatabaseConnected()) {
      const doc = await PerformanceReportModel.findOne({ sessionId }).exec();
      return doc ? this.mapDocumentToDomain(doc) : null;
    }
    return this.memoryReports.find((r) => r.sessionId === sessionId) || null;
  }

  async findByUserId(userId: string): Promise<PerformanceReport[]> {
    if (isDatabaseConnected()) {
      const docs = await PerformanceReportModel.find({ userId }).sort({ generatedAt: -1 }).exec();
      return docs.map((doc) => this.mapDocumentToDomain(doc));
    }
    return this.memoryReports
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime());
  }

  async create(report: PerformanceReport): Promise<PerformanceReport> {
    if (isDatabaseConnected()) {
      const created = await PerformanceReportModel.create({
        _id: report.id,
        sessionId: report.sessionId,
        userId: report.userId,
        reportVersion: report.reportVersion,
        overallScore: report.overallScore,
        grade: report.grade,
        categoryScores: report.categoryScores,
        competencyBreakdown: report.competencyBreakdown,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        topicWiseFeedback: report.topicWiseFeedback,
        recommendations: report.recommendations,
        suggestedTopicsToStudy: report.suggestedTopicsToStudy,
        learningRoadmap: report.learningRoadmap,
        generatedAt: report.generatedAt,
      });
      return this.mapDocumentToDomain(created);
    }
    this.memoryReports.push(report);
    const reportMap = new Map<string, PerformanceReport>();
    this.memoryReports.forEach((r) => reportMap.set(r.id, r));
    PersistentFileStore.saveCollection('performance_reports', reportMap);
    return report;
  }
}
