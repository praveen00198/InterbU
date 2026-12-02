import * as interviewService from '../services/interviewService.js';
import * as reportService from '../services/reportService.js';

export async function startInterview(req, res, next) {
  try {
    const { candidateId, interviewType, difficulty, maxQuestions } = req.body;
    const result = await interviewService.startInterview({
      candidateId,
      interviewType,
      difficulty,
      maxQuestions,
    });
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    const { sessionId, answer } = req.body;
    const result = await interviewService.submitAnswer({ sessionId, answer });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function endInterview(req, res, next) {
  try {
    const { sessionId } = req.body;
    const result = await interviewService.endInterview(sessionId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getReport(req, res, next) {
  try {
    const report = await reportService.getReportBySessionId(req.params.sessionId);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
}
