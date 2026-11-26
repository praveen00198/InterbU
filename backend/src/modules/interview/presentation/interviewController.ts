import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { InterviewSessionService } from '../application/InterviewSessionService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';
import { ValidationError } from '../../../shared/errors/index.js';
import { normalizeDifficulty } from '../../ai-orchestration/infrastructure/llmService.js';

const createSessionSchema = z.object({
  interviewMode: z.enum(['technical', 'behavioral', 'mixed', 'module_based']).default('mixed'),
  persona: z.enum(['professional', 'friendly', 'challenging', 'strict']).default('professional'),
  targetRole: z.string().min(2, 'Target role is required').default('Software Engineer'),
  difficulty: z
    .enum(['easy', 'medium', 'hard', 'junior', 'mid', 'senior', 'staff', 'entry'])
    .default('medium')
    .transform((val) => normalizeDifficulty(val)),
  targetDurationMinutes: z.number().min(5).max(60).default(30),
  maxMainQuestions: z.number().int().min(1).max(20).optional(),
  resumeId: z.string().optional(),
  learningObjectives: z.array(z.string()).optional(),
});

const submitAnswerSchema = z.object({
  sessionId: z.string().optional(),
  sequence: z.number().int().min(1).optional(),
  answerText: z.string().min(1, 'Answer text is required'),
});

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

export class InterviewController {
  constructor(private interviewService: InterviewSessionService) {}

  create = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const validated = createSessionSchema.parse(req.body);
      const session = await this.interviewService.createSession({
        ...validated,
        userId,
      });
      return sendSuccess(res, session.toJSON(), 201);
    } catch (err) {
      return next(err);
    }
  };

  list = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const sessions = await this.interviewService.listUserSessions(userId);
      return sendSuccess(res, sessions.map((s) => s.toJSON()), 200);
    } catch (err) {
      return next(err);
    }
  };

  getById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const sessionId = getParam(req.params.id);
      const details = await this.interviewService.getSession(userId, sessionId);
      return sendSuccess(
        res,
        {
          session: details.session.toJSON(),
          turns: details.turns.map((t) => t.toJSON()),
          evaluations: details.evaluations.map((e) => e.toJSON()),
          report: details.report ? details.report.toJSON() : null,
        },
        200
      );
    } catch (err) {
      return next(err);
    }
  };

  /**
   * Starts an existing session (POST /interviews/:id/start) OR creates and immediately starts one
   * (POST /api/interview/start with { targetRole, interviewMode, difficulty, resumeId }).
   */
  start = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      let sessionId = req.params.id ? getParam(req.params.id) : req.body?.sessionId;

      if (!sessionId) {
        const validated = createSessionSchema.parse(req.body || {});
        const created = await this.interviewService.createSession({ ...validated, userId });
        sessionId = created.id;
      }

      const result = await this.interviewService.startSession(userId, sessionId);
      return sendSuccess(
        res,
        {
          session: result.session.toJSON(),
          openingQuestion: result.openingQuestion.toJSON(),
        },
        200
      );
    } catch (err) {
      return next(err);
    }
  };

  submitAnswer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const validated = submitAnswerSchema.parse(req.body);
      const sessionId = req.params.id ? getParam(req.params.id) : validated.sessionId;
      if (!sessionId) {
        throw new ValidationError('sessionId is required');
      }

      // If sequence wasn't provided by a flat REST caller, use current session sequence
      let sequence = validated.sequence;
      if (!sequence) {
        const details = await this.interviewService.getSession(userId, sessionId);
        sequence = details.session.currentTurnSequence || 1;
      }

      const result = await this.interviewService.submitAnswer({
        userId,
        sessionId,
        sequence,
        answerText: validated.answerText,
      });

      return sendSuccess(
        res,
        {
          session: result.session.toJSON(),
          evaluation: result.evaluation.toJSON(),
          nextQuestion: result.nextQuestion ? result.nextQuestion.toJSON() : null,
          isComplete: result.isComplete,
          adaptiveDecision: result.adaptiveDecision,
        },
        200
      );
    } catch (err) {
      return next(err);
    }
  };

  complete = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const sessionId = req.params.id ? getParam(req.params.id) : req.body?.sessionId;
      const report = await this.interviewService.generateFinalReport(sessionId, userId);
      return sendSuccess(res, report.toJSON(), 200);
    } catch (err) {
      return next(err);
    }
  };
}
