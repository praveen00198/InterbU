import { v4 as uuidv4 } from 'uuid';
import { PDFParse } from 'pdf-parse';
import { CandidateModel } from '../models/Candidate.js';
import { extractResumeProfile } from './llmService.js';
import { normalizeResumeText } from '../utils/textNormalizer.js';
import { ResumeProfileSchema } from '../utils/jsonValidator.js';
import { ValidationError, NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Extracts raw text from an uploaded PDF or plain text file buffer.
 */
async function extractRawTextFromFile(file) {
  const isPdf =
    file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');

  if (!isPdf) {
    return file.buffer.toString('utf-8');
  }

  let parser;
  try {
    parser = new PDFParse({ data: file.buffer });
    const parsed = await parser.getText();
    return parsed?.text || '';
  } catch (err) {
    throw new ValidationError(`Could not parse PDF file (${err.message}). Ensure it is a valid text-based PDF.`);
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      await parser.destroy().catch(() => {});
    }
  }
}

export async function processAndSaveResume({ file, rawTextInput, filename }) {
  let rawText = '';
  let originalFilename = filename || 'pasted-resume.txt';

  if (file) {
    if (file.size > 10 * 1024 * 1024) {
      throw new ValidationError('Resume file size exceeds 10MB limit.');
    }
    originalFilename = file.originalname;
    rawText = await extractRawTextFromFile(file);
  } else if (typeof rawTextInput === 'string') {
    rawText = rawTextInput;
  } else {
    throw new ValidationError('Please upload a PDF/TXT file or provide resume text.');
  }

  const normalizedText = normalizeResumeText(rawText);
  if (normalizedText.length < 20) {
    throw new ValidationError(
      'Extracted resume text is too short or empty. If this is a scanned image PDF, please paste the resume text instead.'
    );
  }

  // Ask local LLaMA (Ollama) to build the strict JSON profile (includes 1-retry JSON repair)
  const profile = await extractResumeProfile(normalizedText);

  const candidateId = `cand_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
  const candidate = await CandidateModel.create({
    candidateId,
    name: profile.name || 'Candidate',
    originalFilename,
    profile,
    resumeText: normalizedText,
    createdAt: new Date(),
  });

  logger.info(`Candidate profile created: ${candidateId}`);
  return candidate;
}

export async function listCandidates() {
  return CandidateModel.findAll();
}

export async function getCandidateById(candidateId) {
  const candidate = await CandidateModel.findById(candidateId);
  if (!candidate) {
    throw new NotFoundError('Candidate profile not found.');
  }
  return candidate;
}

export async function updateCandidateProfile(candidateId, incomingProfile) {
  const existing = await CandidateModel.findById(candidateId);
  if (!existing) {
    throw new NotFoundError('Candidate profile not found.');
  }

  const validated = ResumeProfileSchema.parse(incomingProfile);
  return CandidateModel.updateProfile(candidateId, validated);
}

export async function deleteCandidate(candidateId) {
  const deleted = await CandidateModel.deleteById(candidateId);
  if (!deleted) {
    throw new NotFoundError('Candidate profile not found.');
  }
  return { deleted: true };
}
