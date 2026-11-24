export interface TestCaseInput {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
}

export interface TestCaseResult {
  testCaseId: string;
  name: string;
  passed: boolean;
  actualOutput: string;
  expectedOutput: string;
  durationMs: number;
  error?: string;
}

export interface SandboxExecutionRequest {
  language: 'javascript' | 'typescript' | 'python';
  sourceCode: string;
  testCases?: TestCaseInput[];
  timeoutMs?: number;
}

export interface SandboxExecutionResponse {
  passed: boolean;
  exitCode: number;
  durationMs: number;
  stdout: string;
  stderr: string;
  testResults: TestCaseResult[];
  timedOut: boolean;
}

export interface ISandboxRunner {
  execute(request: SandboxExecutionRequest): Promise<SandboxExecutionResponse>;
}
