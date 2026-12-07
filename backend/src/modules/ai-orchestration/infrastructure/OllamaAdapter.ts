import { config } from '../../../config/index.js';
import { AppError } from '../../../shared/errors/index.js';
import { logger } from '../../../shared/utilities/logger.js';
import {
  AnswerEvaluationContext,
  AnswerEvaluationResult,
  FollowUpPromptContext,
  GeneratedQuestionResult,
  IAIProvider,
  InterviewPromptContext,
  PerformanceReportResult,
  ReportSynthesisContext,
  StructuredResumeProfile,
} from '../domain/IAIProvider.js';
import { llmService } from './llmService.js';
import { MockAIAdapter } from './MockAIAdapter.js';

/**
 * Adapter connecting the clean IAIProvider interface to the local Ollama llmService.
 * When LLM_FALLBACK_TO_MOCK=true and Ollama is not running/available, falls back
 * gracefully to the local deterministic MockAIAdapter so the app remains usable.
 */
export class OllamaAdapter implements IAIProvider {
  private fallback = new MockAIAdapter();

  private shouldFallback(err: unknown): boolean {
    if (!config.LLM_FALLBACK_TO_MOCK) return false;
    if (err instanceof AppError) {
      return err.code === 'LLM_UNAVAILABLE' || err.code === 'LLM_MODEL_MISSING';
    }
    return false;
  }

  async extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile> {
    try {
      return await llmService.extractResumeProfile(normalizedResumeText);
    } catch (err: any) {
      if (this.shouldFallback(err)) {
        logger.warn(`Ollama unavailable (${err.message}). Using local heuristic resume extractor fallback.`, {
          operation: 'OllamaFallback',
        });
        return this.fallback.extractResumeProfile(normalizedResumeText);
      }
      throw err;
    }
  }

  async generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult> {
    try {
      return await llmService.generateQuestion(context);
    } catch (err: any) {
      if (this.shouldFallback(err)) {
        logger.warn(`Ollama unavailable (${err.message}). Using local fallback question generator.`, {
          operation: 'OllamaFallback',
        });
        return this.fallback.generateQuestion(context);
      }
      throw err;
    }
  }

  async generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult> {
    try {
      return await llmService.generateFollowUp(context);
    } catch (err: any) {
      if (this.shouldFallback(err)) {
        logger.warn(`Ollama unavailable (${err.message}). Using local fallback follow-up generator.`, {
          operation: 'OllamaFallback',
        });
        return this.fallback.generateFollowUp(context);
      }
      throw err;
    }
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    try {
      return await llmService.evaluateAnswer(context);
    } catch (err: any) {
      if (this.shouldFallback(err)) {
        logger.warn(`Ollama unavailable (${err.message}). Using local fallback answer evaluator.`, {
          operation: 'OllamaFallback',
        });
        return this.fallback.evaluateAnswer(context);
      }
      throw err;
    }
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    try {
      return await llmService.synthesizeReport(context);
    } catch (err: any) {
      if (this.shouldFallback(err)) {
        logger.warn(`Ollama unavailable (${err.message}). Using local fallback report synthesizer.`, {
          operation: 'OllamaFallback',
        });
        return this.fallback.synthesizeReport(context);
      }
      throw err;
    }
  }
}
