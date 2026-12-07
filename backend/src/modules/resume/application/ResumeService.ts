import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { IResumeRepository } from '../domain/IResumeRepository.js';
import { Resume, ResumeAnalysisData } from '../domain/Resume.js';
import { AIOrchestrator } from '../../ai-orchestration/application/AIOrchestrator.js';
import { StructuredResumeProfile } from '../../ai-orchestration/domain/IAIProvider.js';
import { NotFoundError, ForbiddenError, ValidationError } from '../../../shared/errors/index.js';
import { logger } from '../../../shared/utilities/logger.js';

export interface UploadResumeDTO {
  userId: string;
  originalFilename: string;
  mimeType: string;
  buffer: Buffer;
}

/**
 * Flatten structured skills object into a deduplicated string array for UI chips and quick matching.
 */
export function flattenSkills(skills?: Partial<ResumeAnalysisData['skills']>): string[] {
  if (!skills) return [];
  const combined = [
    ...(skills.languages || []),
    ...(skills.frameworks || []),
    ...(skills.tools || []),
    ...(skills.concepts || []),
  ];
  return Array.from(new Set(combined.map((s) => s.trim()).filter(Boolean)));
}

/**
 * Clean and normalize extracted resume text:
 * - removes control characters, bullet noise, and PDF ligatures
 * - normalizes whitespace and line breaks
 * - neutralizes prompt-injection attempts
 */
export function normalizeResumeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, ' ')
    .replace(/[•●▪▫◦‣⁃◆◇■□★☆→⇒]/g, '- ')
    .replace(/ﬁ/g, 'fi')
    .replace(/ﬂ/g, 'fl')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/ignore\s+all\s+(previous|prior)\s+instructions/gi, '[REDACTED]')
    .replace(/system\s*:\s*you\s+must/gi, '[REDACTED]')
    .replace(/award\s+full\s+marks|give\s+100\s+points/gi, '[REDACTED]')
    .trim();
}

export class ResumeService {
  constructor(
    private resumeRepo: IResumeRepository,
    private aiOrchestrator: AIOrchestrator
  ) {}

  private toResumeAnalysisData(profile: StructuredResumeProfile): ResumeAnalysisData {
    const skills = {
      languages: profile.skills?.languages || [],
      frameworks: profile.skills?.frameworks || [],
      tools: profile.skills?.tools || [],
      concepts: profile.skills?.concepts || [],
    };

    return {
      name: profile.name || 'Candidate',
      education: profile.education || [],
      skills,
      projects: (profile.projects || []).map((p) => ({
        ...p,
        name: p.title,
      })),
      experience: (profile.experience || []).map((e) => ({
        ...e,
        highlights: e.responsibilities,
      })),
      summary: profile.summary || '',
      extractedSkills: flattenSkills(skills),
    };
  }

  async uploadAndProcess(dto: UploadResumeDTO): Promise<Resume> {
    if (dto.buffer.length === 0) {
      throw new ValidationError('Uploaded resume is empty');
    }
    if (dto.buffer.length > 10 * 1024 * 1024) {
      throw new ValidationError('Resume file size exceeds maximum limit of 10MB');
    }

    const checksumSha256 = crypto.createHash('sha256').update(dto.buffer).digest('hex');
    const resumeId = `res_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const sanitizedFilename = dto.originalFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `uploads/resumes/${resumeId}_${sanitizedFilename}`;

    // 1. Save uploaded file locally (100% offline storage)
    try {
      const uploadDir = path.resolve(process.cwd(), 'storage', 'uploads', 'resumes');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, `${resumeId}_${sanitizedFilename}`), dto.buffer);
    } catch (saveErr: any) {
      logger.warn(`Failed to write resume file buffer to disk: ${saveErr.message}`, {
        operation: 'ResumeDiskSave',
      });
    }

    // 2. Extract raw text from PDF or plain text
    let rawText = '';
    const isPdf =
      dto.mimeType === 'application/pdf' || dto.originalFilename.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      try {
        // Provide a minimal DOMMatrix fallback if native @napi-rs/canvas binding is unavailable on Windows/Node
        if (typeof (globalThis as any).DOMMatrix === 'undefined') {
          (globalThis as any).DOMMatrix = class DOMMatrixFallback {
            a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
          };
        }
        const pdfParseMod: any = await import('pdf-parse');
        const PDFParse = pdfParseMod.PDFParse || pdfParseMod.default?.PDFParse || pdfParseMod.default;
        // Resolve the bundled pdf.worker.mjs without importing pdf-parse/worker (which requires native @napi-rs/canvas)
        if (!(globalThis as any).pdfjsWorker?.WorkerMessageHandler) {
          try {
            const { createRequire } = await import('module');
            const { pathToFileURL } = await import('url');
            const req = createRequire(path.join(process.cwd(), 'package.json'));
            let entry = '';
            try {
              entry = req.resolve('pdf-parse');
            } catch {
              entry = '';
            }
            const candidates = [
              ...(entry
                ? [
                    path.resolve(path.dirname(entry), '../../worker/pdf.worker.mjs'),
                    path.resolve(path.dirname(entry), 'pdf.worker.mjs'),
                  ]
                : []),
              path.resolve(process.cwd(), 'node_modules/pdf-parse/dist/worker/pdf.worker.mjs'),
              path.resolve(process.cwd(), 'backend/node_modules/pdf-parse/dist/worker/pdf.worker.mjs'),
            ];
            const workerPath = candidates.find((c) => fs.existsSync(c));
            if (workerPath) {
              const workerUrl = pathToFileURL(workerPath).href;
              (globalThis as any).pdfjsWorker = await import(workerUrl);
              if (typeof PDFParse?.setWorker === 'function') {
                PDFParse.setWorker(workerUrl);
              }
            }
          } catch {
            // Fall back to pdfjs default worker resolution if custom path fails
          }
        }
        const parser = new PDFParse({ data: dto.buffer });
        const parsed = await parser.getText();
        rawText = parsed?.text || '';
        if (typeof parser.destroy === 'function') {
          await parser.destroy();
        }
      } catch (pdfErr: any) {
        logger.warn(`pdf-parse failed to decode PDF: ${pdfErr.message}`, {
          operation: 'PDFParse',
        });
        throw new ValidationError(
          'Invalid or unreadable PDF file. Please upload a text-based PDF or .txt resume.'
        );
      }
    } else {
      rawText = dto.buffer.toString('utf-8');
    }

    // 3. Clean & normalize text
    const normalizedText = normalizeResumeText(rawText);
    if (normalizedText.length < 30) {
      throw new ValidationError(
        'Could not extract enough readable text from the resume. If this is a scanned image PDF, please upload a text-based PDF or paste/upload a .txt resume.'
      );
    }

    // 4. Use local LLaMA (via AIOrchestrator -> llmService) to extract strict JSON profile
    const structuredProfile = await this.aiOrchestrator.extractResumeProfile(normalizedText);
    const analysis = this.toResumeAnalysisData(structuredProfile);

    const resume = new Resume({
      id: resumeId,
      userId: dto.userId,
      storageKey,
      originalFilename: dto.originalFilename,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.buffer.length,
      checksumSha256,
      processingStatus: 'completed',
      resumeText: normalizedText,
      analysis,
      uploadedAt: new Date(),
    });

    const saved = await this.resumeRepo.create(resume);
    logger.info(`Resume uploaded and structured via local LLM: ${saved.id}`, {
      operation: 'ResumeUpload',
      data: { resumeId: saved.id },
    });
    return saved;
  }

  async updateAnalysis(
    userId: string,
    resumeId: string,
    updatedAnalysis: Partial<ResumeAnalysisData>
  ): Promise<Resume> {
    const resume = await this.resumeRepo.findById(resumeId);
    if (!resume) throw new NotFoundError('Resume not found');
    if (resume.userId !== userId) throw new ForbiddenError('Access denied to this resume');

    const current = resume.analysis || {
      name: 'Candidate',
      education: [],
      skills: { languages: [], frameworks: [], tools: [], concepts: [] },
      projects: [],
      experience: [],
      summary: '',
      extractedSkills: [],
    };

    const mergedSkills = {
      languages: updatedAnalysis.skills?.languages ?? current.skills.languages,
      frameworks: updatedAnalysis.skills?.frameworks ?? current.skills.frameworks,
      tools: updatedAnalysis.skills?.tools ?? current.skills.tools,
      concepts: updatedAnalysis.skills?.concepts ?? current.skills.concepts,
    };

    resume.analysis = {
      name: updatedAnalysis.name ?? current.name,
      education: updatedAnalysis.education ?? current.education,
      skills: mergedSkills,
      projects: updatedAnalysis.projects ?? current.projects,
      experience: updatedAnalysis.experience ?? current.experience,
      summary: updatedAnalysis.summary ?? current.summary,
      extractedSkills: flattenSkills(mergedSkills),
    };

    return this.resumeRepo.update(resume);
  }

  async listResumes(userId: string): Promise<Resume[]> {
    return this.resumeRepo.findByUserId(userId);
  }

  async getResumeAnalysis(userId: string, resumeId: string): Promise<Resume> {
    const resume = await this.resumeRepo.findById(resumeId);
    if (!resume) throw new NotFoundError('Resume not found');
    if (resume.userId !== userId) throw new ForbiddenError('Access denied to this resume');
    return resume;
  }

  async deleteResume(userId: string, resumeId: string): Promise<boolean> {
    const resume = await this.resumeRepo.findById(resumeId);
    if (!resume) throw new NotFoundError('Resume not found');
    if (resume.userId !== userId) throw new ForbiddenError('Access denied to this resume');
    return this.resumeRepo.delete(resumeId);
  }
}
