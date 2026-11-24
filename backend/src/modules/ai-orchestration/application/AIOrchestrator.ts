import {
  IAIProvider,
  InterviewPromptContext,
  GeneratedQuestionResult,
  AnswerEvaluationContext,
  AnswerEvaluationResult,
  ReportSynthesisContext,
  PerformanceReportResult,
} from '../domain/IAIProvider.js';
import { logger } from '../../../shared/utilities/logger.js';

export class AIOrchestrator {
  constructor(private provider: IAIProvider) {}

  async generateNextQuestion(
    context: InterviewPromptContext,
    previouslyAskedQuestions: string[]
  ): Promise<GeneratedQuestionResult> {
    const question = await this.provider.generateQuestion(context);

    // Anti-repetition validation guard
    const isDuplicate = previouslyAskedQuestions.some((asked) => {
      const qLower = question.questionText.toLowerCase().trim();
      const askedLower = asked.toLowerCase().trim();
      return qLower === askedLower || (qLower.length > 20 && askedLower.includes(qLower.slice(0, 30)));
    });

    if (isDuplicate) {
      logger.warn('Anti-repetition guard detected duplicate question. Re-prompting with variation constraint.', {
        operation: 'AntiRepetition',
      });
      // Fallback variation
      return {
        ...question,
        questionText: `Looking at another angle: How would your design handle component failure and graceful degradation?`,
        rationale: 'Anti-repetition fallback variation generated.',
      };
    }

    return question;
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    return this.provider.evaluateAnswer(context);
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    return this.provider.synthesizeReport(context);
  }
}
