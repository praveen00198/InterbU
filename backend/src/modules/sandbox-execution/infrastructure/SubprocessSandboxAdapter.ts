import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid';
import {
  ISandboxRunner,
  SandboxExecutionRequest,
  SandboxExecutionResponse,
  TestCaseResult,
} from '../domain/ISandboxRunner.js';
import { logger } from '../../../shared/utilities/logger.js';

export class SubprocessSandboxAdapter implements ISandboxRunner {
  private defaultTimeoutMs = 5000;
  private maxBufferBytes = 64 * 1024; // 64 KB

  async execute(request: SandboxExecutionRequest): Promise<SandboxExecutionResponse> {
    const timeoutMs = request.timeoutMs || this.defaultTimeoutMs;
    const scratchDir = path.join(os.tmpdir(), `interviewai_sandbox_${uuidv4().slice(0, 12)}`);

    fs.mkdirSync(scratchDir, { recursive: true });

    let fileName = 'solution.js';
    let runnerCmd = 'node';
    let runnerArgs: string[] = [];

    // Pre-execution security sanitization: comprehensive sandbox safety checks
    const prohibitedPatterns = [
      /require\s*\(/i,
      /import\s*\(/i,
      /import\s+.*from/i,
      /eval\s*\(/i,
      /Function\s*\(/i,
      /\bchild_process\b/i,
      /\bfs\b/i,
      /\bnet\b/i,
      /\bhttp\b/i,
      /\bhttps\b/i,
      /\btls\b/i,
      /\bdgram\b/i,
      /\bcluster\b/i,
      /\bvm\b/i,
      /\bprocess\s*[\.\[]/i,
      /__proto__/i,
      /constructor\s*[\.\[]/i,
      /__import__/i,
      /import\s+os\b/i,
      /import\s+sys\b/i,
      /import\s+subprocess\b/i,
      /import\s+socket\b/i,
      /import\s+shutil\b/i,
      /\bopen\s*\(/i,
    ];

    for (const pattern of prohibitedPatterns) {
      if (pattern.test(request.sourceCode)) {
        fs.rmSync(scratchDir, { recursive: true, force: true });
        return {
          passed: false,
          exitCode: 1,
          durationMs: 0,
          stdout: '',
          stderr: 'Security Exception: Code violates sandbox security policy (restricted modules, globals, or dynamic execution).',
          testResults: [],
          timedOut: false,
        };
      }
    }

    if (request.language === 'python') {
      fileName = 'solution.py';
      runnerCmd = 'python';
      runnerArgs = [fileName];
    } else {
      // JavaScript / TypeScript (run via Node with strict resource ceilings)
      fileName = 'solution.js';
      runnerCmd = 'node';
      runnerArgs = [
        '--max-old-space-size=128',
        '--disallow-code-generation-from-strings',
        fileName,
      ];
    }

    // Wrap with test harness if test cases provided
    let executableCode = request.sourceCode;
    const testCases = request.testCases || [];

    if (testCases.length > 0 && request.language !== 'python') {
      const harnessScript = `
${request.sourceCode}

const testCases = ${JSON.stringify(testCases)};
const results = [];

for (const tc of testCases) {
  const start = Date.now();
  let passed = false;
  let actualOutput = '';
  let errorMsg = null;
  try {
    let inputVal = tc.input;
    try { inputVal = JSON.parse(tc.input); } catch(e) {}
    
    // Call solve or main function if defined
    let out = typeof solve === 'function' ? solve(inputVal) : undefined;
    actualOutput = typeof out === 'object' ? JSON.stringify(out) : String(out);
    passed = actualOutput.trim() === tc.expectedOutput.trim();
  } catch (err) {
    errorMsg = err.message || String(err);
  }
  results.push({
    testCaseId: tc.id,
    name: tc.name,
    passed,
    actualOutput,
    expectedOutput: tc.expectedOutput,
    durationMs: Date.now() - start,
    error: errorMsg
  });
}
console.log('__TEST_RESULTS_START__' + JSON.stringify(results) + '__TEST_RESULTS_END__');
`;
      executableCode = harnessScript;
    }

    if (request.language !== 'python') {
      const safetyPrologue = `
(function() {
  try {
    delete globalThis.process.mainModule;
    delete globalThis.process.binding;
    delete globalThis.process.dlopen;
  } catch(e) {}
})();
`;
      executableCode = safetyPrologue + executableCode;
    }

    const filePath = path.join(scratchDir, fileName);
    fs.writeFileSync(filePath, executableCode, 'utf8');

    const startTime = Date.now();

    return new Promise<SandboxExecutionResponse>((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      // Spawn child process with sanitized environment (zero process.env leak)
      const child = spawn(runnerCmd, runnerArgs, {
        cwd: scratchDir,
        env: {
          PATH: process.env.PATH || '',
          NODE_ENV: 'test',
        },
        timeout: timeoutMs,
      });

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, timeoutMs);

      child.stdout.on('data', (data) => {
        if (stdout.length < this.maxBufferBytes) {
          stdout += data.toString();
        }
      });

      child.stderr.on('data', (data) => {
        if (stderr.length < this.maxBufferBytes) {
          stderr += data.toString();
        }
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        const durationMs = Date.now() - startTime;

        // Clean up ephemeral directory immediately
        try {
          fs.rmSync(scratchDir, { recursive: true, force: true });
        } catch (cleanupErr) {
          logger.warn('Failed to clean scratch directory', { data: { scratchDir } });
        }

        // Parse test case outputs if harness was used
        let testResults: TestCaseResult[] = [];
        let cleanStdout = stdout;

        const harnessMatch = stdout.match(/__TEST_RESULTS_START__(.*?)__TEST_RESULTS_END__/);
        if (harnessMatch) {
          try {
            testResults = JSON.parse(harnessMatch[1]);
            cleanStdout = stdout.replace(/__TEST_RESULTS_START__.*?__TEST_RESULTS_END__/, '').trim();
          } catch {
            // Ignored
          }
        }

        const allPassed =
          testCases.length > 0
            ? testResults.length > 0 && testResults.every((r) => r.passed)
            : code === 0 && !timedOut;

        resolve({
          passed: allPassed,
          exitCode: code ?? (timedOut ? 124 : 1),
          durationMs,
          stdout: cleanStdout,
          stderr: timedOut ? `Execution timed out after ${timeoutMs}ms.` : stderr,
          testResults,
          timedOut,
        });
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        try {
          fs.rmSync(scratchDir, { recursive: true, force: true });
        } catch {}
        resolve({
          passed: false,
          exitCode: 1,
          durationMs: Date.now() - startTime,
          stdout: '',
          stderr: `Process spawn error: ${err.message}`,
          testResults: [],
          timedOut: false,
        });
      });
    });
  }
}
