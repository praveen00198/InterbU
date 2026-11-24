import { v4 as uuidv4 } from 'uuid';
import { ICodeSubmissionRepository, CodeSubmission } from '../domain/CodeSubmission.js';
import { ISandboxRunner, TestCaseInput, SandboxExecutionResponse } from '../../sandbox-execution/domain/ISandboxRunner.js';

export interface ExecuteCodeDTO {
  userId: string;
  sessionId?: string;
  turnId?: string;
  language: 'typescript' | 'javascript' | 'python';
  sourceCode: string;
  testCases?: TestCaseInput[];
}

export class CodingAssessmentService {
  constructor(
    private submissionRepo: ICodeSubmissionRepository,
    private sandboxRunner: ISandboxRunner
  ) {}

  async executeAndRecord(dto: ExecuteCodeDTO): Promise<SandboxExecutionResponse & { submissionId: string }> {
    const execResult = await this.sandboxRunner.execute({
      language: dto.language,
      sourceCode: dto.sourceCode,
      testCases: dto.testCases,
    });

    let status: 'passed' | 'failed' | 'timeout' | 'error' = 'passed';
    if (execResult.timedOut) {
      status = 'timeout';
    } else if (execResult.exitCode !== 0) {
      status = 'error';
    } else if (!execResult.passed) {
      status = 'failed';
    }

    const submissionId = `sub_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
    const submission = new CodeSubmission({
      id: submissionId,
      sessionId: dto.sessionId,
      turnId: dto.turnId,
      userId: dto.userId,
      language: dto.language,
      sourceCode: dto.sourceCode,
      status,
      executionDurationMs: execResult.durationMs,
      stdout: execResult.stdout,
      stderr: execResult.stderr,
      createdAt: new Date(),
    });

    await this.submissionRepo.create(submission);

    return {
      ...execResult,
      submissionId,
    };
  }
}
