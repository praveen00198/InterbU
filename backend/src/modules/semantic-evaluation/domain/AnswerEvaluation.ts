export interface AnswerEvaluationScores {
  technicalAccuracy: number;
  conceptualDepth: number;
  reasoningLogic: number;
  communicationClarity: number;
  compositeScore: number;
}

export interface AnswerEvaluationProps {
  id: string;
  sessionId: string;
  turnId: string;
  questionText: string;
  candidateAnswer: string;
  topic?: string;
  isFollowUp?: boolean;
  rubricVersion: string;
  // Primary 0-10 adaptive evaluation fields
  completenessScore: number;
  technicalDepthScore: number;
  clarityScore: number;
  gaps: string[];
  strengths: string[];
  verdict: 'weak' | 'average' | 'good';
  // Extended 0-100 compatibility & audit fields
  scores: AnswerEvaluationScores;
  demonstratedConcepts: string[];
  partiallyUnderstoodConcepts: string[];
  missingConcepts: string[];
  misconceptions: string[];
  evidenceQuotations: string[];
  feedback: string;
  evaluatedAt: Date;
}

export class AnswerEvaluation {
  public readonly id: string;
  public readonly sessionId: string;
  public readonly turnId: string;
  public readonly questionText: string;
  public readonly candidateAnswer: string;
  public readonly topic?: string;
  public readonly isFollowUp: boolean;
  public readonly rubricVersion: string;
  public readonly completenessScore: number;
  public readonly technicalDepthScore: number;
  public readonly clarityScore: number;
  public readonly gaps: string[];
  public readonly strengths: string[];
  public readonly verdict: 'weak' | 'average' | 'good';
  public readonly scores: AnswerEvaluationScores;
  public readonly demonstratedConcepts: string[];
  public readonly partiallyUnderstoodConcepts: string[];
  public readonly missingConcepts: string[];
  public readonly misconceptions: string[];
  public readonly evidenceQuotations: string[];
  public readonly feedback: string;
  public readonly evaluatedAt: Date;

  constructor(props: AnswerEvaluationProps) {
    this.id = props.id;
    this.sessionId = props.sessionId;
    this.turnId = props.turnId;
    this.questionText = props.questionText;
    this.candidateAnswer = props.candidateAnswer;
    this.topic = props.topic;
    this.isFollowUp = props.isFollowUp ?? false;
    this.rubricVersion = props.rubricVersion;
    this.completenessScore = props.completenessScore;
    this.technicalDepthScore = props.technicalDepthScore;
    this.clarityScore = props.clarityScore;
    this.gaps = props.gaps;
    this.strengths = props.strengths;
    this.verdict = props.verdict;
    this.scores = props.scores;
    this.demonstratedConcepts = props.demonstratedConcepts;
    this.partiallyUnderstoodConcepts = props.partiallyUnderstoodConcepts;
    this.missingConcepts = props.missingConcepts;
    this.misconceptions = props.misconceptions;
    this.evidenceQuotations = props.evidenceQuotations;
    this.feedback = props.feedback;
    this.evaluatedAt = props.evaluatedAt;
  }

  public toJSON() {
    return {
      id: this.id,
      sessionId: this.sessionId,
      turnId: this.turnId,
      questionText: this.questionText,
      candidateAnswer: this.candidateAnswer,
      topic: this.topic,
      isFollowUp: this.isFollowUp,
      completenessScore: this.completenessScore,
      technicalDepthScore: this.technicalDepthScore,
      clarityScore: this.clarityScore,
      gaps: this.gaps,
      strengths: this.strengths,
      verdict: this.verdict,
      scores: this.scores,
      demonstratedConcepts: this.demonstratedConcepts,
      partiallyUnderstoodConcepts: this.partiallyUnderstoodConcepts,
      missingConcepts: this.missingConcepts,
      misconceptions: this.misconceptions,
      evidenceQuotations: this.evidenceQuotations,
      feedback: this.feedback,
      evaluatedAt: this.evaluatedAt,
    };
  }
}
