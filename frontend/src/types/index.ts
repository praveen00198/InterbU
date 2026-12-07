export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'candidate' | 'admin';
  accountStatus: string;
  createdAt: string;
}

export interface CandidateProfile {
  id: string;
  userId: string;
  headline: string;
  experienceYears: number;
  experienceTier: 'entry' | 'mid' | 'senior' | 'lead';
  targetRoles: string[];
  primarySkills: string[];
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeSkillsGroup {
  languages: string[];
  frameworks: string[];
  tools: string[];
  concepts: string[];
}

export interface ResumeAnalysisData {
  name: string;
  education: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
  skills: ResumeSkillsGroup;
  projects: Array<{
    title: string;
    name?: string;
    description: string;
    techStack: string[];
  }>;
  experience: Array<{
    role: string;
    company: string;
    duration: string;
    responsibilities: string[];
    highlights?: string[];
  }>;
  summary: string;
  extractedSkills: string[];
}

export interface Resume {
  id: string;
  userId: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  resumeText?: string;
  analysis?: ResumeAnalysisData;
  uploadedAt: string;
}

export interface TopicCoverageItem {
  topic: string;
  targetQuestions: number;
  askedQuestions: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export type InterviewDifficulty = 'easy' | 'medium' | 'hard';

export interface InterviewSession {
  id: string;
  userId: string;
  sessionSource: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: InterviewDifficulty;
  targetDurationMinutes: number;
  status:
    | 'created'
    | 'preparing'
    | 'ready'
    | 'in_progress'
    | 'paused'
    | 'paused_safety'
    | 'completed'
    | 'evaluating'
    | 'report_generated'
    | 'abandoned';
  currentTurnSequence: number;
  maxTurns: number;
  mainQuestionCount: number;
  maxMainQuestions: number;
  currentTopic: string;
  followUpCountForCurrentTopic: number;
  askedTopics: string[];
  resumeId?: string;
  topicCoverage: TopicCoverageItem[];
  learningObjectives?: string[];
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface InterviewTurn {
  id: string;
  sessionId: string;
  sequence: number;
  speaker: 'interviewer' | 'candidate';
  messageType: 'question' | 'answer' | 'clarification' | 'code_prompt';
  text: string;
  topic?: string;
  isFollowUp?: boolean;
  expectedConcepts?: string[];
  audioUrl?: string;
  createdAt: string;
}

export interface AnswerEvaluation {
  id: string;
  sessionId: string;
  turnId: string;
  questionText: string;
  candidateAnswer: string;
  topic?: string;
  isFollowUp?: boolean;
  completenessScore: number;
  technicalDepthScore: number;
  clarityScore: number;
  gaps: string[];
  strengths: string[];
  verdict: 'weak' | 'average' | 'good';
  scores: {
    technicalAccuracy: number;
    conceptualDepth: number;
    reasoningLogic: number;
    communicationClarity: number;
    compositeScore: number;
  };
  demonstratedConcepts: string[];
  partiallyUnderstoodConcepts: string[];
  missingConcepts: string[];
  misconceptions: string[];
  evidenceQuotations: string[];
  feedback: string;
  evaluatedAt: string;
}

export interface PerformanceReport {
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
  generatedAt: string;
}

export interface SystemHealthStatus {
  status: string;
  uptimeSeconds: number;
  database: 'connected' | 'local-file-fallback';
  llm: {
    reachable: boolean;
    url: string;
    model: string;
    modelAvailable: boolean;
    availableModels: string[];
    error?: string;
  };
  timestamp: string;
}

export interface CrisisResource {
  name: string;
  region: string;
  contact: string;
  available: string;
  type: 'phone' | 'text' | 'emergency';
}

export interface CompactLearningContext {
  courseId: string;
  courseTitle: string;
  moduleId: string;
  moduleTitle: string;
  completionStatus: string;
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  topics: Array<{ id: string; name: string }>;
  learningObjectives: string[];
}
