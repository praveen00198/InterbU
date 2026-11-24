export interface CodeSubmissionProps {
  id: string;
  sessionId?: string;
  turnId?: string;
  userId: string;
  language: 'typescript' | 'javascript' | 'python';
  sourceCode: string;
  status: 'passed' | 'failed' | 'timeout' | 'error';
  executionDurationMs: number;
  stdout: string;
  stderr: string;
  createdAt: Date;
}

export class CodeSubmission {
  public readonly id: string;
  public readonly sessionId?: string;
  public readonly turnId?: string;
  public readonly userId: string;
  public readonly language: 'typescript' | 'javascript' | 'python';
  public readonly sourceCode: string;
  public readonly status: 'passed' | 'failed' | 'timeout' | 'error';
  public readonly executionDurationMs: number;
  public readonly stdout: string;
  public readonly stderr: string;
  public readonly createdAt: Date;

  constructor(props: CodeSubmissionProps) {
    this.id = props.id;
    this.sessionId = props.sessionId;
    this.turnId = props.turnId;
    this.userId = props.userId;
    this.language = props.language;
    this.sourceCode = props.sourceCode;
    this.status = props.status;
    this.executionDurationMs = props.executionDurationMs;
    this.stdout = props.stdout;
    this.stderr = props.stderr;
    this.createdAt = props.createdAt;
  }

  public toJSON() {
    return {
      id: this.id,
      sessionId: this.sessionId,
      turnId: this.turnId,
      userId: this.userId,
      language: this.language,
      status: this.status,
      executionDurationMs: this.executionDurationMs,
      stdout: this.stdout,
      stderr: this.stderr,
      createdAt: this.createdAt,
    };
  }
}

export interface ICodeSubmissionRepository {
  findById(id: string): Promise<CodeSubmission | null>;
  findBySessionId(sessionId: string): Promise<CodeSubmission[]>;
  create(submission: CodeSubmission): Promise<CodeSubmission>;
}
