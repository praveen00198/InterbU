export interface TopicFeedbackItem {
  topic: string;
  score: number;
  feedback: string;
}

export interface PerformanceReportProps {
  id: string;
  sessionId: string;
  userId: string;
  reportVersion: string;
  overallScore: number;
  grade: string;
  categoryScores: {
    technical: number;
    communication: number;
    problemSolving: number;
    behavioral: number;
  };
  competencyBreakdown: {
    technicalAccuracy: number;
    conceptualDepth: number;
    problemSolving: number;
    communication: number;
  };
  strengths: string[];
  weaknesses: string[];
  topicWiseFeedback: TopicFeedbackItem[];
  recommendations: string[];
  suggestedTopicsToStudy: string[];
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
  public readonly categoryScores: {
    technical: number;
    communication: number;
    problemSolving: number;
    behavioral: number;
  };
  public readonly competencyBreakdown: {
    technicalAccuracy: number;
    conceptualDepth: number;
    problemSolving: number;
    communication: number;
  };
  public readonly strengths: string[];
  public readonly weaknesses: string[];
  public readonly topicWiseFeedback: TopicFeedbackItem[];
  public readonly recommendations: string[];
  public readonly suggestedTopicsToStudy: string[];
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
    this.categoryScores = props.categoryScores;
    this.competencyBreakdown = props.competencyBreakdown;
    this.strengths = props.strengths;
    this.weaknesses = props.weaknesses;
    this.topicWiseFeedback = props.topicWiseFeedback;
    this.recommendations = props.recommendations;
    this.suggestedTopicsToStudy = props.suggestedTopicsToStudy;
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
      categoryScores: this.categoryScores,
      competencyBreakdown: this.competencyBreakdown,
      strengths: this.strengths,
      weaknesses: this.weaknesses,
      topicWiseFeedback: this.topicWiseFeedback,
      recommendations: this.recommendations,
      suggestedTopicsToStudy: this.suggestedTopicsToStudy,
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
