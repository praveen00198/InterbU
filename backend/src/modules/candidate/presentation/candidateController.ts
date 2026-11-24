import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { CandidateService } from '../application/CandidateService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';

const updateProfileSchema = z.object({
  headline: z.string().optional(),
  experienceYears: z.number().min(0).max(50).optional(),
  experienceTier: z.enum(['entry', 'mid', 'senior', 'lead']).optional(),
  targetRoles: z.array(z.string()).optional(),
  primarySkills: z.array(z.string()).optional(),
  summary: z.string().optional(),
});

export class CandidateController {
  constructor(private candidateService: CandidateService) {}

  getProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const profile = await this.candidateService.getProfile(userId);
      return sendSuccess(res, profile.toJSON(), 200);
    } catch (err) {
      return next(err);
    }
  };

  updateProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const validated = updateProfileSchema.parse(req.body);
      const updated = await this.candidateService.updateProfile(userId, validated);
      return sendSuccess(res, updated.toJSON(), 200);
    } catch (err) {
      return next(err);
    }
  };
}
