import { v4 as uuidv4 } from 'uuid';
import { config } from '../../../config/index.js';
import { IInterviewSessionRepository } from '../domain/IInterviewSessionRepository.js';
import { InterviewSession, TopicCoverageItem } from '../domain/InterviewSession.js';
import { IInterviewTurnRepository } from '../../conversation/domain/IInterviewTurnRepository.js';
import { InterviewTurn } from '../../conversation/domain/InterviewTurn.js';
import { IAnswerEvaluationRepository } from '../../semantic-evaluation/domain/IAnswerEvaluationRepository.js';
import { AnswerEvaluation } from '../../semantic-evaluation/domain/AnswerEvaluation.js';
import { AIOrchestrator } from '../../ai-orchestration/application/AIOrchestrator.js';
import { InterviewDifficulty, StructuredResumeProfile } from '../../ai-orchestration/domain/IAIProvider.js';
import { normalizeDifficulty } from '../../ai-orchestration/infrastructure/llmService.js';
import { SafetyService } from '../../safety/application/SafetyService.js';
import { IPerformanceReportRepository, PerformanceReport } from '../../reporting/domain/PerformanceReport.js';
import { LearningIntegrationService } from '../../learning-integration/application/LearningIntegrationService.js';
import { IResumeRepository } from '../../resume/domain/IResumeRepository.js';
import { NotFoundError, ForbiddenError, ValidationError, SafetyInterventionError } from '../../../shared/errors/index.js';
import { logger } from '../../../shared/utilities/logger.js';

export interface CreateInterviewDTO {
  userId: string;
  sessionSource?: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: InterviewDifficulty | 'junior' | 'mid' | 'senior' | 'staff';
  targetDurationMinutes: number;
  maxMainQuestions?: number;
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

export type AdaptiveDecision =
  | 'follow_up_weak'
  | 'follow_up_average'
  | 'advance_new_topic'
  | 'difficulty_increased'
  | 'interview_completed';

/**
 * Safely converts an untyped resumeSnapshot into a StructuredResumeProfile if it matches.
 */
function toStructuredProfile(snapshot?: Record<string, unknown>): StructuredResumeProfile | null {
  if (!snapshot) return null;
  const s = snapshot as any;
  if (s.skills && typeof s.skills === 'object' && !Array.isArray(s.skills)) {
    return {
      name: s.name || 'Candidate',
      education: Array.isArray(s.education) ? s.education : [],
      skills: {
        languages: s.skills.languages || [],
        frameworks: s.skills.frameworks || [],
        tools: s.skills.tools || [],
        concepts: s.skills.concepts || [],
      },
      projects: Array.isArray(s.projects) ? s.projects : [],
      experience: Array.isArray(s.experience) ? s.experience : [],
      summary: s.summary || '',
    };
  }
  return null;
}

function stepUpDifficulty(current: InterviewDifficulty): InterviewDifficulty {
  if (current === 'easy') return 'medium';
  if (current === 'medium') return 'hard';
  return 'hard';
}

export class InterviewSessionService {
  constructor(
    private sessionRepo: IInterviewSessionRepository,
    private turnRepo: IInterviewTurnRepository,
    private evaluationRepo: IAnswerEvaluationRepository,
    private reportRepo: IPerformanceReportRepository,
    private aiOrchestrator: AIOrchestrator,
    private safetyService: SafetyService,
    private integrationService?: LearningIntegrationService,
    private resumeRepo?: IResumeRepository
  ) {}

  async createSession(dto: CreateInterviewDTO): Promise<InterviewSession> {
    const sessionId = `sess_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const normalizedDiff = normalizeDifficulty(dto.difficulty);
    const maxMainQuestions = dto.maxMainQuestions ?? (dto.interviewMode === 'module_based' ? 4 : config.DEFAULT_MAIN_QUESTIONS);

    // Load candidate resume analysis snapshot if resumeId is supplied
    let resumeSnapshot = dto.resumeSnapshot;
    if (!resumeSnapshot && dto.resumeId && this.resumeRepo) {
      const resume = await this.resumeRepo.findById(dto.resumeId);
      if (resume) {
        if (resume.userId !== dto.userId) {
          throw new ForbiddenError('Access denied to selected resume');
        }
        if (resume.analysis) {
          resumeSnapshot = resume.analysis as unknown as Record<string, unknown>;
        }
      }
    }

    const topics: TopicCoverageItem[] = [];

    const session = new InterviewSession({
      id: sessionId,
      userId: dto.userId,
      sessionSource: dto.sessionSource || 'direct',
      interviewMode: dto.interviewMode,
      persona: dto.persona,
      targetRole: dto.targetRole,
      difficulty: normalizedDiff,
      targetDurationMinutes: dto.targetDurationMinutes,
      status: 'created',
      currentTurnSequence: 0,
      maxTurns: maxMainQuestions * 3, // allows up to 2 follow-ups per main question
      mainQuestionCount: 0,
      maxMainQuestions,
      currentTopic: '',
      followUpCountForCurrentTopic: 0,
      askedTopics: [],
      resumeId: dto.resumeId,
      resumeSnapshot,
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
    session.mainQuestionCount = 1;

    const candidateProfile = toStructuredProfile(session.resumeSnapshot);

    // Generate personalized first question via local LLaMA
    const generated = await this.aiOrchestrator.generateNextQuestion(
      {
        targetRole: session.targetRole,
        experienceTier: session.difficulty === 'easy' ? 'entry' : session.difficulty === 'hard' ? 'senior' : 'mid',
        interviewMode: session.interviewMode,
        persona: session.persona,
        difficulty: session.difficulty,
        currentMainQuestionNumber: 1,
        maxMainQuestions: session.maxMainQuestions,
        currentTurnSequence: 1,
        maxTurns: session.maxTurns,
        topicCoverage: session.topicCoverage,
        askedTopics: [],
        previouslyAskedQuestions: [],
        candidateProfile,
        candidateResumeSummary: session.resumeSnapshot ? JSON.stringify(session.resumeSnapshot) : undefined,
        learningObjectives: session.learningObjectives,
        recentTurns: [],
      },
      []
    );

    session.currentTopic = generated.topic;
    session.followUpCountForCurrentTopic = 0;
    session.askedTopics = [generated.topic];
    session.topicCoverage = [
      { topic: generated.topic, targetQuestions: 1, askedQuestions: 1, status: 'in_progress' },
    ];

    const questionTurnId = `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const questionTurn = new InterviewTurn({
      id: questionTurnId,
      sessionId: session.id,
      sequence: 1,
      speaker: 'interviewer',
      messageType: generated.questionType === 'coding_challenge' ? 'code_prompt' : 'question',
      text: generated.questionText,
      topic: generated.topic,
      isFollowUp: false,
      expectedConcepts: generated.expectedConcepts,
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
    adaptiveDecision: AdaptiveDecision;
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

    // 2. Locate matching interviewer question turn
    const priorTurns = await this.turnRepo.findBySessionId(session.id);
    const questionTurn =
      priorTurns.find((t) => t.speaker === 'interviewer' && t.sequence === dto.sequence) ||
      priorTurns.filter((t) => t.speaker === 'interviewer').pop();

    const questionText = questionTurn ? questionTurn.text : 'Previous interview question';
    const currentTopic = questionTurn?.topic || session.currentTopic || 'Software Engineering';
    const expectedConcepts =
      questionTurn?.expectedConcepts && questionTurn.expectedConcepts.length > 0
        ? questionTurn.expectedConcepts
        : ['Core concepts', 'Concrete implementation details', 'Trade-offs'];

    // 3. Record Candidate Answer Turn
    const answerTurnId = `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const answerTurn = new InterviewTurn({
      id: answerTurnId,
      sessionId: session.id,
      sequence: dto.sequence,
      speaker: 'candidate',
      messageType: 'answer',
      text: dto.answerText,
      topic: currentTopic,
      isFollowUp: questionTurn?.isFollowUp ?? false,
      createdAt: new Date(),
    });
    await this.turnRepo.create(answerTurn);

    // 4. Evaluate Answer with Local LLaMA (0-10 scores + gaps + strengths + verdict)
    const evalResult = await this.aiOrchestrator.evaluateAnswer({
      questionText,
      topic: currentTopic,
      candidateAnswerText: dto.answerText,
      expectedConcepts,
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
      topic: currentTopic,
      isFollowUp: questionTurn?.isFollowUp ?? false,
      rubricVersion: '2.0',
      completenessScore: evalResult.completenessScore,
      technicalDepthScore: evalResult.technicalDepthScore,
      clarityScore: evalResult.clarityScore,
      gaps: evalResult.gaps,
      strengths: evalResult.strengths,
      verdict: evalResult.verdict,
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

    // 5. Adaptive Interviewing Decision Engine
    const candidateProfile = toStructuredProfile(session.resumeSnapshot);
    const shouldFollowUpWeak =
      evalResult.verdict === 'weak' && session.followUpCountForCurrentTopic < 2;
    const shouldFollowUpAverage =
      evalResult.verdict === 'average' && session.followUpCountForCurrentTopic < 1;

    const nextSequence = session.currentTurnSequence + 1;

    // Case A / B: Stay on SAME topic and probe detected gap (max 2 follow-ups per topic)
    if (shouldFollowUpWeak || shouldFollowUpAverage) {
      const adaptiveDecision: AdaptiveDecision = shouldFollowUpWeak ? 'follow_up_weak' : 'follow_up_average';
      const nextFollowUpNum = session.followUpCountForCurrentTopic + 1;

      const followUp = await this.aiOrchestrator.generateFollowUp({
        targetRole: session.targetRole,
        interviewMode: session.interviewMode,
        persona: session.persona,
        difficulty: session.difficulty,
        topic: currentTopic,
        previousQuestion: questionText,
        candidateAnswer: dto.answerText,
        gaps: evalResult.gaps.length > 0 ? evalResult.gaps : evalResult.missingConcepts,
        verdict: evalResult.verdict,
        followUpNumber: nextFollowUpNum,
        candidateProfile,
      });

      session.currentTurnSequence = nextSequence;
      session.followUpCountForCurrentTopic = nextFollowUpNum;
      await this.sessionRepo.update(session);

      const followUpTurn = new InterviewTurn({
        id: `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`,
        sessionId: session.id,
        sequence: nextSequence,
        speaker: 'interviewer',
        messageType: 'clarification',
        text: followUp.questionText,
        topic: currentTopic,
        isFollowUp: true,
        expectedConcepts: followUp.expectedConcepts,
        createdAt: new Date(),
      });
      await this.turnRepo.create(followUpTurn);

      return {
        session,
        evaluation,
        nextQuestion: followUpTurn,
        isComplete: false,
        adaptiveDecision,
      };
    }

    // Mark current topic as completed in coverage tracker
    const covItem = session.topicCoverage.find((c) => c.topic === currentTopic);
    if (covItem) {
      covItem.status = 'completed';
    }

    // Case C: Check if N main questions have been completed
    if (session.mainQuestionCount >= session.maxMainQuestions) {
      session.transition('completed');
      await this.sessionRepo.update(session);
      await this.generateFinalReport(session.id, session.userId);

      return {
        session,
        evaluation,
        nextQuestion: null,
        isComplete: true,
        adaptiveDecision: 'interview_completed',
      };
    }

    // Move to a NEW topic; if candidate gave a strong ("good") answer, optionally step up difficulty
    let adaptiveDecision: AdaptiveDecision = 'advance_new_topic';
    const avgTenScore = (evalResult.completenessScore + evalResult.technicalDepthScore + evalResult.clarityScore) / 3;
    if (evalResult.verdict === 'good' && avgTenScore >= 7.5 && session.difficulty !== 'hard') {
      session.difficulty = stepUpDifficulty(session.difficulty);
      adaptiveDecision = 'difficulty_increased';
    }

    const allTurns = [...priorTurns, answerTurn];
    const askedQuestions = allTurns.filter((t) => t.speaker === 'interviewer').map((t) => t.text);
    const nextMainNum = session.mainQuestionCount + 1;

    const generated = await this.aiOrchestrator.generateNextQuestion(
      {
        targetRole: session.targetRole,
        experienceTier: session.difficulty === 'easy' ? 'entry' : session.difficulty === 'hard' ? 'senior' : 'mid',
        interviewMode: session.interviewMode,
        persona: session.persona,
        difficulty: session.difficulty,
        currentMainQuestionNumber: nextMainNum,
        maxMainQuestions: session.maxMainQuestions,
        currentTurnSequence: nextSequence,
        maxTurns: session.maxTurns,
        topicCoverage: session.topicCoverage,
        askedTopics: session.askedTopics,
        previouslyAskedQuestions: askedQuestions,
        candidateProfile,
        candidateResumeSummary: session.resumeSnapshot ? JSON.stringify(session.resumeSnapshot) : undefined,
        learningObjectives: session.learningObjectives,
        recentTurns: allTurns.slice(-6).map((t) => ({
          speaker: t.speaker,
          text: t.text,
          topic: t.topic,
          isFollowUp: t.isFollowUp,
        })),
      },
      askedQuestions
    );

    session.currentTurnSequence = nextSequence;
    session.mainQuestionCount = nextMainNum;
    session.currentTopic = generated.topic;
    session.followUpCountForCurrentTopic = 0;
    if (!session.askedTopics.includes(generated.topic)) {
      session.askedTopics.push(generated.topic);
    }
    session.topicCoverage.push({
      topic: generated.topic,
      targetQuestions: 1,
      askedQuestions: 1,
      status: 'in_progress',
    });
    await this.sessionRepo.update(session);

    const nextQuestionTurn = new InterviewTurn({
      id: `turn_${uuidv4().replace(/-/g, '').slice(0, 16)}`,
      sessionId: session.id,
      sequence: nextSequence,
      speaker: 'interviewer',
      messageType: generated.questionType === 'coding_challenge' ? 'code_prompt' : 'question',
      text: generated.questionText,
      topic: generated.topic,
      isFollowUp: false,
      expectedConcepts: generated.expectedConcepts,
      createdAt: new Date(),
    });
    await this.turnRepo.create(nextQuestionTurn);

    return {
      session,
      evaluation,
      nextQuestion: nextQuestionTurn,
      isComplete: false,
      adaptiveDecision,
    };
  }

  async generateFinalReport(sessionId: string, userId: string): Promise<PerformanceReport> {
    const existing = await this.reportRepo.findBySessionId(sessionId);
    if (existing) return existing;

    const session = await this.sessionRepo.findById(sessionId);
    if (!session) throw new NotFoundError('Session not found');
    if (session.userId !== userId) throw new ForbiddenError('Access denied to this session');

    const turns = await this.turnRepo.findBySessionId(sessionId);
    const evaluations = await this.evaluationRepo.findBySessionId(sessionId);

    const candidateProfile = toStructuredProfile(session.resumeSnapshot);

    let synthesized;
    if (evaluations.length === 0) {
      // Handle early exit before any answers were submitted
      synthesized = {
        overallScore: 0,
        grade: 'Incomplete',
        categoryScores: { technical: 0, communication: 0, problemSolving: 0, behavioral: 0 },
        competencyBreakdown: { technicalAccuracy: 0, conceptualDepth: 0, problemSolving: 0, communication: 0 },
        strengths: ['Session initialized'],
        weaknesses: ['No candidate answers were submitted before ending the interview.'],
        topicWiseFeedback: [],
        recommendations: ['Complete at least 3-5 interview questions to receive an AI-graded performance analysis.'],
        suggestedTopicsToStudy: [],
        learningRoadmap: [],
      };
    } else {
      synthesized = await this.aiOrchestrator.synthesizeReport({
        targetRole: session.targetRole,
        difficulty: session.difficulty,
        interviewMode: session.interviewMode,
        candidateName: candidateProfile?.name,
        turns: turns.map((t) => ({
          sequence: t.sequence,
          speaker: t.speaker,
          text: t.text,
          topic: t.topic,
          isFollowUp: t.isFollowUp,
        })),
        evaluations: evaluations.map((e) => ({
          completenessScore: e.completenessScore,
          technicalDepthScore: e.technicalDepthScore,
          clarityScore: e.clarityScore,
          gaps: e.gaps,
          strengths: e.strengths,
          verdict: e.verdict,
          questionText: e.questionText,
          topic: e.topic,
          isFollowUp: e.isFollowUp,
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
    }

    const reportId = `rep_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const report = new PerformanceReport({
      id: reportId,
      sessionId,
      userId,
      reportVersion: '2.0',
      overallScore: synthesized.overallScore,
      grade: synthesized.grade,
      categoryScores: synthesized.categoryScores,
      competencyBreakdown: synthesized.competencyBreakdown,
      strengths: synthesized.strengths,
      weaknesses: synthesized.weaknesses,
      topicWiseFeedback: synthesized.topicWiseFeedback,
      recommendations: synthesized.recommendations,
      suggestedTopicsToStudy: synthesized.suggestedTopicsToStudy,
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

  async getSession(
    userId: string,
    sessionId: string
  ): Promise<{ session: InterviewSession; turns: InterviewTurn[]; evaluations: AnswerEvaluation[]; report: PerformanceReport | null }> {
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
