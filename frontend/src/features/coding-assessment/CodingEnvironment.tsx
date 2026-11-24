import React, { useState } from 'react';
import { api } from '../../services/api/client.js';
import { Button } from '../../components/ui/Button.js';
import { Badge } from '../../components/ui/Badge.js';
import {
  Play,
  Terminal,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  AlertTriangle,
} from 'lucide-react';

export interface CodingEnvironmentProps {
  sessionId?: string;
  turnId?: string;
  initialProblemDescription?: string;
  onSubmitCode?: (code: string, executionSummary: string) => void;
}

export const CodingEnvironment: React.FC<CodingEnvironmentProps> = ({
  sessionId,
  turnId,
  initialProblemDescription = 'Write an algorithm to solve the problem described by the interviewer.',
  onSubmitCode,
}) => {
  const [language, setLanguage] = useState<'typescript' | 'javascript' | 'python'>('javascript');
  const [sourceCode, setSourceCode] = useState(`// Solve the algorithm problem below
function solve(input) {
  // Your implementation here
  return input;
}
`);
  const [isRunning, setIsRunning] = useState(false);
  const [outputTab, setOutputTab] = useState<'tests' | 'console'>('tests');
  const [executionResult, setExecutionResult] = useState<{
    passed: boolean;
    exitCode: number;
    durationMs: number;
    stdout: string;
    stderr: string;
    testResults: Array<{
      testCaseId: string;
      name: string;
      passed: boolean;
      actualOutput: string;
      expectedOutput: string;
    }>;
    timedOut: boolean;
  } | null>(null);

  const handleLanguageChange = (newLang: 'typescript' | 'javascript' | 'python') => {
    setLanguage(newLang);
    if (newLang === 'python') {
      setSourceCode(`# Python Solution
def solve(input_val):
    # Your implementation here
    return input_val
`);
    } else {
      setSourceCode(`// ${newLang.toUpperCase()} Solution
function solve(input) {
  // Your implementation here
  return input;
}
`);
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    try {
      const res = await api.executeCode({
        language,
        sourceCode,
        testCases: [
          { id: '1', name: 'Sample Test Case 1', input: '"test"', expectedOutput: '"test"' },
        ],
      });
      setExecutionResult(res);
      setOutputTab(res.testResults.length > 0 ? 'tests' : 'console');
    } catch (err: any) {
      setExecutionResult({
        passed: false,
        exitCode: 1,
        durationMs: 0,
        stdout: '',
        stderr: err.message || 'Execution failed',
        testResults: [],
        timedOut: false,
      });
      setOutputTab('console');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitSolution = () => {
    if (onSubmitCode) {
      const summary = executionResult
        ? `[Sandbox Execution]: ${executionResult.passed ? 'All tests passed' : 'Tests failed or runtime error'} in ${executionResult.durationMs}ms.`
        : '[Code Submitted without Sandbox Test Run]';
      onSubmitCode(sourceCode, summary);
    }
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between border-b border-border bg-slate-900 text-white px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold text-xs">
            <Terminal className="w-4 h-4 text-accent" />
            <span>Isolated Code Sandbox</span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          {/* Language Selector */}
          <div className="flex rounded-md bg-slate-800 p-0.5 text-xs">
            {(['javascript', 'typescript', 'python'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                className={`px-2.5 py-1 rounded text-xs capitalize transition-colors cursor-pointer ${
                  language === lang
                    ? 'bg-primary text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
            onClick={handleRunCode}
            isLoading={isRunning}
          >
            <Play className="w-3.5 h-3.5 mr-1 fill-current" />
            Run Sandbox
          </Button>

          {onSubmitCode && (
            <Button
              size="sm"
              variant="primary"
              className="text-xs h-8"
              onClick={handleSubmitSolution}
            >
              <Send className="w-3.5 h-3.5 mr-1" />
              Submit to AI
            </Button>
          )}
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 min-h-[280px] bg-slate-950 text-slate-100 p-4 font-mono text-xs sm:text-sm overflow-auto">
        <textarea
          value={sourceCode}
          onChange={(e) => setSourceCode(e.target.value)}
          spellCheck={false}
          className="w-full h-full bg-transparent resize-none border-0 outline-none text-slate-100 placeholder-slate-600 leading-relaxed font-mono"
          placeholder="// Type your algorithm solution here..."
        />
      </div>

      {/* Bottom Output Panel */}
      <div className="border-t border-border bg-card flex flex-col h-48">
        <div className="flex items-center justify-between border-b border-border px-4 py-2 bg-muted/30 text-xs">
          <div className="flex gap-2">
            <button
              onClick={() => setOutputTab('tests')}
              className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                outputTab === 'tests'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Test Results
            </button>
            <button
              onClick={() => setOutputTab('console')}
              className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                outputTab === 'console'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Console Output
            </button>
          </div>

          {executionResult && (
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                {executionResult.durationMs}ms
              </span>
              <Badge variant={executionResult.passed ? 'success' : 'destructive'}>
                {executionResult.passed ? 'PASSED' : executionResult.timedOut ? 'TIMED OUT' : 'FAILED'}
              </Badge>
            </div>
          )}
        </div>

        <div className="p-4 overflow-y-auto flex-1 font-mono text-xs bg-slate-50">
          {!executionResult ? (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              Click &quot;Run Sandbox&quot; to execute your code against test cases.
            </div>
          ) : outputTab === 'tests' ? (
            <div className="space-y-2">
              {executionResult.testResults.length === 0 ? (
                <div className="text-muted-foreground">No test cases executed. Inspect console for stdout/stderr.</div>
              ) : (
                executionResult.testResults.map((tc, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                      tc.passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {tc.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-destructive shrink-0" />
                      )}
                      <span className="font-semibold">{tc.name}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Expected: <code className="bg-white/80 px-1 py-0.5 rounded">{tc.expectedOutput}</code> | Actual: <code className="bg-white/80 px-1 py-0.5 rounded">{tc.actualOutput}</code>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {executionResult.stdout && (
                <div>
                  <div className="text-[11px] font-bold text-muted-foreground uppercase">Stdout:</div>
                  <pre className="text-slate-800 whitespace-pre-wrap">{executionResult.stdout}</pre>
                </div>
              )}
              {executionResult.stderr && (
                <div className="text-destructive">
                  <div className="text-[11px] font-bold uppercase flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Stderr / Error:
                  </div>
                  <pre className="whitespace-pre-wrap">{executionResult.stderr}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
