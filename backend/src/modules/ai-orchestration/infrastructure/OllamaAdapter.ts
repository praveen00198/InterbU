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

/**
 * Adapter connecting the clean IAIProvider interface to the local Ollama llmService.
 */
export class OllamaAdapter implements IAIProvider {
  async extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile> {
    return llmService.extractResumeProfile(normalizedResumeText);
  }

  async generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult> {
    return llmService.generateQuestion(context);
  }

  async generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult> {
    return llmService.generateFollowUp(context);
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    return llmService.evaluateAnswer(context);
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    return llmService.synthesizeReport(context);
  }
}
