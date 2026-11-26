import { z, ZodTypeAny } from 'zod';
import { config } from '../../../config/index.js';
import { AppError } from '../../../shared/errors/index.js';
import { logger } from '../../../shared/utilities/logger.js';
import {
  AnswerEvaluationContext,
  AnswerEvaluationResult,
  FollowUpPromptContext,
  GeneratedQuestionResult,
  InterviewDifficulty,
  InterviewPromptContext,
  PerformanceReportResult,
  ReportSynthesisContext,
  StructuredResumeProfile,
} from '../domain/IAIProvider.js';

/**
 * Reusable Local LLM Service for InterviewGenAI.
 * Communicates 100% locally with Ollama (http://localhost:11434) using quantized LLaMA models.
 * No external cloud API calls are made anywhere in this module.
 */

// ---------------------------------------------------------------------------
// 1. Zod Schemas for Strict JSON Validation & Repair
// ---------------------------------------------------------------------------

export const ResumeProfileSchema = z.object({
  name: z.string().default('Candidate'),
  education: z
    .array(
      z.object({
        institution: z.string().default(''),
        degree: z.string().default(''),
        year: z.string().default(''),
      })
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
        role: z.string().default(''),
        company: z.string().default(''),
        duration: z.string().default(''),
        responsibilities: z.array(z.string()).default([]),
      })
    )
    .default([]),
  summary: z.string().optional().default(''),
});

export const QuestionOutputSchema = z.object({
  questionText: z.string().min(8),
  topic: z.string().min(2).default('Software Engineering'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  questionType: z
    .enum(['conceptual', 'deep_dive_probe', 'coding_challenge', 'behavioral_scenario'])
    .default('conceptual'),
  expectedConcepts: z.array(z.string()).default([]),
  rationale: z.string().default('Tailored to candidate background and interview flow.'),
});

export const EvaluationOutputSchema = z.object({
  completenessScore: z.number().min(0).max(10),
  technicalDepthScore: z.number().min(0).max(10),
  clarityScore: z.number().min(0).max(10),
  gaps: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  verdict: z.enum(['weak', 'average', 'good']),
  demonstratedConcepts: z.array(z.string()).default([]),
  missingConcepts: z.array(z.string()).default([]),
  observation: z.string().default(''),
});

export const ReportOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  grade: z.string().default('Developing'),
  categoryScores: z.object({
    technical: z.number().min(0).max(100),
    communication: z.number().min(0).max(100),
    problemSolving: z.number().min(0).max(100),
    behavioral: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  topicWiseFeedback: z
    .array(
      z.object({
        topic: z.string(),
        score: z.number().min(0).max(100),
        feedback: z.string(),
      })
    )
    .default([]),
  recommendations: z.array(z.string()).default([]),
  suggestedTopicsToStudy: z.array(z.string()).default([]),
});

// ---------------------------------------------------------------------------
// 2. JSON Cleaning & Safe Extraction Helpers
// ---------------------------------------------------------------------------

/**
 * Strips markdown fences, extra prose, and trailing commas common in quantized LLaMA output.
 */
export function extractAndRepairJson(raw: string): unknown {
  let text = raw.trim();

  // Remove markdown code fences if present
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();

  // Extract outermost JSON object { ... } if model wrapped it in prose
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  // Remove trailing commas before } or ] (common quantized model quirk)
  text = text.replace(/,\s*([}\]])/g, '$1');

  return JSON.parse(text);
}

/**
 * Summarizes the candidate's structured profile compactly so quantized models stay focused
 * and within context limits.
 */
function formatProfileForPrompt(profile?: StructuredResumeProfile | null, fallbackSummary?: string): string {
  if (!profile) {
    return fallbackSummary ? fallbackSummary.slice(0, 800) : 'No resume provided.';
  }

  const allSkills = [
    ...profile.skills.languages,
    ...profile.skills.frameworks,
    ...profile.skills.tools,
    ...profile.skills.concepts,
  ].slice(0, 20);

  const projects = profile.projects
    .slice(0, 3)
    .map((p) => `${p.title} (${p.techStack.slice(0, 4).join(', ')}): ${p.description.slice(0, 120)}`)
    .join(' | ');

  const experience = profile.experience
    .slice(0, 3)
    .map((e) => `${e.role} at ${e.company} (${e.duration})`)
    .join(' | ');

  return [
    `Name: ${profile.name || 'Candidate'}`,
    `Skills: ${allSkills.join(', ') || 'General Software Engineering'}`,
    projects ? `Projects: ${projects}` : '',
    experience ? `Experience: ${experience}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

// ---------------------------------------------------------------------------
// 3. Dedicated Prompt Templates (Short & Structured for Quantized LLaMA)
// ---------------------------------------------------------------------------

export const PromptTemplates = {
  profileExtraction(normalizedResumeText: string): { system: string; prompt: string } {
    return {
      system:
        'You are a precise resume parser. Extract ONLY facts present in the resume text. Return strict valid JSON only, with no extra commentary.',
      prompt: `Extract a structured candidate profile from the resume below.
If a section is missing, return an empty array [] or empty string "". Do NOT invent companies, projects, or degrees.

RESUME TEXT:
"""
${normalizedResumeText.slice(0, 5000)}
"""

Return ONLY valid JSON matching this exact schema:
{
  "name": "string",
  "education": [{ "institution": "string", "degree": "string", "year": "string" }],
  "skills": {
    "languages": ["string"],
    "frameworks": ["string"],
    "tools": ["string"],
    "concepts": ["string"]
  },
  "projects": [{ "title": "string", "description": "string", "techStack": ["string"] }],
  "experience": [{ "role": "string", "company": "string", "duration": "string", "responsibilities": ["string"] }],
  "summary": "1-2 sentence factual summary"
}`,
    };
  },

  questionGeneration(context: InterviewPromptContext): { system: string; prompt: string } {
    const profileBlock = formatProfileForPrompt(context.candidateProfile, context.candidateResumeSummary);
    const historyBlock =
      context.recentTurns.length > 0
        ? context.recentTurns
            .slice(-6)
            .map((t) => `${t.speaker === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${t.text.slice(0, 260)}`)
            .join('\n')
        : 'None yet (this is the opening question).';

    const modeGuidance =
      context.interviewMode === 'behavioral'
        ? 'Ask a behavioral/soft-skill question (teamwork, conflict resolution, ownership, learning from mistakes) grounded in their real projects or experience.'
        : context.interviewMode === 'technical'
        ? 'Ask a technical question (core fundamentals, framework internals, project walkthrough, or real-world scenario) referencing a real skill, project, or experience from their profile.'
        : 'Ask either a technical or behavioral question (mix both across the interview) referencing a real skill, project, or experience from their profile.';

    return {
      system: `You are a ${context.persona} human technical interviewer conducting a ${context.interviewMode} interview for a ${context.targetRole} role. Ask natural, conversational, personalized questions. Output strict JSON only.`,
      prompt: `Generate Main Question ${context.currentMainQuestionNumber} of ${context.maxMainQuestions}.
Difficulty: ${context.difficulty}
Instruction: ${modeGuidance}

CANDIDATE PROFILE:
${profileBlock}

TOPICS ALREADY COVERED (DO NOT REPEAT THESE):
${context.askedTopics.length > 0 ? context.askedTopics.join(', ') : 'None yet'}

QUESTIONS ALREADY ASKED (DO NOT REPEAT OR PARAPHRASE):
${context.previouslyAskedQuestions.slice(-8).map((q, i) => `${i + 1}. ${q.slice(0, 140)}`).join('\n') || 'None yet'}

RECENT CONVERSATION:
${historyBlock}

Return ONLY valid JSON:
{
  "questionText": "conversational, specific question referencing candidate's real skill/project/experience",
  "topic": "short 2-4 word topic name",
  "difficulty": "${context.difficulty}",
  "questionType": "conceptual | deep_dive_probe | coding_challenge | behavioral_scenario",
  "expectedConcepts": ["key point 1", "key point 2", "key point 3"],
  "rationale": "short reason why this fits the candidate"
}`,
    };
  },

  answerEvaluation(context: AnswerEvaluationContext): { system: string; prompt: string } {
    return {
      system:
        'You are an objective interview evaluator. Grade candidate answers strictly on completeness, technical depth, and clarity using 0-10 scores. Output strict JSON only.',
      prompt: `Evaluate the candidate's answer.
Role: ${context.targetRole} | Difficulty: ${context.difficulty} | Topic: ${context.topic}
Question: "${context.questionText}"
Expected Concepts: ${context.expectedConcepts.join(', ') || 'Clear reasoning and concrete examples'}
Candidate Answer: "${context.candidateAnswerText.slice(0, 2000)}"

Scoring Guide (0-10):
- 0-3: vague, incorrect, or one-line non-answer
- 4-6: partially right, missing depth/trade-offs/examples
- 7-10: accurate, specific, clear reasoning
Verdict rules: "weak" if shallow/incomplete (<5), "average" if decent with minor gaps (5-7), "good" if solid and thorough (>7).

Return ONLY valid JSON:
{
  "completenessScore": 0-10,
  "technicalDepthScore": 0-10,
  "clarityScore": 0-10,
  "gaps": ["specific missing detail or gap"],
  "strengths": ["specific thing candidate did well"],
  "verdict": "weak | average | good",
  "demonstratedConcepts": ["concept shown"],
  "missingConcepts": ["concept missed"],
  "observation": "1-2 sentence constructive feedback"
}`,
    };
  },

  followUpGeneration(context: FollowUpPromptContext): { system: string; prompt: string } {
    return {
      system: `You are a ${context.persona} interviewer having a natural conversation. Ask one focused follow-up probing the exact gap in the candidate's previous answer. Output strict JSON only.`,
      prompt: `Topic: ${context.topic}
Difficulty: ${context.difficulty}
Follow-up #${context.followUpNumber} (max 2 per topic)
Previous Question: "${context.previousQuestion}"
Candidate's Answer: "${context.candidateAnswer.slice(0, 1000)}"
Evaluation Verdict: ${context.verdict}
Detected Gaps to Probe: ${context.gaps.join('; ') || 'Lack of concrete specifics or trade-offs'}

Write a natural conversational transition and a targeted follow-up question on the SAME topic ("${context.topic}") that probes the detected gap without sounding robotic.

Return ONLY valid JSON:
{
  "questionText": "natural follow-up question probing the gap",
  "topic": "${context.topic}",
  "difficulty": "${context.difficulty}",
  "questionType": "deep_dive_probe",
  "expectedConcepts": ["specific detail addressing the gap"],
  "rationale": "probing gap identified in previous answer"
}`,
    };
  },

  reportGeneration(context: ReportSynthesisContext): { system: string; prompt: string } {
    const evalSummary = context.evaluations
      .map(
        (e, i) =>
          `Q${i + 1} [${e.topic || 'General'}${e.isFollowUp ? ' - Follow-up' : ''}]: completeness=${e.completenessScore}/10, depth=${e.technicalDepthScore}/10, clarity=${e.clarityScore}/10, verdict=${e.verdict}, gaps=[${e.gaps.join(', ')}], strengths=[${e.strengths.join(', ')}]`
      )
      .join('\n');

    return {
      system:
        'You are a senior hiring panel synthesizer. Produce an honest, actionable, evidence-based interview report from the session evaluations. Output strict JSON only.',
      prompt: `Generate a final performance report.
Candidate: ${context.candidateName || 'Candidate'}
Role: ${context.targetRole} | Mode: ${context.interviewMode} | Difficulty: ${context.difficulty}

EVALUATIONS:
${evalSummary || 'No evaluated answers submitted.'}

Return ONLY valid JSON:
{
  "overallScore": 0-100,
  "grade": "Strong Hire | Hire | Developing | Needs Improvement",
  "categoryScores": {
    "technical": 0-100,
    "communication": 0-100,
    "problemSolving": 0-100,
    "behavioral": 0-100
  },
  "strengths": ["specific strength observed"],
  "weaknesses": ["specific weakness observed"],
  "topicWiseFeedback": [
    { "topic": "topic name", "score": 0-100, "feedback": "specific feedback on performance" }
  ],
  "recommendations": ["concrete actionable next step"],
  "suggestedTopicsToStudy": ["specific topic to study"]
}`,
    };
  },
};

// ---------------------------------------------------------------------------
// 4. Reusable LLMService Class
// ---------------------------------------------------------------------------

export interface LlmHealthStatus {
  reachable: boolean;
  url: string;
  model: string;
  modelAvailable: boolean;
  availableModels: string[];
  error?: string;
}

class LlmService {
  private baseUrl: string;
  private modelName: string;
  private timeoutMs: number;

  constructor() {
    this.baseUrl = config.LLM_URL.replace(/\/+$/, '');
    this.modelName = config.MODEL_NAME;
    this.timeoutMs = config.LLM_TIMEOUT_MS;
  }

  /**
   * Checks if local Ollama server is running and whether MODEL_NAME is pulled.
   */
  async checkHealth(): Promise<LlmHealthStatus> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1200);
      const res = await fetch(`${this.baseUrl}/api/tags`, { signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) {
        return {
          reachable: false,
          url: this.baseUrl,
          model: this.modelName,
          modelAvailable: false,
          availableModels: [],
          error: `Ollama returned HTTP ${res.status}`,
        };
      }

      const data = (await res.json()) as { models?: Array<{ name: string }> };
      const availableModels = (data.models || []).map((m) => m.name);
      const modelAvailable = availableModels.some(
        (m) => m === this.modelName || m.startsWith(`${this.modelName}:`)
      );

      return {
        reachable: true,
        url: this.baseUrl,
        model: this.modelName,
        modelAvailable,
        availableModels,
      };
    } catch (err: any) {
      return {
        reachable: false,
        url: this.baseUrl,
        model: this.modelName,
        modelAvailable: false,
        availableModels: [],
        error: err?.message || 'Cannot connect to Ollama',
      };
    }
  }

  /**
   * Calls Ollama /api/generate with strict JSON mode, timeout protection, and 1 automatic repair retry.
   */
  async generateJson<T extends ZodTypeAny>(params: {
    system: string;
    prompt: string;
    schema: T;
    temperature: number;
    taskName: string;
    timeoutMs?: number;
  }): Promise<z.output<T>> {
    const rawFirst = await this.callOllama(params.system, params.prompt, params.temperature, params.timeoutMs);

    try {
      const parsed = extractAndRepairJson(rawFirst);
      const validated = params.schema.safeParse(parsed);
      if (validated.success) {
        return validated.data;
      }
      throw new Error(`Schema mismatch: ${validated.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    } catch (firstErr: any) {
      logger.warn(`LLM JSON parse/validation failed for ${params.taskName}. Retrying once with repair prompt.`, {
        operation: 'LlmJsonRetry',
        data: { taskName: params.taskName, reason: firstErr.message },
      });

      const repairPrompt = `Your previous output was invalid JSON or did not match the schema (${firstErr.message}).
Original task:
${params.prompt}

Invalid output you produced:
${rawFirst.slice(0, 1500)}

Fix it now and return ONLY a single valid JSON object matching the exact schema.`;

      const rawRetry = await this.callOllama(params.system, repairPrompt, 0.1, params.timeoutMs);

      try {
        const parsedRetry = extractAndRepairJson(rawRetry);
        const validatedRetry = params.schema.safeParse(parsedRetry);
        if (validatedRetry.success) {
          return validatedRetry.data;
        }
        throw new Error(validatedRetry.error.message);
      } catch (retryErr: any) {
        logger.error(`LLM JSON repair retry failed for ${params.taskName}`, retryErr, {
          operation: 'LlmJsonFailure',
        });
        throw new AppError(
          `Local AI model (${this.modelName}) returned malformed JSON for ${params.taskName}. Please try again.`,
          502,
          'LLM_INVALID_JSON'
        );
      }
    }
  }

  private async callOllama(
    system: string,
    prompt: string,
    temperature: number,
    customTimeoutMs?: number
  ): Promise<string> {
    const timeout = customTimeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.modelName,
          system,
          prompt,
          format: 'json',
          stream: false,
          options: {
            temperature,
            num_predict: 1200,
          },
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        if (response.status === 404 || errBody.toLowerCase().includes('not found')) {
          throw new AppError(
            `Model "${this.modelName}" is not installed in Ollama. Run: ollama pull ${this.modelName}`,
            503,
            'LLM_MODEL_MISSING'
          );
        }
        throw new AppError(
          `Local AI server error (HTTP ${response.status}): ${errBody.slice(0, 200)}`,
          502,
          'LLM_SERVER_ERROR'
        );
      }

      const payload = (await response.json()) as { response?: string };
      if (!payload.response) {
        throw new AppError('Local AI model returned an empty response.', 502, 'LLM_EMPTY_RESPONSE');
      }
      return payload.response;
    } catch (err: any) {
      if (err instanceof AppError) {
        throw err;
      }
      if (err?.name === 'AbortError') {
        throw new AppError(
          `Local AI model timed out after ${Math.round(timeout / 1000)}s. Quantized models may need more time or a smaller prompt.`,
          504,
          'LLM_TIMEOUT'
        );
      }
      throw new AppError(
        `Local AI model (Ollama) is not running at ${this.baseUrl}. Start Ollama and run "ollama pull ${this.modelName}".`,
        503,
        'LLM_UNAVAILABLE'
      );
    } finally {
      clearTimeout(timer);
    }
  }

  // High-level typed methods used by services & OllamaAdapter
  async extractResumeProfile(normalizedText: string): Promise<StructuredResumeProfile> {
    const { system, prompt } = PromptTemplates.profileExtraction(normalizedText);
    const raw = await this.generateJson({
      system,
      prompt,
      schema: ResumeProfileSchema,
      temperature: 0.2,
      taskName: 'profileExtraction',
    });
    return {
      name: raw.name || 'Candidate',
      education: (raw.education || []).map((e) => ({
        institution: e.institution || '',
        degree: e.degree || '',
        year: e.year || '',
      })),
      skills: {
        languages: raw.skills?.languages || [],
        frameworks: raw.skills?.frameworks || [],
        tools: raw.skills?.tools || [],
        concepts: raw.skills?.concepts || [],
      },
      projects: (raw.projects || []).map((p) => ({
        title: p.title || 'Project',
        description: p.description || '',
        techStack: p.techStack || [],
      })),
      experience: (raw.experience || []).map((ex) => ({
        role: ex.role || '',
        company: ex.company || '',
        duration: ex.duration || '',
        responsibilities: ex.responsibilities || [],
      })),
      summary: raw.summary || '',
    };
  }

  async generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult> {
    const { system, prompt } = PromptTemplates.questionGeneration(context);
    const result = await this.generateJson({
      system,
      prompt,
      schema: QuestionOutputSchema,
      temperature: 0.7,
      taskName: 'questionGeneration',
    });
    return {
      questionText: result.questionText,
      topic: result.topic || 'Software Engineering',
      difficulty: result.difficulty || context.difficulty,
      questionType: result.questionType || 'conceptual',
      expectedConcepts: result.expectedConcepts || [],
      rationale: result.rationale || 'Tailored to candidate background.',
      isFollowUp: false,
    };
  }

  async generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult> {
    const { system, prompt } = PromptTemplates.followUpGeneration(context);
    const result = await this.generateJson({
      system,
      prompt,
      schema: QuestionOutputSchema,
      temperature: 0.65,
      taskName: 'followUpGeneration',
    });
    return {
      questionText: result.questionText,
      topic: context.topic,
      difficulty: result.difficulty || context.difficulty,
      questionType: 'deep_dive_probe',
      expectedConcepts: result.expectedConcepts || [],
      rationale: result.rationale || 'Probing gap identified in previous answer.',
      isFollowUp: true,
    };
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    const { system, prompt } = PromptTemplates.answerEvaluation(context);
    const raw = await this.generateJson({
      system,
      prompt,
      schema: EvaluationOutputSchema,
      temperature: 0.2,
      taskName: 'answerEvaluation',
    });

    // Derive normalized 0-100 metrics from the 0-10 LLaMA scores for dashboard charts
    const completeness = Math.round(raw.completenessScore * 10);
    const depth = Math.round(raw.technicalDepthScore * 10);
    const clarity = Math.round(raw.clarityScore * 10);
    const composite = Math.round(completeness * 0.4 + depth * 0.4 + clarity * 0.2);

    const gaps = raw.gaps || [];
    const strengths = raw.strengths || [];
    const demonstrated = raw.demonstratedConcepts || [];
    const missing = raw.missingConcepts || [];

    return {
      completenessScore: raw.completenessScore,
      technicalDepthScore: raw.technicalDepthScore,
      clarityScore: raw.clarityScore,
      gaps,
      strengths,
      verdict: raw.verdict,
      demonstratedConcepts: demonstrated.length > 0 ? demonstrated : strengths,
      partiallyUnderstoodConcepts: [],
      missingConcepts: missing.length > 0 ? missing : gaps,
      misconceptions: [],
      technicalAccuracyScore: completeness,
      conceptualDepthScore: depth,
      reasoningLogicScore: Math.round((completeness + depth) / 2),
      communicationClarityScore: clarity,
      compositeScore: composite,
      confidence: 0.9,
      evidenceQuotations: [],
      interviewerObservation: raw.observation || `Verdict: ${raw.verdict}.`,
    };
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    const { system, prompt } = PromptTemplates.reportGeneration(context);
    const raw = await this.generateJson({
      system,
      prompt,
      schema: ReportOutputSchema,
      temperature: 0.2,
      taskName: 'reportGeneration',
    });

    const suggested = raw.suggestedTopicsToStudy || [];
    const recs = raw.recommendations || [];

    return {
      overallScore: raw.overallScore,
      grade: raw.grade || 'Developing',
      categoryScores: raw.categoryScores,
      competencyBreakdown: {
        technicalAccuracy: raw.categoryScores.technical,
        conceptualDepth: raw.categoryScores.problemSolving,
        problemSolving: raw.categoryScores.problemSolving,
        communication: raw.categoryScores.communication,
      },
      strengths: raw.strengths || [],
      weaknesses: raw.weaknesses || [],
      topicWiseFeedback: raw.topicWiseFeedback || [],
      recommendations: recs,
      suggestedTopicsToStudy: suggested,
      learningRoadmap: suggested.map((topic, idx) => ({
        topic,
        recommendation: recs[idx] || `Review core concepts and practice real-world scenarios for ${topic}.`,
      })),
    };
  }
}

export const llmService = new LlmService();

export function normalizeDifficulty(diff?: string): InterviewDifficulty {
  if (diff === 'easy' || diff === 'junior' || diff === 'entry') return 'easy';
  if (diff === 'hard' || diff === 'senior' || diff === 'staff' || diff === 'lead') return 'hard';
  return 'medium';
}
