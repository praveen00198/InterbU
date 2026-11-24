import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { CodingAssessmentService } from '../application/CodingAssessmentService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';

const executeCodeSchema = z.object({
  sessionId: z.string().optional(),
  turnId: z.string().optional(),
  language: z.enum(['typescript', 'javascript', 'python']),
  sourceCode: z.string().min(1, 'Source code is required'),
  testCases: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        input: z.string(),
        expectedOutput: z.string(),
      })
    )
    .optional(),
});

export class CodingController {
  constructor(private codingService: CodingAssessmentService) {}

  execute = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const validated = executeCodeSchema.parse(req.body);
      const result = await this.codingService.executeAndRecord({
        ...validated,
        userId,
      });
      return sendSuccess(res, result, 200);
    } catch (err) {
      return next(err);
    }
  };
}
