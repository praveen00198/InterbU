import * as interviewService from '../services/interviewService.js';

export async function listSessions(_req, res, next) {
  try {
    const sessions = await interviewService.listSessions();
    res.json({ success: true, data: sessions });
  } catch (err) {
    next(err);
  }
}

export async function getSession(req, res, next) {
  try {
    const details = await interviewService.getSessionDetails(req.params.sessionId);
    res.json({ success: true, data: details });
  } catch (err) {
    next(err);
  }
}
