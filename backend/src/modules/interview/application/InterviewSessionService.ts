import { v4 as uuidv4 } from 'uuid';
import { IInterviewSessionRepository } from '../domain/IInterviewSessionRepository.js';
import { InterviewSession, InterviewLifecycleStatus, TopicCoverageItem } from '../domain/InterviewSession.js';
import { IInterviewTurnRepository } from '../../conversation/domain/IInterviewTurnRepository.js';
import { InterviewTurn } from '../../conversation/domain/InterviewTurn.js';
import { IAnswerEvaluationRepository } from '../../semantic-evaluation/domain/IAnswerEvaluationRepository.js';
import { AnswerEvaluation } from '../../semantic-evaluation/domain/AnswerEvaluation.js';
import { AIOrchestrator } from '../../ai-orchestration/application/AIOrchestrator.js';
import { SafetyService } from '../../safety/application/SafetyService.js';
import { IPerformanceReportRepository, PerformanceReport } from '../../reporting/domain/PerformanceReport.js';
import { LearningIntegrationService } from '../../learning-integration/application/LearningIntegrationService.js';
import { NotFoundError, ForbiddenError, ValidationError, SafetyInterventionError } from '../../../shared/errors/index.js';
import { logger } from '../../../shared/utilities/logger.js';

export interface CreateInterviewDTO {
  userId: string;
  sessionSource?: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  targetDurationMinutes: number;
  resumeId?: string;
  resumeSnapshot?: Record<string, unknown>;
  learningContextId?: string;
  learningObjectives?: string[];
}

export interface SubmitAnswerDTO {
  userId: string;
  sessionId: string;
  sequence: number;
  answerText: string;
}

export class InterviewSessionService {
  constructor(
    private sessionRepo: IInterviewSessionRepository,
    private turnRepo: IInterviewTurnRepository,
    private evaluationRepo: IAnswerEvaluationRepository,
    private reportRepo: IPerformanceReportRepository,
    private aiOrchestrator: AIOrchestrator,
    private safetyService: SafetyService,
    private integrationService?: LearningIntegrationService
  ) {}

  async createSession(dto: CreateInterviewDTO): Promise<InterviewSession> {
    const sessionId = `sess_${uuidv4().replace(/-/g, '').slice(0, 16)}`;

    // Build initial topic coverage
    const topics: TopicCoverageItem[] = [
      { topic: 'System & Solution Architecture', targetQuestions: 2, askedQuestions: 0, status: 'pending' },
      { topic: 'Technical Problem Solving & Concurrency', targetQuestions: 2, askedQuestions: 0, status: 'pending' },
      { topic: 'Code Quality & Production Resiliency', targetQuestions: 2, askedQuestions: 0, status: 'pending' },
    ];

    const session = new InterviewSession({
      id: sessionId,
      userId: dto.userId,
      sessionSource: dto.sessionSource || 'direct',
      interviewMode: dto.interviewMode,
      persona: dto.persona,
      targetRole: dto.targetRole,
      difficulty: dto.difficulty,
      targetDurationMinutes: dto.targetDurationMinutes,
      status: 'created',
      currentTurnSequence: 0,
      maxTurns: dto.interviewMode === 'module_based' ? 4 : 6,
      resumeId: dto.resumeId,
      resumeSnapshot: dto.resumeSnapshot,
      learningContextId: dto.learningContextId,
      learningObjectives: dto.learningObjectives || [],
      topicCoverage: topics,
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
    });

    const saved = await this.sessionRepo.create(session);
    logger.info(`Interview session initialized: ${saved.id}`, { operation: 'CreateSession', sessionId: saved.id });
    return saved;
  }

  async startSession(userId: string, sessionId: string): Promise<{ session: InterviewSession; openingQuestion: InterviewTurn }> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session) throw new NotFoundError('Interview session not found');
    if (session.userId !== userId) throw new ForbiddenError('Access denied to this session');

    if (session.status !== 'created' && session.status !== 'ready') {
      const existingTurns = await this.turnRepo.findBySessionId(sessionId);
      const latestQuestion = existingTurns.filter((t) => t.speaker === 'interviewer').pop();
      return { session, openingQuestion: latestQuestion || existingTurns[0] };
    }

    session.transition('in_progress');
    session.currentTurnSequence = 1;

    // Generate first question via AI
    const generated = await this.aiOrchestrator.generateNextQuestion(
      {
        targetRole: session.targetRole,
        experienceTier: 'senior',
        interviewMode: session.interviewMode,
        persona: session.persona,
        difficulty: session.difficulty,
        currentTurnSequence: 1,
        maxTurns: session.maxTurns,
        topicCoverage: session.topicCoverage,
        candidateResumeSummary: session.resumeSnapshot ? JSON.stringify(session.resumeSnapshot) : undefined,
        learningObjectives: session.learningObjectives,
        recentTurns: [],
      },
      []
    );

    const questionTurnId = `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const questionTurn = new InterviewTurn({
      id: questionTurnId,
      sessionId: session.id,
      sequence: 1,
      speaker: 'interviewer',
      messageType: generated.questionType === 'coding_challenge' ? 'code_prompt' : 'question',
      text: generated.questionText,
      createdAt: new Date(),
    });

    await this.turnRepo.create(questionTurn);
    await this.sessionRepo.update(session);

    return { session, openingQuestion: questionTurn };
  }

  async submitAnswer(dto: SubmitAnswerDTO): Promise<{
    session: InterviewSession;
    evaluation: AnswerEvaluation;
    nextQuestion: InterviewTurn | null;
    isComplete: boolean;
  }> {
    const session = await this.sessionRepo.findById(dto.sessionId);
    if (!session) throw new NotFoundError('Interview session not found');
    if (session.userId !== dto.userId) throw new ForbiddenError('Access denied to this session');

    if (session.status !== 'in_progress') {
      throw new ValidationError(`Session is not active (current status: ${session.status})`);
    }

    // 1. Responsible AI & Safety Interceptor
    const safetyCheck = this.safetyService.evaluateContentSafety(dto.answerText);
    if (!safetyCheck.isSafe) {
      session.transition('paused_safety');
      await this.sessionRepo.update(session);
      logger.warn(`Distress safety intervention triggered in session: ${session.id}`, {
        operation: 'SafetyIntervention',
        sessionId: session.id,
      });
      throw new SafetyInterventionError(safetyCheck.interventionMessage!, safetyCheck.crisisResources);
    }

    // 2. Record Candidate Answer Turn
    const answerTurnId = `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const answerTurn = new InterviewTurn({
      id: answerTurnId,
      sessionId: session.id,
      sequence: dto.sequence,
      speaker: 'candidate',
      messageType: 'answer',
      text: dto.answerText,
      createdAt: new Date(),
    });
    await this.turnRepo.create(answerTurn);

    // 3. Find the matching question
    const turns = await this.turnRepo.findBySessionId(session.id);
    const questionTurn = turns.find((t) => t.speaker === 'interviewer' && t.sequence === dto.sequence);
    const questionText = questionTurn ? questionTurn.text : 'Previous interview question';

    // 4. Semantic Answer Evaluation
    const evalResult = await this.aiOrchestrator.evaluateAnswer({
      questionText,
      candidateAnswerText: dto.answerText,
      expectedConcepts: ['Core architectural concepts', 'Trade-offs', 'Scalability'],
      targetRole: session.targetRole,
      difficulty: session.difficulty,
    });

    const evalId = `eval_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const evaluation = new AnswerEvaluation({
      id: evalId,
      sessionId: session.id,
      turnId: answerTurnId,
      questionText,
      candidateAnswer: dto.answerText,
      rubricVersion: '1.0',
      scores: {
        technicalAccuracy: evalResult.technicalAccuracyScore,
        conceptualDepth: evalResult.conceptualDepthScore,
        reasoningLogic: evalResult.reasoningLogicScore,
        communicationClarity: evalResult.communicationClarityScore,
        compositeScore: evalResult.compositeScore,
      },
      demonstratedConcepts: evalResult.demonstratedConcepts,
      partiallyUnderstoodConcepts: evalResult.partiallyUnderstoodConcepts,
      missingConcepts: evalResult.missingConcepts,
      misconceptions: evalResult.misconceptions,
      evidenceQuotations: evalResult.evidenceQuotations,
      feedback: evalResult.interviewerObservation,
      evaluatedAt: new Date(),
    });
    await this.evaluationRepo.create(evaluation);

    // 5. Check if session has reached completion
    const nextSequence = session.currentTurnSequence + 1;
    if (nextSequence > session.maxTurns) {
      session.transition('completed');
      await this.sessionRepo.update(session);
      await this.generateFinalReport(session.id, session.userId);

      return {
        session,
        evaluation,
        nextQuestion: null,
        isComplete: true,
      };
    }

    // 6. Generate Adaptive Next Question with Anti-Repetition
    const askedQuestions = turns.filter((t) => t.speaker === 'interviewer').map((t) => t.text);
    const generated = await this.aiOrchestrator.generateNextQuestion(
      {
        targetRole: session.targetRole,
        experienceTier: 'senior',
        interviewMode: session.interviewMode,
        persona: session.persona,
        difficulty: session.difficulty,
        currentTurnSequence: nextSequence,
        maxTurns: session.maxTurns,
        topicCoverage: session.topicCoverage,
        candidateResumeSummary: session.resumeSnapshot ? JSON.stringify(session.resumeSnapshot) : undefined,
        learningObjectives: session.learningObjectives,
        recentTurns: turns.slice(-4).map((t) => ({ speaker: t.speaker, text: t.text })),
      },
      askedQuestions
    );

    session.currentTurnSequence = nextSequence;
    await this.sessionRepo.update(session);

    const nextQId = `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const nextQuestionTurn = new InterviewTurn({
      id: nextQId,
      sessionId: session.id,
      sequence: nextSequence,
      speaker: 'interviewer',
      messageType: generated.questionType === 'coding_challenge' ? 'code_prompt' : 'question',
      text: generated.questionText,
      createdAt: new Date(),
    });
    await this.turnRepo.create(nextQuestionTurn);

    return {
      session,
      evaluation,
      nextQuestion: nextQuestionTurn,
      isComplete: false,
    };
  }

  async generateFinalReport(sessionId: string, userId: string): Promise<PerformanceReport> {
    const existing = await this.reportRepo.findBySessionId(sessionId);
    if (existing) return existing;

    const session = await this.sessionRepo.findById(sessionId);
    if (!session) throw new NotFoundError('Session not found');

    const turns = await this.turnRepo.findBySessionId(sessionId);
    const evaluations = await this.evaluationRepo.findBySessionId(sessionId);

    const synthesized = await this.aiOrchestrator.synthesizeReport({
      targetRole: session.targetRole,
      difficulty: session.difficulty,
      interviewMode: session.interviewMode,
      turns: turns.map((t) => ({ sequence: t.sequence, speaker: t.speaker, text: t.text })),
      evaluations: evaluations.map((e) => ({
        demonstratedConcepts: e.demonstratedConcepts,
        partiallyUnderstoodConcepts: e.partiallyUnderstoodConcepts,
        missingConcepts: e.missingConcepts,
        misconceptions: e.misconceptions,
        technicalAccuracyScore: e.scores.technicalAccuracy,
        conceptualDepthScore: e.scores.conceptualDepth,
        reasoningLogicScore: e.scores.reasoningLogic,
        communicationClarityScore: e.scores.communicationClarity,
        compositeScore: e.scores.compositeScore,
        confidence: 0.9,
        evidenceQuotations: e.evidenceQuotations,
        interviewerObservation: e.feedback,
      })),
    });

    const reportId = `rep_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const report = new PerformanceReport({
      id: reportId,
      sessionId,
      userId,
      reportVersion: '1.0',
      overallScore: synthesized.overallScore,
      grade: synthesized.grade,
      competencyBreakdown: synthesized.competencyBreakdown,
      strengths: synthesized.strengths,
      weaknesses: synthesized.weaknesses,
      learningRoadmap: synthesized.learningRoadmap,
      generatedAt: new Date(),
    });

    const saved = await this.reportRepo.create(report);
    if (session.status !== 'completed' && session.canTransitionTo('completed')) {
      session.transition('completed');
    }
    if (session.canTransitionTo('report_generated')) {
      session.transition('report_generated');
    }
    await this.sessionRepo.update(session);

    if (session.sessionSource === 'platform_a' && this.integrationService) {
      this.integrationService.dispatchAssessmentWebhook(saved, session).catch((err) => {
        logger.warn(`Asynchronous Platform A webhook dispatch failed: ${err.message}`, {
          operation: 'WebhookDispatch',
          sessionId,
        });
      });
    }

    logger.info(`Final performance report created: ${saved.id}`, { operation: 'GenerateReport', sessionId });
    return saved;
  }

  async getSession(userId: string, sessionId: string): Promise<{ session: InterviewSession; turns: InterviewTurn[]; evaluations: AnswerEvaluation[]; report: PerformanceReport | null }> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session) throw new NotFoundError('Session not found');
    if (session.userId !== userId) throw new ForbiddenError('Access denied to this session');

    const turns = await this.turnRepo.findBySessionId(sessionId);
    const evaluations = await this.evaluationRepo.findBySessionId(sessionId);
    const report = await this.reportRepo.findBySessionId(sessionId);

    return { session, turns, evaluations, report };
  }

  async listUserSessions(userId: string): Promise<InterviewSession[]> {
    return this.sessionRepo.findByUserId(userId);
  }
}
