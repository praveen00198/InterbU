export interface PerformanceReportProps {
  id: string;
  sessionId: string;
  userId: string;
  reportVersion: string;
  overallScore: number;
  grade: string;
  competencyBreakdown: {
    technicalAccuracy: number;
    conceptualDepth: number;
    problemSolving: number;
    communication: number;
  };
  strengths: string[];
  weaknesses: string[];
  learningRoadmap: Array<{
    topic: string;
    recommendation: string;
  }>;
  generatedAt: Date;
}

export class PerformanceReport {
  public readonly id: string;
  public readonly sessionId: string;
  public readonly userId: string;
  public readonly reportVersion: string;
  public readonly overallScore: number;
  public readonly grade: string;
  public readonly competencyBreakdown: {
    technicalAccuracy: number;
    conceptualDepth: number;
    problemSolving: number;
    communication: number;
  };
  public readonly strengths: string[];
  public readonly weaknesses: string[];
  public readonly learningRoadmap: Array<{
    topic: string;
    recommendation: string;
  }>;
  public readonly generatedAt: Date;

  constructor(props: PerformanceReportProps) {
    this.id = props.id;
    this.sessionId = props.sessionId;
    this.userId = props.userId;
    this.reportVersion = props.reportVersion;
    this.overallScore = props.overallScore;
    this.grade = props.grade;
    this.competencyBreakdown = props.competencyBreakdown;
    this.strengths = props.strengths;
    this.weaknesses = props.weaknesses;
    this.learningRoadmap = props.learningRoadmap;
    this.generatedAt = props.generatedAt;
  }

  public toJSON() {
    return {
      id: this.id,
      sessionId: this.sessionId,
      userId: this.userId,
      reportVersion: this.reportVersion,
      overallScore: this.overallScore,
      grade: this.grade,
      competencyBreakdown: this.competencyBreakdown,
      strengths: this.strengths,
      weaknesses: this.weaknesses,
      learningRoadmap: this.learningRoadmap,
      generatedAt: this.generatedAt,
    };
  }
}

export interface IPerformanceReportRepository {
  findBySessionId(sessionId: string): Promise<PerformanceReport | null>;
  findByUserId(userId: string): Promise<PerformanceReport[]>;
  create(report: PerformanceReport): Promise<PerformanceReport>;
}
