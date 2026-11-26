import { InterviewDifficulty } from '../../ai-orchestration/domain/IAIProvider.js';

export type InterviewLifecycleStatus =
  | 'created'
  | 'preparing'
  | 'ready'
  | 'in_progress'
  | 'paused'
  | 'paused_safety'
  | 'completed'
  | 'evaluating'
  | 'report_generated'
  | 'abandoned';

export interface TopicCoverageItem {
  topic: string;
  targetQuestions: number;
  askedQuestions: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface InterviewSessionProps {
  id: string;
  userId: string;
  sessionSource: 'direct' | 'platform_a';
  interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  targetRole: string;
  difficulty: InterviewDifficulty;
  targetDurationMinutes: number;
  status: InterviewLifecycleStatus;
  currentTurnSequence: number;
  maxTurns: number;
  mainQuestionCount?: number;
  maxMainQuestions?: number;
  currentTopic?: string;
  followUpCountForCurrentTopic?: number;
  askedTopics?: string[];
  resumeId?: string;
  resumeSnapshot?: Record<string, unknown>;
  learningContextId?: string;
  learningObjectives?: string[];
  topicCoverage: TopicCoverageItem[];
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export class InterviewSession {
  public readonly id: string;
  public readonly userId: string;
  public readonly sessionSource: 'direct' | 'platform_a';
  public readonly interviewMode: 'technical' | 'behavioral' | 'mixed' | 'module_based';
  public persona: 'professional' | 'friendly' | 'challenging' | 'strict';
  public targetRole: string;
  public difficulty: InterviewDifficulty;
  public targetDurationMinutes: number;
  public status: InterviewLifecycleStatus;
  public currentTurnSequence: number;
  public maxTurns: number;
  public mainQuestionCount: number;
  public maxMainQuestions: number;
  public currentTopic: string;
  public followUpCountForCurrentTopic: number;
  public askedTopics: string[];
  public resumeId?: string;
  public resumeSnapshot?: Record<string, unknown>;
  public learningContextId?: string;
  public learningObjectives?: string[];
  public topicCoverage: TopicCoverageItem[];
  public startedAt?: Date;
  public completedAt?: Date;
  public readonly createdAt: Date;
  public updatedAt: Date;
  public version: number;

  constructor(props: InterviewSessionProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.sessionSource = props.sessionSource;
    this.interviewMode = props.interviewMode;
    this.persona = props.persona;
    this.targetRole = props.targetRole;
    this.difficulty = props.difficulty;
    this.targetDurationMinutes = props.targetDurationMinutes;
    this.status = props.status;
    this.currentTurnSequence = props.currentTurnSequence;
    this.maxTurns = props.maxTurns;
    this.mainQuestionCount = props.mainQuestionCount ?? 0;
    this.maxMainQuestions = props.maxMainQuestions ?? 8;
    this.currentTopic = props.currentTopic ?? '';
    this.followUpCountForCurrentTopic = props.followUpCountForCurrentTopic ?? 0;
    this.askedTopics = props.askedTopics ?? [];
    this.resumeId = props.resumeId;
    this.resumeSnapshot = props.resumeSnapshot;
    this.learningContextId = props.learningContextId;
    this.learningObjectives = props.learningObjectives;
    this.topicCoverage = props.topicCoverage;
    this.startedAt = props.startedAt;
    this.completedAt = props.completedAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.version = props.version;
  }

  public canTransitionTo(newStatus: InterviewLifecycleStatus): boolean {
    const validTransitions: Record<InterviewLifecycleStatus, InterviewLifecycleStatus[]> = {
      created: ['preparing', 'ready', 'in_progress', 'abandoned'],
      preparing: ['ready', 'in_progress', 'abandoned'],
      ready: ['in_progress', 'abandoned'],
      in_progress: ['paused', 'paused_safety', 'completed', 'evaluating', 'report_generated', 'abandoned'],
      paused: ['in_progress', 'abandoned', 'completed'],
      paused_safety: ['abandoned', 'completed', 'report_generated'],
      completed: ['evaluating', 'report_generated'],
      evaluating: ['report_generated'],
      report_generated: [],
      abandoned: [],
    };

    return validTransitions[this.status]?.includes(newStatus) ?? false;
  }

  public transition(newStatus: InterviewLifecycleStatus) {
    if (!this.canTransitionTo(newStatus)) {
      throw new Error(`Invalid lifecycle transition from ${this.status} to ${newStatus}`);
    }
    this.status = newStatus;
    this.updatedAt = new Date();
    this.version += 1;
    if (newStatus === 'in_progress' && !this.startedAt) {
      this.startedAt = new Date();
    }
    if (newStatus === 'completed' || newStatus === 'report_generated') {
      this.completedAt = new Date();
    }
  }

  public toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      sessionSource: this.sessionSource,
      interviewMode: this.interviewMode,
      persona: this.persona,
      targetRole: this.targetRole,
      difficulty: this.difficulty,
      targetDurationMinutes: this.targetDurationMinutes,
      status: this.status,
      currentTurnSequence: this.currentTurnSequence,
      maxTurns: this.maxTurns,
      mainQuestionCount: this.mainQuestionCount,
      maxMainQuestions: this.maxMainQuestions,
      currentTopic: this.currentTopic,
      followUpCountForCurrentTopic: this.followUpCountForCurrentTopic,
      askedTopics: this.askedTopics,
      resumeId: this.resumeId,
      topicCoverage: this.topicCoverage,
      learningObjectives: this.learningObjectives,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      createdAt: this.createdAt,
    };
  }
}
