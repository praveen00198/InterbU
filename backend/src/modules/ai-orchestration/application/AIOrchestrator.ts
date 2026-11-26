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
import { logger } from '../../../shared/utilities/logger.js';

export class AIOrchestrator {
  constructor(private provider: IAIProvider) {}

  async extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile> {
    return this.provider.extractResumeProfile(normalizedResumeText);
  }

  async generateNextQuestion(
    context: InterviewPromptContext,
    previouslyAskedQuestions: string[]
  ): Promise<GeneratedQuestionResult> {
    const question = await this.provider.generateQuestion({
      ...context,
      previouslyAskedQuestions,
    });

    // Anti-repetition validation guard: re-prompt once if model repeated a previous question
    const isDuplicate = previouslyAskedQuestions.some((asked) => {
      const qLower = question.questionText.toLowerCase().trim();
      const askedLower = asked.toLowerCase().trim();
      return qLower === askedLower || (qLower.length > 25 && askedLower.includes(qLower.slice(0, 35)));
    });

    if (isDuplicate) {
      logger.warn('Anti-repetition guard detected duplicate question. Re-prompting AI with strict avoidance list.', {
        operation: 'AntiRepetition',
      });
      const retried = await this.provider.generateQuestion({
        ...context,
        previouslyAskedQuestions: [...previouslyAskedQuestions, question.questionText],
        askedTopics: [...context.askedTopics, question.topic],
      });
      return retried;
    }

    return question;
  }

  async generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult> {
    return this.provider.generateFollowUp(context);
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    return this.provider.evaluateAnswer(context);
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    return this.provider.synthesizeReport(context);
  }
}
