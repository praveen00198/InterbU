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
 * Deterministic Local AI Fallback / Mock Adapter.
 * Used when AI_PROVIDER=mock (tests) or when Ollama is not yet running locally.
 */
export class MockAIAdapter implements IAIProvider {
  async extractResumeProfile(normalizedResumeText: string): Promise<StructuredResumeProfile> {
    const lines = normalizedResumeText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    // Heuristic candidate name from first short header line
    const firstLine = lines[0] || 'Candidate';
    const candidateName =
      firstLine.length <= 50 && !/@|http|resume|curriculum/i.test(firstLine)
        ? firstLine.replace(/[^a-zA-Z\s.-]/g, '').trim() || 'Candidate'
        : 'Candidate';

    const languageList = ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL', 'HTML', 'CSS', 'PHP'];
    const frameworkList = ['React', 'Next.js', 'Node.js', 'Express', 'Angular', 'Vue.js', 'Django', 'FastAPI', 'Spring Boot', 'Tailwind CSS', 'Bootstrap'];
    const toolList = ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Docker', 'Kubernetes', 'Git', 'GitHub', 'AWS', 'Linux', 'Vite', 'Postman'];
    const conceptList = ['REST API', 'GraphQL', 'Microservices', 'System Design', 'Data Structures', 'Algorithms', 'OOP', 'CI/CD', 'Machine Learning', 'JWT'];

    const matchList = (items: string[]) =>
      items.filter((k) => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(normalizedResumeText));

    const languages = matchList(languageList);
    const frameworks = matchList(frameworkList);
    const tools = matchList(toolList);
    const concepts = matchList(conceptList);
    const allFound = [...languages, ...frameworks, ...tools, ...concepts];

    // Extract education lines if present
    const eduLines = lines.filter((l) => /b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|m\.?sc|bachelor|master|university|college|institute/i.test(l));
    const education = eduLines.slice(0, 2).map((l) => {
      const yearMatch = l.match(/\b(19|20)\d{2}\b/);
      return {
        institution: l.slice(0, 80),
        degree: /master|m\.?tech|m\.?sc/i.test(l) ? 'Master Degree' : 'Bachelor Degree',
        year: yearMatch ? yearMatch[0] : '',
      };
    });

    // Extract project-like lines
    const projIdx = lines.findIndex((l) => /^projects?\b/i.test(l));
    const projectLines =
      projIdx !== -1
        ? lines.slice(projIdx + 1, projIdx + 6).filter((l) => l.length > 15)
        : lines.filter((l) => /built|developed|created|designed|project/i.test(l)).slice(0, 2);

    const projects =
      projectLines.length > 0
        ? projectLines.slice(0, 3).map((pl, idx) => ({
            title: pl.split(/[:|-]/)[0].trim().slice(0, 60) || `Project ${idx + 1}`,
            description: pl.slice(0, 220),
            techStack: allFound.filter((s) => new RegExp(`\\b${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(pl)).slice(0, 5),
          }))
        : [
            {
              title: 'Resume Technical Project',
              description: normalizedResumeText.slice(0, 180),
              techStack: allFound.slice(0, 4),
            },
          ];

    // Extract experience lines if present
    const expIdx = lines.findIndex((l) => /^(work\s+)?experience|internship/i.test(l));
    const expLines = expIdx !== -1 ? lines.slice(expIdx + 1, expIdx + 5).filter((l) => l.length > 12) : [];
    const experience =
      expLines.length > 0
        ? [
            {
              role: expLines[0].slice(0, 60),
              company: expLines[1]?.slice(0, 60) || 'Reported in Resume',
              duration: (expLines[0].match(/\b(20\d{2}\s*[-–]\s*(?:20\d{2}|present)|\d+\+?\s*(?:years?|mos?|months?))\b/i) || [''])[0],
              responsibilities: expLines.slice(0, 3),
            },
          ]
        : [];

    return {
      name: candidateName,
      education,
      skills: {
        languages: languages.length > 0 ? languages : ['JavaScript'],
        frameworks,
        tools,
        concepts: concepts.length > 0 ? concepts : ['Problem Solving'],
      },
      projects,
      experience,
      summary: lines.slice(0, 3).join(' ').slice(0, 240),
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
