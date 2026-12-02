import { z } from 'zod';

/**
 * Extracts and parses a JSON object from raw LLM output.
 * Handles markdown code fences and leading/trailing explanation text.
 */
export function extractJsonFromText(raw) {
  if (!raw || typeof raw !== 'string') {
    throw new Error('Empty response from LLM');
  }

  let cleaned = raw.trim();

  // Strip ```json ... ``` fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  // Fast path: direct parse
  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: slice between the first '{' and last '}'
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sliced);
    }
    throw new Error('No valid JSON object found in model output');
  }
}

/**
 * Zod schema for the structured candidate profile extracted from a resume.
 */
export const ResumeProfileSchema = z.object({
  name: z.string().trim().min(1).catch('Candidate'),
  education: z
    .array(
      z.union([
        z.string(),
        z
          .object({
            degree: z.string().optional(),
            institution: z.string().optional(),
            year: z.string().optional(),
          })
          .transform((e) => [e.degree, e.institution, e.year].filter(Boolean).join(' - ')),
      ])
    )
    .default([]),
  skills: z
    .object({
      languages: z.array(z.string()).default([]),
      frameworks: z.array(z.string()).default([]),
      tools: z.array(z.string()).default([]),
      concepts: z.array(z.string()).default([]),
    })
    .default({ languages: [], frameworks: [], tools: [], concepts: [] }),
  projects: z
    .array(
      z.object({
        title: z.string().default('Untitled Project'),
        description: z.string().default(''),
        techStack: z.array(z.string()).default([]),
      })
    )
    .default([]),
  experience: z
    .array(
      z.object({
        role: z.string().default('Software Developer'),
        company: z.string().default('Organization'),
        duration: z.string().default(''),
        responsibilities: z.array(z.string()).default([]),
      })
    )
    .default([]),
});

/**
 * Zod schema for a dynamically generated interview question.
 */
export const GeneratedQuestionSchema = z.object({
  questionText: z.string().trim().min(10),
  topic: z.string().trim().min(2).default('Core Engineering'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  rationale: z.string().default(''),
});

const clampScore = (max) =>
  z.coerce
    .number()
    .catch(0)
    .transform((n) => Math.max(0, Math.min(max, Math.round(n * 10) / 10)));

/**
 * Zod schema for strict answer evaluation output from LLaMA.
 */
export const AnswerEvaluationSchema = z.object({
  completenessScore: clampScore(10),
  technicalDepthScore: clampScore(10),
  clarityScore: clampScore(10),
  gaps: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  verdict: z.enum(['weak', 'average', 'good']).catch('average'),
  feedback: z.string().default(''),
});

/**
 * Zod schema for the final interview performance report.
 */
export const FinalReportSchema = z.object({
  overallScore: clampScore(100),
  categoryScores: z.object({
    technical: clampScore(100),
    communication: clampScore(100),
    problemSolving: clampScore(100),
    behavioral: clampScore(100),
  }),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  topicWiseFeedback: z
    .array(
      z.object({
        topic: z.string(),
        score: clampScore(100),
        feedback: z.string(),
      })
    )
    .default([]),
  recommendations: z.array(z.string()).default([]),
  suggestedTopicsToStudy: z.array(z.string()).default([]),
});
