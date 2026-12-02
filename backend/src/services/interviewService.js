import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { CandidateModel } from '../models/Candidate.js';
import { SessionModel } from '../models/Session.js';
import { ResponseModel } from '../models/Response.js';
import { ReportModel } from '../models/Report.js';
import {
  generateInterviewQuestion,
  evaluateCandidateAnswer,
  generateFollowUpQuestion,
} from './llmService.js';
import { generateAndSaveReport } from './reportService.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

function nextDifficultyStep(current) {
  if (current === 'easy') return 'medium';
  if (current === 'medium') return 'hard';
  return 'hard';
}

function buildProfileSummary(profile) {
  const langs = profile?.skills?.languages?.join(', ') || '';
  const frameworks = profile?.skills?.frameworks?.join(', ') || '';
  const projects = (profile?.projects || []).map((p) => p.title).join(', ');
  return `Skills: ${[langs, frameworks].filter(Boolean).join(', ')}. Projects: ${projects || 'None listed'}.`;
}

/**
 * Starts a new adaptive interview session and asks the first personalized question.
 */
export async function startInterview({
  candidateId,
  interviewType = 'mixed',
  difficulty = 'medium',
  maxQuestions = env.MAX_MAIN_QUESTIONS,
}) {
  const candidate = await CandidateModel.findById(candidateId);
  if (!candidate) {
    throw new NotFoundError('Candidate profile not found. Please upload a resume first.');
  }

  const safeMaxQuestions = Math.min(Math.max(Number(maxQuestions) || env.MAX_MAIN_QUESTIONS, 3), 15);
  const sessionId = `sess_${uuidv4().replace(/-/g, '').slice(0, 12)}`;

  // Generate personalized opening question from candidate profile
  const firstQuestion = await generateInterviewQuestion({
    profile: candidate.profile,
    interviewType,
    difficulty,
    history: [],
    askedTopics: [],
    mainQuestionNumber: 1,
    maxQuestions: safeMaxQuestions,
  });

  const session = await SessionModel.create({
    sessionId,
    candidateId: candidate.candidateId,
    candidateName: candidate.name,
    interviewType,
    difficulty,
    currentDifficulty: difficulty,
    maxQuestions: safeMaxQuestions,
    mainQuestionsAsked: 1,
    currentTopic: firstQuestion.topic,
    followUpsOnCurrentTopic: 0,
    askedTopics: [firstQuestion.topic],
    status: 'in_progress',
    startTime: new Date(),
  });

  const responseRecord = await ResponseModel.create({
    responseId: `resp_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
    sessionId,
    questionNumber: 1,
    questionText: firstQuestion.questionText,
    topic: firstQuestion.topic,
    difficulty: firstQuestion.difficulty || difficulty,
    answer: '',
    evaluation: null,
    isFollowUp: false,
    timestamp: new Date(),
  });

  logger.info(`Started interview session ${sessionId} (${interviewType}, ${difficulty})`);

  return {
    session,
    currentQuestion: responseRecord,
    progress: {
      mainQuestion: 1,
      maxQuestions: safeMaxQuestions,
      isFollowUp: false,
    },
  };
}

/**
 * Saves candidate answer, evaluates via LLaMA, and applies adaptive branching:
 * - weak (< 2 follow-ups): targeted follow-up probing the detected gap
 * - average (0 follow-ups): one light follow-up on the same topic
 * - good (or follow-up limit reached): move to a new topic & optionally increase difficulty
 */
export async function submitAnswer({ sessionId, answer }) {
  if (!answer || !answer.trim()) {
    throw new ValidationError('Answer text cannot be empty.');
  }

  const session = await SessionModel.findById(sessionId);
  if (!session) {
    throw new NotFoundError('Interview session not found.');
  }
  if (session.status !== 'in_progress') {
    throw new ValidationError('This interview session has already ended.');
  }

  const candidate = await CandidateModel.findById(session.candidateId);
  if (!candidate) {
    throw new NotFoundError('Candidate profile for this session not found.');
  }

  const history = await ResponseModel.findBySessionId(sessionId);
  const activeQuestion = [...history].reverse().find((r) => !r.answer || r.answer.trim() === '');

  if (!activeQuestion) {
    throw new ValidationError('No pending question found in this session.');
  }

  // 1. Evaluate the candidate's answer with strict JSON rubric
  const evaluation = await evaluateCandidateAnswer({
    questionText: activeQuestion.questionText,
    topic: activeQuestion.topic,
    difficulty: activeQuestion.difficulty || session.currentDifficulty,
    answer: answer.trim(),
    profileSummary: buildProfileSummary(candidate.profile),
  });

  // Persist answer + evaluation on the active response row
  const updatedResponse = await ResponseModel.updateAnswerAndEvaluation(
    activeQuestion.responseId,
    answer.trim(),
    evaluation
  );

  const updatedHistory = history.map((item) =>
    item.responseId === activeQuestion.responseId ? updatedResponse : item
  );

  // 2. Adaptive decision engine
  const canProbeWeak = evaluation.verdict === 'weak' && session.followUpsOnCurrentTopic < 2;
  const canProbeAverage = evaluation.verdict === 'average' && session.followUpsOnCurrentTopic === 0;

  if (canProbeWeak || canProbeAverage) {
    const nextFollowUpNumber = session.followUpsOnCurrentTopic + 1;
    const followUp = await generateFollowUpQuestion({
      originalQuestion: activeQuestion.questionText,
      topic: activeQuestion.topic,
      candidateAnswer: answer.trim(),
      gaps: evaluation.gaps,
      difficulty: session.currentDifficulty,
      interviewType: session.interviewType,
      followUpNumber: nextFollowUpNumber,
    });

    const updatedSession = await SessionModel.update(sessionId, {
      followUpsOnCurrentTopic: nextFollowUpNumber,
    });

    const nextResponse = await ResponseModel.create({
      responseId: `resp_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      sessionId,
      questionNumber: updatedHistory.length + 1,
      questionText: followUp.questionText,
      topic: activeQuestion.topic,
      difficulty: session.currentDifficulty,
      answer: '',
      evaluation: null,
      isFollowUp: true,
      timestamp: new Date(),
    });

    return {
      isComplete: false,
      evaluation,
      nextQuestion: nextResponse,
      session: updatedSession,
      progress: {
        mainQuestion: updatedSession.mainQuestionsAsked,
        maxQuestions: updatedSession.maxQuestions,
        isFollowUp: true,
      },
    };
  }

  // 3. Moving on from current topic: check if we have reached maxQuestions (N)
  if (session.mainQuestionsAsked >= session.maxQuestions) {
    const completedSession = await SessionModel.update(sessionId, {
      status: 'completed',
      endTime: new Date(),
    });
    const report = await generateAndSaveReport(sessionId);

    return {
      isComplete: true,
      evaluation,
      nextQuestion: null,
      session: completedSession,
      report,
    };
  }

  // 4. Advance to next main topic; optionally step up difficulty after a "good" verdict
  const nextDifficulty =
    evaluation.verdict === 'good'
      ? nextDifficultyStep(session.currentDifficulty)
      : session.currentDifficulty;
  const nextMainNumber = session.mainQuestionsAsked + 1;

  const nextQuestion = await generateInterviewQuestion({
    profile: candidate.profile,
    interviewType: session.interviewType,
    difficulty: nextDifficulty,
    history: updatedHistory,
    askedTopics: session.askedTopics || [],
    mainQuestionNumber: nextMainNumber,
    maxQuestions: session.maxQuestions,
  });

  const updatedTopics = Array.from(new Set([...(session.askedTopics || []), nextQuestion.topic]));
  const updatedSession = await SessionModel.update(sessionId, {
    mainQuestionsAsked: nextMainNumber,
    currentTopic: nextQuestion.topic,
    currentDifficulty: nextDifficulty,
    followUpsOnCurrentTopic: 0,
    askedTopics: updatedTopics,
  });

  const nextResponse = await ResponseModel.create({
    responseId: `resp_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
    sessionId,
    questionNumber: updatedHistory.length + 1,
    questionText: nextQuestion.questionText,
    topic: nextQuestion.topic,
    difficulty: nextQuestion.difficulty || nextDifficulty,
    answer: '',
    evaluation: null,
    isFollowUp: false,
    timestamp: new Date(),
  });

  return {
    isComplete: false,
    evaluation,
    nextQuestion: nextResponse,
    session: updatedSession,
    progress: {
      mainQuestion: nextMainNumber,
      maxQuestions: updatedSession.maxQuestions,
      isFollowUp: false,
    },
  };
}

/**
 * Ends an active interview early (or idempotently) and generates the performance report.
 */
export async function endInterview(sessionId) {
  const session = await SessionModel.findById(sessionId);
  if (!session) {
    throw new NotFoundError('Interview session not found.');
  }

  const updatedSession =
    session.status === 'completed'
      ? session
      : await SessionModel.update(sessionId, {
          status: 'completed',
          endTime: new Date(),
        });

  const report = await generateAndSaveReport(sessionId);
  return { session: updatedSession, report };
}

/**
 * Lists all past sessions enriched with their report summary (for Past Sessions tracking).
 */
export async function listSessions() {
  const [sessions, reports] = await Promise.all([SessionModel.findAll(), ReportModel.findAll()]);
  const reportBySession = new Map(reports.map((r) => [r.sessionId, r]));

  return sessions.map((s) => {
    const rep = reportBySession.get(s.sessionId);
    return {
      ...s,
      overallScore: rep ? rep.overallScore : null,
      hasReport: Boolean(rep),
    };
  });
}

export async function getSessionDetails(sessionId) {
  const session = await SessionModel.findById(sessionId);
  if (!session) {
    throw new NotFoundError('Interview session not found.');
  }
  const responses = await ResponseModel.findBySessionId(sessionId);
  const report = await ReportModel.findBySessionId(sessionId);
  const candidate = await CandidateModel.findById(session.candidateId);

  return { session, responses, report, candidate };
}
