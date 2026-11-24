import { Response, NextFunction } from 'express';
import { ResumeService } from '../application/ResumeService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';
import { ValidationError } from '../../../shared/errors/index.js';

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

export class ResumeController {
  constructor(private resumeService: ResumeService) {}

  upload = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const file = (req as any).file;
      if (!file) {
        throw new ValidationError('No resume file provided in form-data');
      }

      const userId = req.user!.userId;
      const uploaded = await this.resumeService.uploadAndProcess({
        userId,
        originalFilename: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });

      return sendSuccess(res, uploaded.toJSON(), 201);
    } catch (err) {
      return next(err);
    }
  };

  list = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const resumes = await this.resumeService.listResumes(userId);
      return sendSuccess(res, resumes.map((r) => r.toJSON()), 200);
    } catch (err) {
      return next(err);
    }
  };

  getAnalysis = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const resumeId = getParam(req.params.id);
      const resume = await this.resumeService.getResumeAnalysis(userId, resumeId);
      return sendSuccess(res, resume.toJSON(), 200);
    } catch (err) {
      return next(err);
    }
  };

  delete = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const resumeId = getParam(req.params.id);
      await this.resumeService.deleteResume(userId, resumeId);
      return sendSuccess(res, { deleted: true }, 200);
    } catch (err) {
      return next(err);
    }
  };
}
