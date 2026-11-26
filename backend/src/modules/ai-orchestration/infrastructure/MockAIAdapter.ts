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

/**
 * Deterministic Mock AI Adapter used ONLY when AI_PROVIDER=mock (for automated unit/integration tests).
 */
export class MockAIAdapter implements IAIProvider {
  async extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile> {
    const known = ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'MongoDB', 'Docker', 'SQL'];
    const found = known.filter((k) => new RegExp(`\\b${k.replace('.', '\\.')}\\b`, 'i').test(normalizedResumeText));
    return {
      name: 'Candidate',
      education: [{ institution: 'University', degree: 'B.Tech Computer Science', year: '2025' }],
      skills: {
        languages: found.filter((s) => ['JavaScript', 'TypeScript', 'Python', 'SQL'].includes(s)),
        frameworks: found.filter((s) => ['React', 'Node.js'].includes(s)),
        tools: found.filter((s) => ['MongoDB', 'Docker'].includes(s)),
        concepts: ['REST APIs', 'Data Structures'],
      },
      projects: [
        {
          title: 'Resume Extracted Project',
          description: normalizedResumeText.slice(0, 140) || 'Web engineering project.',
          techStack: found.slice(0, 4),
        },
      ],
      experience: [],
      summary: normalizedResumeText.slice(0, 200),
    };
  }

  async generateQuestion(context: InterviewPromptContext): Promise<GeneratedQuestionResult> {
    const seq = context.currentMainQuestionNumber;
    const skills = context.candidateProfile
      ? [
          ...context.candidateProfile.skills.languages,
          ...context.candidateProfile.skills.frameworks,
          ...context.candidateProfile.skills.tools,
        ]
      : [];
    const primarySkill = skills[(seq - 1) % Math.max(skills.length, 1)] || 'Node.js';
    const project = context.candidateProfile?.projects?.[0];

    if (context.interviewMode === 'behavioral') {
      return {
        questionText: `Tell me about a challenging bug or disagreement you faced${project ? ` while building ${project.title}` : ''}. How did you resolve it and what did you learn?`,
        topic: `Conflict Resolution & Ownership ${seq}`,
        difficulty: context.difficulty,
        questionType: 'behavioral_scenario',
        expectedConcepts: ['Situation context', 'Action taken', 'Measurable outcome', 'Reflection'],
        rationale: 'Evaluates behavioral ownership and communication.',
        isFollowUp: false,
      };
    }

    if (seq === 1 && project) {
      return {
        questionText: `Looking at your project "${project.title}", what was the hardest technical trade-off you made with ${project.techStack.join(', ') || primarySkill}?`,
        topic: `${project.title} Architecture`,
        difficulty: context.difficulty,
        questionType: 'conceptual',
        expectedConcepts: ['Architecture choices', 'Trade-offs', 'Bottlenecks'],
        rationale: 'Personalized opening question grounded in candidate project.',
        isFollowUp: false,
      };
    }

    return {
      questionText: `In ${primarySkill}, how would you diagnose and fix a performance or concurrency bottleneck at ${context.difficulty} scale?`,
      topic: `${primarySkill} Engineering #${seq}`,
      difficulty: context.difficulty,
      questionType: 'conceptual',
      expectedConcepts: ['Root cause analysis', 'Caching/indexing', 'Trade-offs'],
      rationale: 'Tests skill-specific engineering depth.',
      isFollowUp: false,
    };
  }

  async generateFollowUp(context: FollowUpPromptContext): Promise<GeneratedQuestionResult> {
    const targetGap = context.gaps[0] || 'concrete implementation details';
    return {
      questionText: `You touched on the idea briefly, but could you go deeper into ${targetGap} for ${context.topic}? Specifically, how would you handle edge cases?`,
      topic: context.topic,
      difficulty: context.difficulty,
      questionType: 'deep_dive_probe',
      expectedConcepts: [targetGap, 'Edge cases'],
      rationale: `Follow-up probing gap: ${targetGap}`,
      isFollowUp: true,
    };
  }

  async evaluateAnswer(context: AnswerEvaluationContext): Promise<AnswerEvaluationResult> {
    const text = context.candidateAnswerText.trim();
    const wordCount = text.split(/\s+/).filter(Boolean).length;

    let completenessScore = 7;
    let technicalDepthScore = 7;
    let clarityScore = 8;
    let verdict: 'weak' | 'average' | 'good' = 'good';
    const gaps: string[] = [];
    const strengths: string[] = [];

    if (wordCount < 12) {
      completenessScore = 3;
      technicalDepthScore = 2;
      clarityScore = 4;
      verdict = 'weak';
      gaps.push('Missing concrete technical depth', 'No trade-offs or real examples provided');
    } else if (wordCount < 30) {
      completenessScore = 6;
      technicalDepthScore = 5;
      clarityScore = 6;
      verdict = 'average';
      strengths.push('Addresses the core prompt');
      gaps.push('Could elaborate on failure modes and metrics');
    } else {
      completenessScore = 8;
      technicalDepthScore = 8;
      clarityScore = 8;
      verdict = 'good';
      strengths.push('Thorough explanation with clear structure', 'Covers practical engineering reasoning');
    }

    const technicalAccuracyScore = completenessScore * 10;
    const conceptualDepthScore = technicalDepthScore * 10;
    const communicationClarityScore = clarityScore * 10;
    const reasoningLogicScore = Math.round((technicalAccuracyScore + conceptualDepthScore) / 2);
    const compositeScore = Math.round(
      technicalAccuracyScore * 0.4 + conceptualDepthScore * 0.4 + communicationClarityScore * 0.2
    );

    return {
      completenessScore,
      technicalDepthScore,
      clarityScore,
      gaps,
      strengths,
      verdict,
      demonstratedConcepts: strengths,
      partiallyUnderstoodConcepts: [],
      missingConcepts: gaps,
      misconceptions: [],
      technicalAccuracyScore,
      conceptualDepthScore,
      reasoningLogicScore,
      communicationClarityScore,
      compositeScore,
      confidence: 0.9,
      evidenceQuotations: text.length > 20 ? [`"${text.slice(0, 80)}..."`] : [],
      interviewerObservation:
        verdict === 'good'
          ? 'Strong, structured explanation with solid depth.'
          : verdict === 'average'
          ? 'Reasonable answer, though deeper trade-off analysis would strengthen it.'
          : 'Brief or incomplete response; needs deeper explanation and concrete examples.',
    };
  }

  async synthesizeReport(context: ReportSynthesisContext): Promise<PerformanceReportResult> {
    const scores = context.evaluations.map((e) => e.compositeScore);
    const overallScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    let grade = 'Needs Improvement';
    if (overallScore >= 85) grade = 'Strong Hire';
    else if (overallScore >= 70) grade = 'Hire';
    else if (overallScore >= 50) grade = 'Developing';

    const techAvg = Math.round(
      context.evaluations.reduce((acc, e) => acc + e.technicalAccuracyScore, 0) / (scores.length || 1)
    );
    const depthAvg = Math.round(
      context.evaluations.reduce((acc, e) => acc + e.conceptualDepthScore, 0) / (scores.length || 1)
    );
    const commAvg = Math.round(
      context.evaluations.reduce((acc, e) => acc + e.communicationClarityScore, 0) / (scores.length || 1)
    );

    const topicWiseFeedback = context.evaluations.map((e, idx) => ({
      topic: e.topic || `Question ${idx + 1}`,
      score: e.compositeScore,
      feedback: e.interviewerObservation,
    }));

    return {
      overallScore,
      grade,
      categoryScores: {
        technical: techAvg,
        communication: commAvg,
        problemSolving: depthAvg,
        behavioral: commAvg,
      },
      competencyBreakdown: {
        technicalAccuracy: techAvg,
        conceptualDepth: depthAvg,
        problemSolving: depthAvg,
        communication: commAvg,
      },
      strengths: context.evaluations.flatMap((e) => e.strengths).slice(0, 4),
      weaknesses: context.evaluations.flatMap((e) => e.gaps).slice(0, 4),
      topicWiseFeedback,
      recommendations: [
        'Practice structuring answers using concrete examples and measurable trade-offs.',
        'Deep-dive into edge cases and failure modes for your primary stack.',
      ],
      suggestedTopicsToStudy: ['System Trade-offs', 'Concurrency & Caching'],
      learningRoadmap: [
        { topic: 'System Trade-offs', recommendation: 'Compare latency, consistency, and complexity across designs.' },
      ],
    };
  }
}
