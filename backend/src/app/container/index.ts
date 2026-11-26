import { config } from '../../config/index.js';
import { UserRepository } from '../../modules/identity/infrastructure/UserRepository.js';
import { IdentityService } from '../../modules/identity/application/IdentityService.js';
import { AuthController } from '../../modules/identity/presentation/authController.js';

import { CandidateProfileRepository } from '../../modules/candidate/infrastructure/CandidateProfileRepository.js';
import { CandidateService } from '../../modules/candidate/application/CandidateService.js';
import { CandidateController } from '../../modules/candidate/presentation/candidateController.js';

import { ResumeRepository } from '../../modules/resume/infrastructure/ResumeRepository.js';
import { ResumeService } from '../../modules/resume/application/ResumeService.js';
import { ResumeController } from '../../modules/resume/presentation/resumeController.js';

import { OllamaAdapter } from '../../modules/ai-orchestration/infrastructure/OllamaAdapter.js';
import { GeminiAdapter } from '../../modules/ai-orchestration/infrastructure/GeminiAdapter.js';
import { MockAIAdapter } from '../../modules/ai-orchestration/infrastructure/MockAIAdapter.js';
import { AIOrchestrator } from '../../modules/ai-orchestration/application/AIOrchestrator.js';
import { IAIProvider } from '../../modules/ai-orchestration/domain/IAIProvider.js';

import { SafetyService } from '../../modules/safety/application/SafetyService.js';

import { InterviewSessionRepository } from '../../modules/interview/infrastructure/InterviewSessionRepository.js';
import { InterviewTurnRepository } from '../../modules/conversation/infrastructure/InterviewTurnRepository.js';
import { AnswerEvaluationRepository } from '../../modules/semantic-evaluation/infrastructure/AnswerEvaluationRepository.js';
import { PerformanceReportRepository } from '../../modules/reporting/infrastructure/PerformanceReportRepository.js';
import { InterviewSessionService } from '../../modules/interview/application/InterviewSessionService.js';
import { InterviewController } from '../../modules/interview/presentation/interviewController.js';
import { ReportController } from '../../modules/reporting/presentation/reportController.js';

import { SubprocessSandboxAdapter } from '../../modules/sandbox-execution/infrastructure/SubprocessSandboxAdapter.js';
import { CodeSubmissionRepository } from '../../modules/coding-assessment/infrastructure/CodeSubmissionRepository.js';
import { CodingAssessmentService } from '../../modules/coding-assessment/application/CodingAssessmentService.js';
import { CodingController } from '../../modules/coding-assessment/presentation/codingController.js';

import { LearningIntegrationService } from '../../modules/learning-integration/application/LearningIntegrationService.js';
import { IntegrationController } from '../../modules/learning-integration/presentation/integrationController.js';

export function createContainer(overrides?: { aiProvider?: IAIProvider }) {
  // Persistence Repositories
  const userRepo = new UserRepository();
  const candidateProfileRepo = new CandidateProfileRepository();
  const resumeRepo = new ResumeRepository();
  const sessionRepo = new InterviewSessionRepository();
  const turnRepo = new InterviewTurnRepository();
  const evaluationRepo = new AnswerEvaluationRepository();
  const reportRepo = new PerformanceReportRepository();
  const codeSubmissionRepo = new CodeSubmissionRepository();

  // Adapters & External Infrastructure (100% offline Ollama default)
  const aiProvider =
    overrides?.aiProvider ??
    (config.AI_PROVIDER === 'mock'
      ? new MockAIAdapter()
      : config.AI_PROVIDER === 'gemini'
      ? new GeminiAdapter()
      : new OllamaAdapter());
  const aiOrchestrator = new AIOrchestrator(aiProvider);
  const sandboxRunner = new SubprocessSandboxAdapter();

  // Core Domain Services
  const safetyService = new SafetyService();
  const identityService = new IdentityService(userRepo);
  const candidateService = new CandidateService(candidateProfileRepo);
  const resumeService = new ResumeService(resumeRepo, aiOrchestrator);
  const codingService = new CodingAssessmentService(codeSubmissionRepo, sandboxRunner);
  const integrationService = new LearningIntegrationService();
  const interviewService = new InterviewSessionService(
    sessionRepo,
    turnRepo,
    evaluationRepo,
    reportRepo,
    aiOrchestrator,
    safetyService,
    integrationService,
    resumeRepo
  );

  // Presentation Controllers
  const authController = new AuthController(identityService);
  const candidateController = new CandidateController(candidateService);
  const resumeController = new ResumeController(resumeService);
  const interviewController = new InterviewController(interviewService);
  const codingController = new CodingController(codingService);
  const reportController = new ReportController(reportRepo);
  const integrationController = new IntegrationController(integrationService, interviewService, identityService);

  return {
    authController,
    candidateController,
    resumeController,
    interviewController,
    codingController,
    reportController,
    integrationController,
    safetyService,
    interviewService,
    codingService,
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
