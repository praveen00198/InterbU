import {
  User,
  CandidateProfile,
  Resume,
  ResumeAnalysisData,
  InterviewSession,
  InterviewTurn,
  AnswerEvaluation,
  PerformanceReport,
  SystemHealthStatus,
  CrisisResource,
  CompactLearningContext,
} from '../../types/index.js';

const API_BASE = '/api/v1';

export class ApiError extends Error {
  public code: string;
  public status: number;
  public details?: unknown;

  constructor(message: string, status: number, code = 'ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('interviewgenai_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('interviewgenai_token', token);
    } else {
      localStorage.removeItem('interviewgenai_token');
    }
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>),
    };

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.error?.message || `HTTP ${response.status} Request Failed`;
      const errorCode = data?.error?.code || 'REQUEST_FAILED';
      const details = data?.error?.details;
      throw new ApiError(errorMsg, response.status, errorCode, details);
    }

    return data.data as T;
  }

  // Auth Endpoints
  async register(body: { email: string; password: string; fullName: string }) {
    const res = await this.request<{ user: User; accessToken: string; refreshToken: string }>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(body) }
    );
    this.setToken(res.accessToken);
    return res;
  }

  async login(body: { email: string; password: string }) {
    const res = await this.request<{ user: User; accessToken: string; refreshToken: string }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify(body) }
    );
    this.setToken(res.accessToken);
    return res;
  }

  async getCurrentUser() {
    return this.request<{ user: User }>('/auth/me');
  }

  logout() {
    this.setToken(null);
  }

  // Candidate Profile
  async getProfile() {
    return this.request<CandidateProfile>('/candidates/profile');
  }

  async updateProfile(profile: Partial<CandidateProfile>) {
    return this.request<CandidateProfile>('/candidates/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  }

  // Health & Local LLM Diagnostics
  async getHealth() {
    return this.request<SystemHealthStatus>('/health');
  }

  // Resume Management
  async uploadResume(file: File) {
    const formData = new FormData();
    formData.append('resume', file);
    return this.request<Resume>('/resumes/upload', {
      method: 'POST',
      body: formData,
    });
  }

  async uploadResumeText(resumeText: string, filename = 'pasted-resume.txt') {
    return this.request<Resume>('/resumes/upload', {
      method: 'POST',
      body: JSON.stringify({ resumeText, filename }),
    });
  }

  async updateResumeAnalysis(id: string, analysis: Partial<ResumeAnalysisData>) {
    return this.request<Resume>(`/resumes/${id}/analysis`, {
      method: 'PUT',
      body: JSON.stringify(analysis),
    });
  }

  async listResumes() {
    return this.request<Resume[]>('/resumes');
  }

  async getResumeAnalysis(id: string) {
    return this.request<Resume>(`/resumes/${id}/analysis`);
  }

  async deleteResume(id: string) {
    return this.request<{ deleted: boolean }>(`/resumes/${id}`, { method: 'DELETE' });
  }

  // Interview Sessions
  async createInterview(body: {
    interviewMode: string;
    persona: string;
    targetRole: string;
    difficulty: string;
    targetDurationMinutes: number;
    maxMainQuestions?: number;
    resumeId?: string;
  }) {
    return this.request<InterviewSession>('/interviews', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async listInterviews() {
    return this.request<InterviewSession[]>('/interviews');
  }

  async getInterview(id: string) {
    return this.request<{
      session: InterviewSession;
      turns: InterviewTurn[];
      evaluations: AnswerEvaluation[];
      report: PerformanceReport | null;
    }>(`/interviews/${id}`);
  }

  async startInterview(id: string) {
    return this.request<{
      session: InterviewSession;
      openingQuestion: InterviewTurn;
    }>(`/interviews/${id}/start`, { method: 'POST' });
  }

  async submitAnswer(sessionId: string, sequence: number, answerText: string) {
    return this.request<{
      session: InterviewSession;
      evaluation: AnswerEvaluation;
      nextQuestion: InterviewTurn | null;
      isComplete: boolean;
      adaptiveDecision?: string;
    }>(`/interviews/${sessionId}/turns`, {
      method: 'POST',
      body: JSON.stringify({ sequence, answerText }),
    });
  }

  async completeInterview(id: string) {
    return this.request<PerformanceReport>(`/interviews/${id}/complete`, {
      method: 'POST',
    });
  }

  // Coding Sandbox Execution
  async executeCode(body: {
    language: string;
    sourceCode: string;
    testCases?: Array<{ id: string; name: string; input: string; expectedOutput: string }>;
  }) {
    return this.request<{
      passed: boolean;
      exitCode: number;
      durationMs: number;
      stdout: string;
      stderr: string;
      testResults: Array<{ testCaseId: string; name: string; passed: boolean; actualOutput: string; expectedOutput: string }>;
      timedOut: boolean;
      submissionId: string;
    }>('/coding/execute', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // Reports
  async getReport(sessionId: string) {
    return this.request<PerformanceReport>(`/reports/${sessionId}`);
  }

  async listUserReports() {
    return this.request<PerformanceReport[]>('/reports/user/all');
  }

  // Platform A Integration
  async launchPlatformA(launchToken: string) {
    const res = await this.request<{
      assessmentSessionId: string;
      redirectUrl: string;
      learningContext: CompactLearningContext;
      accessToken: string;
      user: User;
    }>('/integrations/launch', {
      method: 'POST',
      body: JSON.stringify({ launchToken }),
    });
    if (res.accessToken) {
      this.setToken(res.accessToken);
    }
    return res;
  }

  async generateTestLaunchToken() {
    return this.request<{ launchToken: string; ttlSeconds: number }>('/integrations/test-token', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  // Safety
  async getCrisisResources() {
    return this.request<CrisisResource[]>('/safety/crisis-resources');
  }
}

export const api = new ApiClient();
