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
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  targetDurationMinutes: number;
  status: InterviewLifecycleStatus;
  currentTurnSequence: number;
  maxTurns: number;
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
  public difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  public targetDurationMinutes: number;
  public status: InterviewLifecycleStatus;
  public currentTurnSequence: number;
  public maxTurns: number;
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
      topicCoverage: this.topicCoverage,
      learningObjectives: this.learningObjectives,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      createdAt: this.createdAt,
    };
  }
}
