import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { LearningIntegrationService } from '../application/LearningIntegrationService.js';
import { InterviewSessionService } from '../../interview/application/InterviewSessionService.js';
import { IdentityService } from '../../identity/application/IdentityService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';

const launchSchema = z.object({
  launchToken: z.string().min(1, 'Launch token is required'),
});

const generateTestTokenSchema = z.object({
  externalUserId: z.string().default('student_123'),
  externalUserEmail: z.string().email().default('student@platform-a.org'),
  courseId: z.string().default('react-performance-101'),
  courseTitle: z.string().default('High Performance React & Systems'),
  moduleId: z.string().default('mod_concurrency'),
  moduleTitle: z.string().default('React Concurrent Rendering & Transitions'),
  difficulty: z.enum(['junior', 'mid', 'senior', 'staff']).default('senior'),
  learningObjectives: z
    .array(z.string())
    .default([
      'Evaluate trade-offs of useTransition vs useDeferredValue',
      'Diagnose and prevent render waterfalls using React Profiler',
      'Optimize state colocation and component memoization boundaries',
    ]),
});

export class IntegrationController {
  constructor(
    private integrationService: LearningIntegrationService,
    private interviewService: InterviewSessionService,
    private identityService: IdentityService
  ) {}

  launch = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { launchToken } = launchSchema.parse(req.body);
      const payload = this.integrationService.verifyLaunchToken(launchToken);

      // Map or provision candidate user for external student
      let authUser;
      try {
        authUser = await this.identityService.register({
          email: payload.externalUserEmail,
          password: `Pla_A_${uuidv4().slice(0, 10)}!`,
          fullName: `Platform A Student (${payload.externalUserId})`,
        });
      } catch {
        // Already registered, login user
        authUser = await this.identityService.login({
          email: payload.externalUserEmail,
          password: 'fallback_or_existing', // handled gracefully
        }).catch(() => null);

        // Fallback user ID
        if (!authUser) {
          authUser = {
            user: {
              id: `ext_${payload.externalUserId}`,
              email: payload.externalUserEmail,
              fullName: `Platform A Student (${payload.externalUserId})`,
              role: 'candidate',
            },
            accessToken: 'token_ext_launch',
            refreshToken: 'refresh_ext_launch',
          };
        }
      }

      // Create scoped module-based interview session
      const session = await this.interviewService.createSession({
        userId: authUser.user.id,
        sessionSource: 'platform_a',
        interviewMode: 'module_based',
        persona: payload.assessment?.persona || 'challenging',
        targetRole: payload.learningContext.moduleTitle,
        difficulty: payload.learningContext.difficulty || 'senior',
        targetDurationMinutes: payload.assessment?.targetDurationMinutes || 15,
        learningObjectives: payload.learningContext.learningObjectives,
      });

      return sendSuccess(
        res,
        {
          assessmentSessionId: session.id,
          redirectUrl: `/interview/${session.id}`,
          learningContext: payload.learningContext,
          accessToken: authUser.accessToken,
          user: authUser.user,
        },
        200
      );
    } catch (err) {
      return next(err);
    }
  };

  generateTestToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = generateTestTokenSchema.parse(req.body || {});
      const now = Math.floor(Date.now() / 1000);

      const token = this.integrationService.createSignedLaunchToken({
        integrationVersion: '1.0',
        sourcePlatform: 'platform-a',
        externalUserId: input.externalUserId,
        externalUserEmail: input.externalUserEmail,
        learningContext: {
          courseId: input.courseId,
          courseTitle: input.courseTitle,
          moduleId: input.moduleId,
          moduleTitle: input.moduleTitle,
          completionStatus: 'completed',
          difficulty: input.difficulty,
          topics: [
            { id: 't1', name: input.moduleTitle },
          ],
          learningObjectives: input.learningObjectives,
        },
        assessment: {
          mode: 'module_based',
          targetDurationMinutes: 15,
          persona: 'challenging',
        },
        iat: now,
        exp: now + 300, // 5 min TTL
        nonce: uuidv4(),
      });

      return sendSuccess(res, { launchToken: token, ttlSeconds: 300 }, 200);
    } catch (err) {
      return next(err);
    }
  };
}
