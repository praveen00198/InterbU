import { Response, NextFunction } from 'express';
import { IPerformanceReportRepository, PerformanceReport } from '../domain/PerformanceReport.js';
import { sendSuccess } from '../../../shared/utilities/response.js';
import { AuthenticatedRequest } from '../../../app/middleware/authMiddleware.js';
import { NotFoundError, ForbiddenError } from '../../../shared/errors/index.js';

export class ReportController {
  constructor(private reportRepo: IPerformanceReportRepository) {}

  getBySessionId = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const sessionId = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
      const userId = req.user!.userId;
      const report = await this.reportRepo.findBySessionId(sessionId);
      if (!report) throw new NotFoundError('Report not found for this session');
      if (report.userId !== userId) throw new ForbiddenError('Access denied to this report');

      return sendSuccess(res, report.toJSON(), 200);
    } catch (err) {
      return next(err);
    }
  };

  listUserReports = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const reports = await this.reportRepo.findByUserId(userId);
      return sendSuccess(res, reports.map((r: PerformanceReport) => r.toJSON()), 200);
    } catch (err) {
      return next(err);
    }
  };
}
