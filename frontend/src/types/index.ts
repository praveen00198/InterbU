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

export interface ResumeAnalysisData {
  extractedSkills: string[];
  experience: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
  projects: Array<{
    name: string;
    techStack: string[];
    description: string;
  }>;
  summary: string;
}

export interface Resume {
  id: string;
  userId: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  analysis?: ResumeAnalysisData;
  uploadedAt: string;
}

export interface TopicCoverageItem {
  topic: string;
  targetQuestions: number;
  askedQuestions: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface InterviewSession {
  id: string;
  userId: string;
  sessionSource: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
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
  audioUrl?: string;
  createdAt: string;
}

export interface AnswerEvaluation {
  id: string;
  sessionId: string;
  turnId: string;
  questionText: string;
  candidateAnswer: string;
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
  generatedAt: string;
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
