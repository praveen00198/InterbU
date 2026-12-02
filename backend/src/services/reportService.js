import { v4 as uuidv4 } from 'uuid';
import { ReportModel } from '../models/Report.js';
import { SessionModel } from '../models/Session.js';
import { CandidateModel } from '../models/Candidate.js';
import { ResponseModel } from '../models/Response.js';
import { generatePerformanceReport } from './llmService.js';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Aggregates all answered turns for a session and generates the final evaluation report via LLaMA.
 */
export async function generateAndSaveReport(sessionId) {
  const existing = await ReportModel.findBySessionId(sessionId);
  if (existing) return existing;

  const session = await SessionModel.findById(sessionId);
  if (!session) {
    throw new NotFoundError('Interview session not found.');
  }

  const candidate = await CandidateModel.findById(session.candidateId);
  const allResponses = await ResponseModel.findBySessionId(sessionId);
  const answeredResponses = allResponses.filter((r) => r.answer && r.answer.trim().length > 0);

  let reportData;
  if (answeredResponses.length === 0) {
    reportData = {
      overallScore: 0,
      categoryScores: { technical: 0, communication: 0, problemSolving: 0, behavioral: 0 },
      strengths: [],
      weaknesses: ['Session ended before any questions were answered.'],
      topicWiseFeedback: [],
      recommendations: ['Complete at least 3-5 interview questions to receive detailed AI feedback.'],
      suggestedTopicsToStudy: [],
    };
  } else {
    reportData = await generatePerformanceReport({
      candidateName: candidate?.name || session.candidateName || 'Candidate',
      interviewType: session.interviewType,
      difficulty: session.difficulty,
      responses: answeredResponses,
    });
  }

  const saved = await ReportModel.create({
    sessionId,
    candidateId: session.candidateId,
    ...reportData,
    createdAt: new Date(),
  });

  logger.info(`Performance report generated for session ${sessionId} (overallScore=${saved.overallScore})`);
  return saved;
}

export async function getReportBySessionId(sessionId) {
  const report = await ReportModel.findBySessionId(sessionId);
  if (!report) {
    throw new NotFoundError('Report not found for this session.');
  }
  return report;
}
