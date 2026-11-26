import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { ResumeService } from '../application/ResumeService.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';
import { ValidationError } from '../../../shared/errors/index.js';

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

const updateAnalysisSchema = z.object({
  name: z.string().optional(),
  summary: z.string().optional(),
  skills: z
    .object({
      languages: z.array(z.string()).default([]),
      frameworks: z.array(z.string()).default([]),
      tools: z.array(z.string()).default([]),
      concepts: z.array(z.string()).default([]),
    })
    .optional(),
  projects: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        techStack: z.array(z.string()).default([]),
      })
    )
    .optional(),
  experience: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        duration: z.string(),
        responsibilities: z.array(z.string()).default([]),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string(),
        year: z.string(),
      })
    )
    .optional(),
});

export class ResumeController {
  constructor(private resumeService: ResumeService) {}

  upload = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const file = (req as any).file;
      const textResume = typeof req.body?.resumeText === 'string' ? req.body.resumeText : null;

      if (!file && !textResume) {
        throw new ValidationError('Provide a resume file (form-data "resume") or "resumeText" in JSON');
      }

      const userId = req.user!.userId;
      const uploaded = await this.resumeService.uploadAndProcess({
        userId,
        originalFilename: file ? file.originalname : req.body?.filename || 'pasted-resume.txt',
        mimeType: file ? file.mimetype : 'text/plain',
        buffer: file ? file.buffer : Buffer.from(textResume!, 'utf-8'),
      });

      return sendSuccess(res, uploaded.toJSON(), 201);
    } catch (err) {
      return next(err);
    }
  };

  updateAnalysis = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const resumeId = getParam(req.params.id);
      const validated = updateAnalysisSchema.parse(req.body);
      const updated = await this.resumeService.updateAnalysis(userId, resumeId, validated);
      return sendSuccess(res, updated.toJSON(), 200);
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
