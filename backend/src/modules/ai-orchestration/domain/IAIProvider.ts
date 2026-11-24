export interface InterviewPromptContext {
  targetRole: string;
  experienceTier: 'entry' | 'mid' | 'senior' | 'lead';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  currentTurnSequence: number;
  maxTurns: number;
  topicCoverage: Array<{ topic: string; status: string }>;
  candidateResumeSummary?: string;
  learningObjectives?: string[];
  recentTurns: Array<{
    speaker: 'interviewer' | 'candidate';
    text: string;
  }>;
}

export interface GeneratedQuestionResult {
  questionText: string;
  topic: string;
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  questionType: 'conceptual' | 'deep_dive_probe' | 'coding_challenge' | 'behavioral_scenario';
  expectedConcepts: string[];
  rationale: string;
}

export interface AnswerEvaluationContext {
  questionText: string;
  candidateAnswerText: string;
  expectedConcepts: string[];
  targetRole: string;
  difficulty: string;
}

export interface AnswerEvaluationResult {
  demonstratedConcepts: string[];
  partiallyUnderstoodConcepts: string[];
  missingConcepts: string[];
  misconceptions: string[];
  technicalAccuracyScore: number;
  conceptualDepthScore: number;
  reasoningLogicScore: number;
  communicationClarityScore: number;
  compositeScore: number;
  confidence: number;
  evidenceQuotations: string[];
  interviewerObservation: string;
}

export interface ReportSynthesisContext {
  targetRole: string;
  difficulty: string;
  interviewMode: string;
  turns: Array<{
    sequence: number;
    speaker: string;
    text: string;
  }>;
  evaluations: AnswerEvaluationResult[];
}

export interface PerformanceReportResult {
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
}

export interface IAIProvider {
  generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult>;
  evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult>;
  synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult>;
}
