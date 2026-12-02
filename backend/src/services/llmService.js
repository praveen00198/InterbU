import { env } from '../config/env.js';
import { OllamaConnectionError, InvalidLLMJsonError } from '../utils/errors.js';
import {
  extractJsonFromText,
  ResumeProfileSchema,
  GeneratedQuestionSchema,
  AnswerEvaluationSchema,
  FinalReportSchema,
} from '../utils/jsonValidator.js';
import { logger } from '../utils/logger.js';

/**
 * Reusable local LLaMA service talking exclusively to Ollama (http://localhost:11434).
 * Zero external API calls. Enforces strict JSON output, timeouts, and 1-retry JSON repair.
 */

// ---------------------------------------------------------------------------
// Prompt Templates (short & structured for quantized local models like llama3)
// ---------------------------------------------------------------------------

function buildProfilePrompt(resumeText) {
  return `Extract a structured candidate profile from the resume below.
Return ONLY valid JSON matching this exact shape (no markdown, no extra text):
{
  "name": "string",
  "education": ["Degree - Institution (Year)"],
  "skills": {
    "languages": ["string"],
    "frameworks": ["string"],
    "tools": ["string"],
    "concepts": ["string"]
  },
  "projects": [
    { "title": "string", "description": "short summary", "techStack": ["string"] }
  ],
  "experience": [
    { "role": "string", "company": "string", "duration": "string", "responsibilities": ["string"] }
  ]
}

Resume Text:
"""
${resumeText.slice(0, 6000)}
"""`;
}

function buildQuestionPrompt({ profile, interviewType, difficulty, history, askedTopics, mainQuestionNumber, maxQuestions }) {
  const recentHistory = history
    .slice(-6)
    .map((item, idx) => `Q${idx + 1} [${item.topic}]: ${item.questionText}\nA${idx + 1}: ${item.answer || '(pending)'}`)
    .join('\n\n');

  const typeInstructions = {
    technical: 'Focus on programming fundamentals, technology-specific depth, candidate project architecture, or realistic technical scenarios.',
    behavioral: 'Focus on teamwork, conflict resolution, ownership, communication, and learning from past mistakes (STAR format).',
    mixed: 'Balance technical depth (candidate projects/skills) and behavioral scenario questions naturally.',
  };

  return `You are a realistic human technical interviewer conducting question ${mainQuestionNumber} of ${maxQuestions}.
Interview Type: ${interviewType} (${typeInstructions[interviewType] || typeInstructions.mixed})
Difficulty Level: ${difficulty}

Candidate Profile:
${JSON.stringify({
  name: profile.name,
  skills: profile.skills,
  projects: profile.projects?.slice(0, 4),
  experience: profile.experience?.slice(0, 3),
})}

Topics Already Covered (DO NOT REPEAT THESE):
${askedTopics.length > 0 ? askedTopics.join(', ') : 'None yet'}

Conversation History:
${recentHistory || 'This is the opening question.'}

Rules:
1. Reference a specific skill, project, or experience from the candidate profile.
2. Do NOT repeat any previously asked topic or question.
3. Keep the tone conversational, like a real interviewer, not a rigid checklist.
4. Return ONLY valid JSON:
{
  "questionText": "single conversational interview question",
  "topic": "short 2-4 word topic name",
  "difficulty": "${difficulty}",
  "rationale": "short reason why this question fits the candidate"
}`;
}

function buildEvaluationPrompt({ questionText, topic, difficulty, answer, profileSummary }) {
  return `Evaluate the candidate's interview answer objectively.
Topic: ${topic} | Difficulty: ${difficulty}
Candidate Background: ${profileSummary}
Question: "${questionText}"
Candidate Answer: "${answer}"

Scoring rubric (0 to 10 integers):
- completenessScore: did they address every part of the question?
- technicalDepthScore: accuracy, edge cases, trade-offs, or concrete examples.
- clarityScore: structure and clear explanation.
- verdict: "weak" (average < 4.5 or major gaps), "average" (4.5 to 7.2), or "good" (> 7.2 and solid depth).

Return ONLY valid JSON:
{
  "completenessScore": 0,
  "technicalDepthScore": 0,
  "clarityScore": 0,
  "gaps": ["specific missing detail or misconception"],
  "strengths": ["what the candidate explained well"],
  "verdict": "weak",
  "feedback": "1-2 sentence constructive interviewer note"
}`;
}

function buildFollowUpPrompt({ originalQuestion, topic, candidateAnswer, gaps, difficulty, interviewType, followUpNumber }) {
  return `You are a real interviewer conducting follow-up #${followUpNumber} on the topic "${topic}".
Interview Type: ${interviewType} | Difficulty: ${difficulty}
Original Question: "${originalQuestion}"
Candidate Answer: "${candidateAnswer}"
Detected Gaps to Probe: ${gaps.length > 0 ? gaps.join('; ') : 'Needs concrete example and deeper reasoning'}

Ask a focused, conversational follow-up question on the SAME topic ("${topic}") that helps the candidate address the detected gap without sounding repetitive.
Return ONLY valid JSON:
{
  "questionText": "conversational follow-up question probing the gap",
  "topic": "${topic}",
  "difficulty": "${difficulty}",
  "rationale": "probing detected gap"
}`;
}

function buildReportPrompt({ candidateName, interviewType, difficulty, responses }) {
  const compactTurns = responses.map((r, i) => ({
    n: i + 1,
    topic: r.topic,
    isFollowUp: r.isFollowUp,
    question: r.questionText,
    answer: r.answer.slice(0, 400),
    evaluation: r.evaluation,
  }));

  return `Generate a comprehensive interview performance report for ${candidateName}.
Interview Type: ${interviewType} | Target Difficulty: ${difficulty}

Session Q&A and Evaluations:
${JSON.stringify(compactTurns)}

Return ONLY valid JSON matching this exact structure (scores 0-100):
{
  "overallScore": 0,
  "categoryScores": {
    "technical": 0,
    "communication": 0,
    "problemSolving": 0,
    "behavioral": 0
  },
  "strengths": ["specific strength observed"],
  "weaknesses": ["specific weakness observed"],
  "topicWiseFeedback": [
    { "topic": "string", "score": 0, "feedback": "1-2 sentence topic summary" }
  ],
  "recommendations": ["concrete actionable next step"],
  "suggestedTopicsToStudy": ["specific topic to review"]
}`;
}

// ---------------------------------------------------------------------------
// Ollama HTTP Communication & JSON Repair
// ---------------------------------------------------------------------------

async function callOllamaRaw(prompt, temperature = 0.2) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.LLM_TIMEOUT_MS);

  try {
    const response = await fetch(`${env.LLM_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: env.MODEL_NAME,
        stream: false,
        format: 'json',
        options: { temperature },
        messages: [
          {
            role: 'system',
            content: 'You are a precise AI assistant that responds ONLY with valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      if (response.status === 404) {
        throw new OllamaConnectionError(
          `Model "${env.MODEL_NAME}" was not found in Ollama. Run: ollama pull ${env.MODEL_NAME}`
        );
      }
      throw new OllamaConnectionError(`Ollama returned HTTP ${response.status}: ${errorText || response.statusText}`);
    }

    const data = await response.json();
    const content = data?.message?.content ?? data?.response ?? '';
    if (!content) {
      throw new InvalidLLMJsonError('Ollama returned an empty response.');
    }
    return content;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new OllamaConnectionError(
        `Local LLaMA timed out after ${env.LLM_TIMEOUT_MS / 1000}s. Ensure Ollama is responsive or increase LLM_TIMEOUT_MS.`
      );
    }
    if (err instanceof OllamaConnectionError || err instanceof InvalidLLMJsonError) {
      throw err;
    }
    throw new OllamaConnectionError(
      `Cannot connect to Ollama at ${env.LLM_URL}. Start Ollama ("ollama serve") and pull "${env.MODEL_NAME}".`
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Executes a prompt expecting JSON validated against a Zod schema.
 * If parsing or schema validation fails, retries ONCE with a repair prompt.
 */
async function callOllamaJson(prompt, schema, temperature = 0.2) {
  const rawFirst = await callOllamaRaw(prompt, temperature);

  try {
    const parsed = extractJsonFromText(rawFirst);
    return schema.parse(parsed);
  } catch (firstErr) {
    logger.warn(`LLM JSON validation failed on first attempt (${firstErr.message}). Retrying with repair prompt.`);

    const repairPrompt = `The previous output was invalid JSON or missed required fields (${firstErr.message}).
Fix and return ONLY valid JSON that satisfies the original instructions.

Broken output:
${rawFirst.slice(0, 3000)}`;

    const rawRetry = await callOllamaRaw(repairPrompt, 0.1);
    try {
      const parsedRetry = extractJsonFromText(rawRetry);
      return schema.parse(parsedRetry);
    } catch (secondErr) {
      throw new InvalidLLMJsonError(
        'The local LLaMA model produced invalid JSON even after retry.',
        { cause: secondErr.message }
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Optional Mock Fallback (only active when USE_MOCK_LLM=true in .env)
// ---------------------------------------------------------------------------

function mockExtractProfile(resumeText) {
  const lines = resumeText.split('\n').filter(Boolean);
  const nameGuess = lines[0] && lines[0].length < 45 ? lines[0].replace(/[^a-zA-Z\s.-]/g, '').trim() : 'Candidate';
  const knownLangs = ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'Go', 'SQL'].filter((s) =>
    new RegExp(`\\b${s.replace('+', '\\+')}\\b`, 'i').test(resumeText)
  );
  const knownFrameworks = ['React', 'Node.js', 'Express', 'Next.js', 'TailwindCSS', 'Django'].filter((s) =>
    new RegExp(`\\b${s.replace('.', '\\.')}\\b`, 'i').test(resumeText)
  );
  const knownTools = ['MongoDB', 'Docker', 'Git', 'Ollama', 'PostgreSQL', 'Redis'].filter((s) =>
    new RegExp(`\\b${s}\\b`, 'i').test(resumeText)
  );
  return {
    name: nameGuess || 'Candidate',
    education: ['B.Tech in Computer Science'],
    skills: {
      languages: knownLangs.length ? knownLangs : ['JavaScript', 'Python'],
      frameworks: knownFrameworks.length ? knownFrameworks : ['React', 'Express.js'],
      tools: knownTools.length ? knownTools : ['MongoDB', 'Git'],
      concepts: ['REST APIs', 'Data Structures', 'System Design'],
    },
    projects: [
      {
        title: 'Full-Stack Web Application',
        description: 'Built REST APIs and responsive UI based on uploaded resume context.',
        techStack: [...knownLangs, ...knownFrameworks].slice(0, 4),
      },
    ],
    experience: [
      {
        role: 'Software Engineering Intern',
        company: 'Tech Project Team',
        duration: '6 Months',
        responsibilities: ['Developed backend endpoints and frontend components'],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Public Service Functions
// ---------------------------------------------------------------------------

export async function checkOllamaHealth() {
  if (env.USE_MOCK_LLM) {
    return { available: true, mode: 'mock', model: env.MODEL_NAME, url: env.LLM_URL };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${env.LLM_URL}/api/tags`, { signal: controller.signal });
    if (!res.ok) {
      return { available: false, mode: 'ollama', model: env.MODEL_NAME, url: env.LLM_URL, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    const models = Array.isArray(data?.models) ? data.models.map((m) => m.name) : [];
    const hasModel = models.some((m) => m === env.MODEL_NAME || m.startsWith(`${env.MODEL_NAME}:`));
    return {
      available: true,
      mode: 'ollama',
      model: env.MODEL_NAME,
      modelInstalled: hasModel,
      installedModels: models,
      url: env.LLM_URL,
    };
  } catch (err) {
    return {
      available: false,
      mode: 'ollama',
      model: env.MODEL_NAME,
      url: env.LLM_URL,
      error: err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function extractResumeProfile(resumeText) {
  if (env.USE_MOCK_LLM) {
    return ResumeProfileSchema.parse(mockExtractProfile(resumeText));
  }
  return callOllamaJson(buildProfilePrompt(resumeText), ResumeProfileSchema, 0.2);
}

export async function generateInterviewQuestion(params) {
  if (env.USE_MOCK_LLM) {
    const projectTitle = params.profile?.projects?.[0]?.title || 'your main software project';
    const primarySkill = params.profile?.skills?.languages?.[0] || params.profile?.skills?.frameworks?.[0] || 'JavaScript';
    const pool = [
      {
        questionText: `Looking at your project "${projectTitle}", how did you structure the backend and data flow using ${primarySkill}?`,
        topic: `${primarySkill} Architecture`,
        difficulty: params.difficulty,
        rationale: 'Explores candidate project architecture.',
      },
      {
        questionText: `In ${primarySkill}, how do you handle asynchronous errors, timeouts, and edge cases in production APIs?`,
        topic: 'Error Handling & Async',
        difficulty: params.difficulty,
        rationale: 'Tests core language reliability concepts.',
      },
      {
        questionText: 'Tell me about a challenging bug or technical disagreement you faced in a project and how you resolved it.',
        topic: 'Problem Solving & Teamwork',
        difficulty: params.difficulty,
        rationale: 'Behavioral ownership check.',
      },
    ];
    const pick = pool[(params.mainQuestionNumber - 1) % pool.length];
    return GeneratedQuestionSchema.parse(pick);
  }

  return callOllamaJson(buildQuestionPrompt(params), GeneratedQuestionSchema, 0.7);
}

export async function evaluateCandidateAnswer(params) {
  if (env.USE_MOCK_LLM) {
    const words = (params.answer || '').trim().split(/\s+/).filter(Boolean).length;
    if (words < 10) {
      return AnswerEvaluationSchema.parse({
        completenessScore: 3,
        technicalDepthScore: 3,
        clarityScore: 4,
        gaps: ['Missing concrete technical details and examples'],
        strengths: ['Direct response'],
        verdict: 'weak',
        feedback: 'Answer is too brief; explain the underlying mechanism and trade-offs.',
      });
    }
    if (words < 25) {
      return AnswerEvaluationSchema.parse({
        completenessScore: 6,
        technicalDepthScore: 6,
        clarityScore: 7,
        gaps: ['Could elaborate on edge cases or performance trade-offs'],
        strengths: ['Covers the main idea clearly'],
        verdict: 'average',
        feedback: 'Good baseline explanation; adding concrete edge cases would strengthen it.',
      });
    }
    return AnswerEvaluationSchema.parse({
      completenessScore: 9,
      technicalDepthScore: 8,
      clarityScore: 9,
      gaps: [],
      strengths: ['Clear structure', 'Solid technical reasoning'],
      verdict: 'good',
      feedback: 'Strong, well-structured answer covering core concepts.',
    });
  }

  return callOllamaJson(buildEvaluationPrompt(params), AnswerEvaluationSchema, 0.2);
}

export async function generateFollowUpQuestion(params) {
  if (env.USE_MOCK_LLM) {
    const gap = params.gaps?.[0] || 'concrete implementation trade-offs';
    return GeneratedQuestionSchema.parse({
      questionText: `You mentioned a high-level view on ${params.topic}, could you dig deeper into ${gap}?`,
      topic: params.topic,
      difficulty: params.difficulty,
      rationale: 'Probing detected gap.',
    });
  }

  return callOllamaJson(buildFollowUpPrompt(params), GeneratedQuestionSchema, 0.6);
}

export async function generatePerformanceReport(params) {
  if (env.USE_MOCK_LLM) {
    const evals = params.responses.map((r) => r.evaluation).filter(Boolean);
    const avg10 = evals.length
      ? evals.reduce((acc, e) => acc + (e.completenessScore + e.technicalDepthScore + e.clarityScore) / 3, 0) / evals.length
      : 6;
    const overallScore = Math.round(avg10 * 10);
    return FinalReportSchema.parse({
      overallScore,
      categoryScores: {
        technical: overallScore,
        communication: Math.min(100, overallScore + 5),
        problemSolving: overallScore,
        behavioral: Math.max(50, overallScore - 2),
      },
      strengths: ['Consistent communication and willingness to engage with follow-up probes.'],
      weaknesses: ['Include more concrete metrics, edge cases, and failure-handling details.'],
      topicWiseFeedback: params.responses.slice(0, 4).map((r) => ({
        topic: r.topic,
        score: r.evaluation ? Math.round(((r.evaluation.completenessScore + r.evaluation.technicalDepthScore) / 2) * 10) : 65,
        feedback: r.evaluation?.feedback || 'Covered baseline concepts.',
      })),
      recommendations: ['Practice explaining architecture trade-offs step by step using concrete examples from your projects.'],
      suggestedTopicsToStudy: ['System Design Trade-offs', 'Error Handling & Edge Cases', 'Database Indexing'],
    });
  }

  return callOllamaJson(buildReportPrompt(params), FinalReportSchema, 0.3);
}
