import {
  IAIProvider,
  InterviewPromptContext,
  GeneratedQuestionResult,
  AnswerEvaluationContext,
  AnswerEvaluationResult,
  ReportSynthesisContext,
  PerformanceReportResult,
} from '../domain/IAIProvider.js';

export class MockAIAdapter implements IAIProvider {
  async generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult> {
    const seq = context.currentTurnSequence;

    if (context.interviewMode === 'module_based' && context.learningObjectives && context.learningObjectives.length > 0) {
      const objective = context.learningObjectives[(seq - 1) % context.learningObjectives.length];
      return {
        questionText: `Let's focus on your module assessment: Can you explain how you would ${objective.toLowerCase()} in a real-world scenario?`,
        topic: 'Module Learning Objective',
        difficulty: context.difficulty,
        questionType: 'conceptual',
        expectedConcepts: ['Core principle', 'Trade-offs', 'Best practice implementation'],
        rationale: 'Assessing understanding of selected course module objective.',
      };
    }

    if (seq === 1) {
      return {
        questionText: `Welcome to your ${context.targetRole} interview. To start, could you explain the architecture of a high-impact project you have built and the key trade-offs you made?`,
        topic: 'System Architecture & Project Experience',
        difficulty: context.difficulty,
        questionType: 'conceptual',
        expectedConcepts: ['Architecture breakdown', 'Design trade-offs', 'Data flow', 'Bottlenecks'],
        rationale: 'Assesses candidate background and architectural baseline.',
      };
    }

    if (seq === 2) {
      return {
        questionText: `Following up on that: When your system experiences a sudden 10x traffic spike, what specific strategies do you use for caching, database connection pooling, and mitigating race conditions?`,
        topic: 'Concurrency & Scalability',
        difficulty: context.difficulty,
        questionType: 'deep_dive_probe',
        expectedConcepts: ['Cache invalidation', 'Stampede mitigation', 'Connection pool limits', 'Idempotency'],
        rationale: 'Probes scalability and concurrency depth.',
      };
    }

    if (seq === 3 && context.interviewMode !== 'behavioral') {
      return {
        questionText: `Let's work through a practical problem: How would you design and implement an algorithm to find the longest substring without repeating characters in O(n) time? Explain your pointer mechanics and data structure choices.`,
        topic: 'Algorithms & Data Structures',
        difficulty: context.difficulty,
        questionType: 'coding_challenge',
        expectedConcepts: ['Sliding window pattern', 'Hash map / Set lookup', 'Time complexity O(n)', 'Space complexity'],
        rationale: 'Evaluates algorithmic reasoning and optimal data structure selection.',
      };
    }

    return {
      questionText: `In a production incident where response latency degrades significantly under high load, walk me through your step-by-step diagnostic workflow using telemetry, logs, and profiling.`,
      topic: 'Production Engineering & Observability',
      difficulty: context.difficulty,
      questionType: 'conceptual',
      expectedConcepts: ['Distributed tracing', 'Database slow queries', 'Memory leaks / GC pauses', 'P99 metrics'],
      rationale: 'Assesses production debugging and observability discipline.',
    };
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    const text = context.candidateAnswerText.trim();
    const wordCount = text.split(/\s+/).length;

    // Semantic evaluation heuristics for mock
    let technicalAccuracy = 80;
    let conceptualDepth = 75;
    let reasoningLogic = 80;
    let communicationClarity = 85;

    const demonstrated: string[] = [];
    const missing: string[] = [];
    const partial: string[] = [];

    if (wordCount < 10) {
      technicalAccuracy = 35;
      conceptualDepth = 25;
      reasoningLogic = 30;
      communicationClarity = 40;
      missing.push('Detailed explanation', 'Concrete technical trade-offs');
    } else {
      demonstrated.push('Relevant core conceptual terms', 'Systematic approach to problem');
      if (text.toLowerCase().includes('trade-off') || text.toLowerCase().includes('latency') || text.toLowerCase().includes('scale')) {
        conceptualDepth += 10;
        demonstrated.push('Trade-off analysis');
      } else {
        partial.push('Deep-dive into system trade-offs');
      }

      if (text.toLowerCase().includes('cache') || text.toLowerCase().includes('database') || text.toLowerCase().includes('time complexity')) {
        technicalAccuracy += 10;
        demonstrated.push('Technical domain terminology');
      }
    }

    technicalAccuracy = Math.min(100, Math.max(10, technicalAccuracy));
    conceptualDepth = Math.min(100, Math.max(10, conceptualDepth));
    reasoningLogic = Math.min(100, Math.max(10, reasoningLogic));
    communicationClarity = Math.min(100, Math.max(10, communicationClarity));

    const compositeScore = Math.round(
      technicalAccuracy * 0.4 +
      conceptualDepth * 0.3 +
      reasoningLogic * 0.2 +
      communicationClarity * 0.1
    );

    const quotations = text.length > 30 ? [`"${text.slice(0, 100)}..."`] : [];

    return {
      demonstratedConcepts: demonstrated,
      partiallyUnderstoodConcepts: partial,
      missingConcepts: missing,
      misconceptions: [],
      technicalAccuracyScore: technicalAccuracy,
      conceptualDepthScore: conceptualDepth,
      reasoningLogicScore: reasoningLogic,
      communicationClarityScore: communicationClarity,
      compositeScore,
      confidence: 0.92,
      evidenceQuotations: quotations,
      interviewerObservation:
        compositeScore >= 75
          ? 'Clear and reasoned explanation demonstrating solid foundational knowledge.'
          : 'Answer communicates partial understanding; needs deeper investigation into operational trade-offs.',
    };
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    const scores = context.evaluations.map((e) => e.compositeScore);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 75;

    let grade = 'Proficient';
    if (avgScore >= 85) grade = 'Strong Hire';
    else if (avgScore >= 70) grade = 'Hire';
    else if (avgScore >= 55) grade = 'Developing';
    else grade = 'Needs Improvement';

    const techAvg = Math.round(context.evaluations.reduce((acc, e) => acc + e.technicalAccuracyScore, 0) / (scores.length || 1));
    const depthAvg = Math.round(context.evaluations.reduce((acc, e) => acc + e.conceptualDepthScore, 0) / (scores.length || 1));
    const logicAvg = Math.round(context.evaluations.reduce((acc, e) => acc + e.reasoningLogicScore, 0) / (scores.length || 1));
    const commAvg = Math.round(context.evaluations.reduce((acc, e) => acc + e.communicationClarityScore, 0) / (scores.length || 1));

    return {
      overallScore: avgScore,
      grade,
      competencyBreakdown: {
        technicalAccuracy: techAvg || 75,
        conceptualDepth: depthAvg || 70,
        problemSolving: logicAvg || 75,
        communication: commAvg || 80,
      },
      strengths: [
        'Structured thought process with clear bottom-line-up-front explanations.',
        'Good grasp of concurrency concepts and architecture patterns.',
      ],
      weaknesses: [
        'Could provide deeper quantitative metrics when analyzing latency bottlenecks.',
        'Practice explaining distributed lock failure modes under edge cases.',
      ],
      learningRoadmap: [
        {
          topic: 'High-Concurrency Caching Patterns',
          recommendation: 'Review probabilistic early expiration and distributed single-flight locks to prevent cache stampedes.',
        },
        {
          topic: 'Observability & Distributed Tracing',
          recommendation: 'Deep dive into OpenTelemetry spans and context propagation across asynchronous message queues.',
        },
      ],
    };
  }
}
