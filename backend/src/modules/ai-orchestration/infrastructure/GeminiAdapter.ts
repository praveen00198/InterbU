import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { config } from '../../../config/index.js';
import { logger } from '../../../shared/utilities/logger.js';
import {
  IAIProvider,
  InterviewPromptContext,
  FollowUpPromptContext,
  GeneratedQuestionResult,
  AnswerEvaluationContext,
  AnswerEvaluationResult,
  ReportSynthesisContext,
  PerformanceReportResult,
  StructuredResumeProfile,
} from '../domain/IAIProvider.js';
import { MockAIAdapter } from './MockAIAdapter.js';

function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

const GeneratedQuestionSchema = z.object({
  questionText: z.string().min(5),
  topic: z.string().default('General Engineering'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  questionType: z.enum(['conceptual', 'deep_dive_probe', 'coding_challenge', 'behavioral_scenario']).default('conceptual'),
  expectedConcepts: z.array(z.string()).default([]),
  rationale: z.string().default('Assessing core engineering competency.'),
});

const AnswerEvaluationSchema = z.object({
  completenessScore: z.number().min(0).max(10).default(7),
  technicalDepthScore: z.number().min(0).max(10).default(7),
  clarityScore: z.number().min(0).max(10).default(7),
  gaps: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  verdict: z.enum(['weak', 'average', 'good']).default('average'),
  demonstratedConcepts: z.array(z.string()).default([]),
  partiallyUnderstoodConcepts: z.array(z.string()).default([]),
  missingConcepts: z.array(z.string()).default([]),
  misconceptions: z.array(z.string()).default([]),
  technicalAccuracyScore: z.number().min(0).max(100),
  conceptualDepthScore: z.number().min(0).max(100),
  reasoningLogicScore: z.number().min(0).max(100),
  communicationClarityScore: z.number().min(0).max(100),
  compositeScore: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1).default(0.9),
  evidenceQuotations: z.array(z.string()).default([]),
  interviewerObservation: z.string().default('Solid technical communication.'),
});

const PerformanceReportSchema = z.object({
  overallScore: z.number().min(0).max(100),
  grade: z.string().default('Hire'),
  categoryScores: z
    .object({
      technical: z.number().min(0).max(100),
      communication: z.number().min(0).max(100),
      problemSolving: z.number().min(0).max(100),
      behavioral: z.number().min(0).max(100),
    })
    .default({ technical: 70, communication: 70, problemSolving: 70, behavioral: 70 }),
  competencyBreakdown: z.object({
    technicalAccuracy: z.number().min(0).max(100),
    conceptualDepth: z.number().min(0).max(100),
    problemSolving: z.number().min(0).max(100),
    communication: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  topicWiseFeedback: z
    .array(z.object({ topic: z.string(), score: z.number(), feedback: z.string() }))
    .default([]),
  recommendations: z.array(z.string()).default([]),
  suggestedTopicsToStudy: z.array(z.string()).default([]),
  learningRoadmap: z.array(
    z.object({
      topic: z.string(),
      recommendation: z.string(),
    })
  ).default([]),
});

export class GeminiAdapter implements IAIProvider {
  private ai: GoogleGenAI | null = null;
  private fallbackAdapter = new MockAIAdapter();

  constructor() {
    if (config.GEMINI_API_KEY && config.GEMINI_API_KEY.trim() !== '') {
      try {
        this.ai = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
        logger.info('GeminiAdapter initialized with GoogleGenAI SDK', { operation: 'AIBootstrap' });
      } catch (err: any) {
        logger.warn(`Failed to initialize GoogleGenAI: ${err.message}. Using fallback adapter.`, { operation: 'AIBootstrap' });
      }
    } else {
      logger.info('No GEMINI_API_KEY configured. Operating with deterministic MockAIAdapter.', { operation: 'AIBootstrap' });
    }
  }

  async extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile> {
    return this.fallbackAdapter.extractResumeProfile(normalizedResumeText);
  }

  async generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult> {
    return this.fallbackAdapter.generateFollowUp(context);
  }

  async generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult> {
    if (!this.ai) {
      return this.fallbackAdapter.generateQuestion(context);
    }

    try {
      const prompt = `You are an elite, highly experienced interviewer conducting a ${context.interviewMode} interview.
Target Role: ${context.targetRole} (${context.experienceTier})
Persona: ${context.persona} (demanding yet respectful and professional)
Difficulty Level: ${context.difficulty}
Current Turn: ${context.currentTurnSequence} of ${context.maxTurns}
Topic Coverage Status: ${JSON.stringify(context.topicCoverage)}
${context.candidateResumeSummary ? `Candidate Resume Context: ${context.candidateResumeSummary}` : ''}
${context.learningObjectives ? `Module Learning Objectives: ${context.learningObjectives.join(', ')}` : ''}

Recent Conversation Turns:
${context.recentTurns.map((t) => `${t.speaker.toUpperCase()}: ${t.text}`).join('\n')}

Generate the NEXT single, highly contextual, non-repetitive interview question.
Respond ONLY with a valid JSON object matching this schema:
{
  "questionText": "exact question to speak to candidate",
  "topic": "topic category",
  "difficulty": "${context.difficulty}",
  "questionType": "conceptual | deep_dive_probe | coding_challenge | behavioral_scenario",
  "expectedConcepts": ["concept1", "concept2", "concept3"],
  "rationale": "why this question was selected"
}`;

      const response = await this.ai.models.generateContent({
        model: config.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = cleanJsonResponse(response.text || '');
      const parsed = JSON.parse(responseText);
      return GeneratedQuestionSchema.parse(parsed) as GeneratedQuestionResult;
    } catch (err: any) {
      logger.warn(`Gemini generation failed (${err.message}). Falling back to deterministic adapter.`, {
        operation: 'GenerateQuestion',
      });
      return this.fallbackAdapter.generateQuestion(context);
    }
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    if (!this.ai) {
      return this.fallbackAdapter.evaluateAnswer(context);
    }

    try {
      const prompt = `You are an expert technical evaluator. Evaluate the following interview answer objectively using evidence from the candidate's transcript.

Question Asked: "${context.questionText}"
Expected Concepts: ${context.expectedConcepts.join(', ')}
Candidate Answer: "${context.candidateAnswerText}"
Target Role: ${context.targetRole} (${context.difficulty})

Evaluate the answer. Do NOT rely on pure keyword matching. Evaluate semantic depth, factual accuracy, and logic.
Respond ONLY with a valid JSON object matching this schema:
{
  "demonstratedConcepts": ["string"],
  "partiallyUnderstoodConcepts": ["string"],
  "missingConcepts": ["string"],
  "misconceptions": ["string"],
  "technicalAccuracyScore": 0-100,
  "conceptualDepthScore": 0-100,
  "reasoningLogicScore": 0-100,
  "communicationClarityScore": 0-100,
  "compositeScore": 0-100,
  "confidence": 0.0-1.0,
  "evidenceQuotations": ["exact quote from candidate"],
  "interviewerObservation": "1-2 sentence assessment"
}`;

      const response = await this.ai.models.generateContent({
        model: config.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = cleanJsonResponse(response.text || '');
      const parsed = JSON.parse(responseText);
      return AnswerEvaluationSchema.parse(parsed) as AnswerEvaluationResult;
    } catch (err: any) {
      logger.warn(`Gemini evaluation failed (${err.message}). Falling back to deterministic adapter.`, {
        operation: 'EvaluateAnswer',
      });
      return this.fallbackAdapter.evaluateAnswer(context);
    }
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    if (!this.ai) {
      return this.fallbackAdapter.synthesizeReport(context);
    }

    try {
      const prompt = `Synthesize a comprehensive, evidence-based performance report for an interview session.
Target Role: ${context.targetRole} (${context.difficulty})
Interview Mode: ${context.interviewMode}
Evaluations Summary: ${JSON.stringify(context.evaluations)}

Generate a holistic scorecard, strengths, critical growth areas, and personalized study roadmap.
Respond ONLY with a valid JSON object matching this schema:
{
  "overallScore": 0-100,
  "grade": "Strong Hire | Hire | Developing | Needs Improvement",
  "competencyBreakdown": {
    "technicalAccuracy": 0-100,
    "conceptualDepth": 0-100,
    "problemSolving": 0-100,
    "communication": 0-100
  },
  "strengths": ["detailed strength 1", "detailed strength 2"],
  "weaknesses": ["actionable weakness 1", "actionable weakness 2"],
  "learningRoadmap": [
    { "topic": "topic name", "recommendation": "specific study recommendation" }
  ]
}`;

      const response = await this.ai.models.generateContent({
        model: config.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = cleanJsonResponse(response.text || '');
      const parsed = JSON.parse(responseText);
      return PerformanceReportSchema.parse(parsed) as PerformanceReportResult;
    } catch (err: any) {
      logger.warn(`Gemini report synthesis failed (${err.message}). Falling back to deterministic adapter.`, {
        operation: 'SynthesizeReport',
      });
      return this.fallbackAdapter.synthesizeReport(context);
    }
  }
}
