import * as resumeService from '../services/resumeService.js';

export async function uploadResume(req, res, next) {
  try {
    const candidate = await resumeService.processAndSaveResume({
      file: req.file,
      rawTextInput: req.body?.text,
      filename: req.body?.filename,
    });
    res.status(201).json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
}

export async function listCandidates(_req, res, next) {
  try {
    const candidates = await resumeService.listCandidates();
    res.json({ success: true, data: candidates });
  } catch (err) {
    next(err);
  }
}

export async function getCandidate(req, res, next) {
  try {
    const candidate = await resumeService.getCandidateById(req.params.candidateId);
    res.json({ success: true, data: candidate });
  } catch (err) {
    next(err);
  }
}

export async function updateCandidateProfile(req, res, next) {
  try {
    const updated = await resumeService.updateCandidateProfile(req.params.candidateId, req.body);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteCandidate(req, res, next) {
  try {
    const result = await resumeService.deleteCandidate(req.params.candidateId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
