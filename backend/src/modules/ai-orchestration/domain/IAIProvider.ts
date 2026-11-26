export type InterviewDifficulty = 'easy' | 'medium' | 'hard';

export interface StructuredResumeProfile {
  name: string;
  education: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
  skills: {
    languages: string[];
    frameworks: string[];
    tools: string[];
    concepts: string[];
  };
  projects: Array<{
    title: string;
    description: string;
    techStack: string[];
  }>;
  experience: Array<{
    role: string;
    company: string;
    duration: string;
    responsibilities: string[];
  }>;
  summary?: string;
}

export interface InterviewPromptContext {
  targetRole: string;
  experienceTier: 'entry' | 'mid' | 'senior' | 'lead';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  difficulty: InterviewDifficulty;
  currentMainQuestionNumber: number;
  maxMainQuestions: number;
  currentTurnSequence: number;
  maxTurns: number;
  topicCoverage: Array<{ topic: string; status: string }>;
  askedTopics: string[];
  previouslyAskedQuestions: string[];
  candidateProfile?: StructuredResumeProfile | null;
  candidateResumeSummary?: string;
  learningObjectives?: string[];
  recentTurns: Array<{
    speaker: 'interviewer' | 'candidate';
    text: string;
    topic?: string;
    isFollowUp?: boolean;
  }>;
}

export interface FollowUpPromptContext {
  targetRole: string;
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  difficulty: InterviewDifficulty;
  topic: string;
  previousQuestion: string;
  candidateAnswer: string;
  gaps: string[];
  verdict: 'weak' | 'average' | 'good';
  followUpNumber: number;
  candidateProfile?: StructuredResumeProfile | null;
}

export interface GeneratedQuestionResult {
  questionText: string;
  topic: string;
  difficulty: InterviewDifficulty;
  questionType: 'conceptual' | 'deep_dive_probe' | 'coding_challenge' | 'behavioral_scenario';
  expectedConcepts: string[];
  rationale: string;
  isFollowUp?: boolean;
}

export interface AnswerEvaluationContext {
  questionText: string;
  topic: string;
  candidateAnswerText: string;
  expectedConcepts: string[];
  targetRole: string;
  difficulty: InterviewDifficulty;
}

export interface AnswerEvaluationResult {
  // 0-10 rubric scores (primary adaptive engine metrics)
  completenessScore: number;
  technicalDepthScore: number;
  clarityScore: number;
  gaps: string[];
  strengths: string[];
  verdict: 'weak' | 'average' | 'good';

  // Extended 0-100 compatibility & audit metrics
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
  difficulty: InterviewDifficulty;
  interviewMode: string;
  candidateName?: string;
  turns: Array<{
    sequence: number;
    speaker: string;
    text: string;
    topic?: string;
    isFollowUp?: boolean;
  }>;
  evaluations: Array<
    AnswerEvaluationResult & {
      questionText?: string;
      topic?: string;
      isFollowUp?: boolean;
    }
  >;
}

export interface PerformanceReportResult {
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
  topicWiseFeedback: Array<{
    topic: string;
    score: number;
    feedback: string;
  }>;
  recommendations: string[];
  suggestedTopicsToStudy: string[];
  learningRoadmap: Array<{
    topic: string;
    recommendation: string;
  }>;
}

export interface IAIProvider {
  extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile>;
  generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult>;
  generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult>;
  evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult>;
  synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult>;
}
