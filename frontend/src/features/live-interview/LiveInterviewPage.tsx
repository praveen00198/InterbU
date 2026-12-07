import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../services/api/client.js';
import { InterviewSession, InterviewTurn, AnswerEvaluation, CrisisResource } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { AudioVisualizer } from '../../components/ui/AudioVisualizer.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';
import { CrisisBanner } from '../../components/feedback/CrisisBanner.js';
import { CodingEnvironment } from '../coding-assessment/CodingEnvironment.js';
import {
  Mic,
  MicOff,
  Volume2,
  Send,
  Pause,
  Play,
  CheckCircle2,
  Terminal,
  MessageSquare,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

export const LiveInterviewPage: React.FC = () => {
  const { id: sessionId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewTurn | null>(null);
  const [evaluations, setEvaluations] = useState<AnswerEvaluation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Interaction State Machine: 'ready' | 'ai_speaking' | 'listening' | 'processing' | 'paused' | 'paused_safety' | 'completed'
  const [interviewState, setInterviewState] = useState<
    'ready' | 'ai_speaking' | 'listening' | 'processing' | 'paused' | 'paused_safety' | 'completed'
  >('ready');

  // Input Mode & Text Fallback
  const [useTextFallback, setUseTextFallback] = useState(false);
  const [candidateTextAnswer, setCandidateTextAnswer] = useState('');
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);

  // Coding Drawer
  const [showCodingDrawer, setShowCodingDrawer] = useState(false);

  // Safety Intervention State
  const [safetyIntervention, setSafetyIntervention] = useState<{
    message: string;
    resources: CrisisResource[];
  } | null>(null);

  // Web Speech Recognition
  const recognitionRef = useRef<any>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [speechTranscript, setSpeechTranscript] = useState('');

  // 1. Initial Load
  useEffect(() => {
    if (!sessionId) return;

    const fetchSession = async () => {
      try {
        const data = await api.getInterview(sessionId);
        setSession(data.session);
        setTurns(data.turns);
        setEvaluations(data.evaluations);

        if (data.session.status === 'in_progress') {
          const latestQuestion = data.turns.filter((t) => t.speaker === 'interviewer').pop();
          if (latestQuestion) {
            setCurrentQuestion(latestQuestion);
            setInterviewState('listening');
          }
        } else if (data.session.status === 'report_generated' || data.session.status === 'completed') {
          setInterviewState('completed');
        } else if (data.session.status === 'paused_safety') {
          setInterviewState('paused_safety');
          api.getCrisisResources().then((res) => {
            setSafetyIntervention({
              message: 'This interview was paused for your safety and well-being.',
              resources: res,
            });
          });
        }
      } catch (err) {
        console.error('Failed to load session', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  // 2. Setup Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let current = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          current += event.results[i][0].transcript;
        }
        setSpeechTranscript(current);
        setCandidateTextAnswer(current);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsRecording(false);
        // Fall back gracefully to text input if mic error occurs
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setUseTextFallback(true);
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    } else {
      // SpeechRecognition not supported in browser, activate text fallback
      setUseTextFallback(true);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  // 3. Speech Synthesis (TTS) Helper
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setInterviewState('ai_speaking');
      };

      utterance.onend = () => {
        setInterviewState('listening');
      };

      utterance.onerror = () => {
        setInterviewState('listening');
      };

      window.speechSynthesis.speak(utterance);
    } else {
      setInterviewState('listening');
    }
  };

  // 4. Start Interview Action
  const handleStartInterview = async () => {
    if (!sessionId) return;
    setIsLoading(true);
    try {
      const result = await api.startInterview(sessionId);
      setSession(result.session);
      setCurrentQuestion(result.openingQuestion);
      setTurns([result.openingQuestion]);
      speakText(result.openingQuestion.text);
    } catch (err) {
      console.error('Failed to start interview', err);
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Toggle Microphone
  const toggleRecording = () => {
    if (!recognitionRef.current) {
      setUseTextFallback(true);
      return;
    }

    if (isRecording) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsRecording(false);
    } else {
      try {
        setSpeechTranscript('');
        recognitionRef.current.start();
        setIsRecording(true);
        setInterviewState('listening');
      } catch (err) {
        console.error('Failed to start speech recognition', err);
        setUseTextFallback(true);
      }
    }
  };

  // 6. Repeat Question
  const handleRepeatQuestion = () => {
    if (currentQuestion) {
      speakText(currentQuestion.text);
    }
  };

  // 7. Submit Answer to Turn
  const handleSubmitAnswer = async () => {
    if (!sessionId || !currentQuestion || !candidateTextAnswer.trim()) return;

    if (isRecording && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        setIsRecording(false);
      } catch {}
    }

    setIsSubmittingAnswer(true);
    setInterviewState('processing');

    try {
      const result = await api.submitAnswer(
        sessionId,
        currentQuestion.sequence,
        candidateTextAnswer.trim()
      );

      setSession(result.session);
      setCandidateTextAnswer('');
      setSpeechTranscript('');

      // Add candidate answer turn
      const candidateTurn: InterviewTurn = {
        id: `turn_cand_${Date.now()}`,
        sessionId,
        sequence: currentQuestion.sequence,
        speaker: 'candidate',
        messageType: 'answer',
        text: candidateTextAnswer.trim(),
        createdAt: new Date().toISOString(),
      };

      if (result.isComplete || !result.nextQuestion) {
        setTurns((prev) => [...prev, candidateTurn]);
        setInterviewState('completed');
        navigate(`/reports/${sessionId}`);
      } else {
        const nextQ = result.nextQuestion;
        setTurns((prev) => [...prev, candidateTurn, nextQ]);
        setCurrentQuestion(nextQ);

        // Auto open coding drawer if question is a coding challenge
        if (nextQ.messageType === 'code_prompt') {
          setShowCodingDrawer(true);
        }

        speakText(nextQ.text);
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'SAFETY_INTERVENTION') {
        setInterviewState('paused_safety');
        setSafetyIntervention({
          message: err.message,
          resources: (err.details as any)?.crisisResources || [],
        });
      } else {
        console.error('Failed to submit answer', err);
        alert(err.message || 'Error evaluating answer. Please retry.');
        setInterviewState('listening');
      }
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  // 8. Submit from Code Sandbox
  const handleCodeSubmit = (code: string, summary: string) => {
    setCandidateTextAnswer(`Here is my implementation:\n\`\`\`\n${code}\n\`\`\`\n${summary}`);
    setShowCodingDrawer(false);
  };

  if (isLoading) {
    return <LoadingSpinner message="Preparing your live interview room..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-foreground tracking-tight">
              {session?.targetRole || 'Interview Session'}
            </h1>
            <Badge variant="primary" className="uppercase text-[10px]">
              {session?.difficulty}
            </Badge>
            <Badge variant="secondary" className="capitalize text-[10px]">
              {session?.persona} Persona
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Turn {currentQuestion?.sequence || 1} of {session?.maxTurns || 6} •{' '}
            {session?.interviewMode} Mode
          </p>
        </div>

        <div className="flex items-center gap-2">
          {session?.interviewMode !== 'behavioral' && (
            <Button
              size="sm"
              variant={showCodingDrawer ? 'primary' : 'outline'}
              className="text-xs h-8"
              onClick={() => setShowCodingDrawer(!showCodingDrawer)}
            >
              <Terminal className="w-3.5 h-3.5 mr-1" />
              {showCodingDrawer ? 'Hide Code Sandbox' : 'Open Code Sandbox'}
            </Button>
          )}

          <Button
            size="sm"
            variant="destructive"
            className="text-xs h-8"
            onClick={async () => {
              if (confirm('Are you sure you want to conclude the interview and view your scorecard?')) {
                if (sessionId) {
                  await api.completeInterview(sessionId);
                  navigate(`/reports/${sessionId}`);
                }
              }
            }}
          >
            End Interview
          </Button>
        </div>
      </div>

      {/* Distress Safety Alert */}
      {interviewState === 'paused_safety' && safetyIntervention && (
        <CrisisBanner
          message={safetyIntervention.message}
          resources={safetyIntervention.resources}
        />
      )}

      {/* Main Room Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Audio/Turn Interaction Stage (7 cols) */}
        <div className={`space-y-6 ${showCodingDrawer ? 'lg:col-span-6' : 'lg:col-span-7'}`}>
          {/* Active Question Spotlight Card */}
          <Card className="p-6 sm:p-8 relative overflow-hidden border-primary/20 shadow-md">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              <Sparkles className="w-24 h-24 text-primary" />
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  AI Interviewer ({session?.persona})
                </span>

                {interviewState === 'ai_speaking' && (
                  <Badge variant="accent" className="animate-pulse">
                    Speaking
                  </Badge>
                )}
                {interviewState === 'listening' && (
                  <Badge variant="primary" className="animate-pulse">
                    Listening
                  </Badge>
                )}
                {interviewState === 'processing' && (
                  <Badge variant="warning">Evaluating Answer...</Badge>
                )}
              </div>

              {interviewState === 'ready' ? (
                <div className="py-8 text-center space-y-4">
                  <h2 className="text-xl font-bold text-foreground">Ready to begin your interview?</h2>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Ensure your microphone is enabled or use the text fallback. The AI interviewer will ask contextual questions and probe technical trade-offs.
                  </p>
                  <Button variant="primary" size="lg" onClick={handleStartInterview}>
                    <Play className="w-4 h-4 mr-2 fill-current" />
                    Start Interview Now
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-base sm:text-lg font-medium text-foreground leading-relaxed">
                    &quot;{currentQuestion?.text}&quot;
                  </p>

                  <div className="flex items-center gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-7 gap-1"
                      onClick={handleRepeatQuestion}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Repeat Question
                    </Button>
                  </div>
                </div>
              )}

              {/* Audio Visualizer Stage */}
              {interviewState !== 'ready' && (
                <div className="pt-4 border-t border-border flex justify-center">
                  <AudioVisualizer
                    state={
                      interviewState === 'ai_speaking'
                        ? 'speaking'
                        : isRecording
                        ? 'listening'
                        : interviewState === 'processing'
                        ? 'processing'
                        : 'idle'
                    }
                    label={
                      interviewState === 'ai_speaking'
                        ? 'AI Speaking...'
                        : isRecording
                        ? 'Recording candidate response...'
                        : interviewState === 'processing'
                        ? 'Analyzing semantic understanding...'
                        : 'Microphone Standby'
                    }
                  />
                </div>
              )}
            </div>
          </Card>

          {/* Candidate Response Workspace */}
          {interviewState !== 'ready' && interviewState !== 'paused_safety' && (
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  Your Response
                </span>

                <button
                  type="button"
                  onClick={() => setUseTextFallback(!useTextFallback)}
                  className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  {useTextFallback ? 'Switch to Voice Mode' : 'Switch to Text Fallback'}
                </button>
              </div>

              {/* Voice Mode Controls */}
              {!useTextFallback ? (
                <div className="space-y-4">
                  <div className="flex flex-col items-center justify-center p-6 bg-muted/40 rounded-xl border border-dashed border-border gap-4">
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer shadow-lg ${
                        isRecording
                          ? 'bg-destructive text-white animate-pulse ring-4 ring-destructive/20'
                          : 'bg-primary text-white hover:bg-primary-hover ring-4 ring-primary/20'
                      }`}
                      aria-label={isRecording ? 'Stop Recording' : 'Start Recording'}
                    >
                      {isRecording ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                    </button>

                    <div className="text-center">
                      <p className="text-xs font-bold text-foreground">
                        {isRecording ? 'Listening... Speak your answer now' : 'Click microphone to answer with voice'}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Your spoken response is transcribed in real-time below
                      </p>
                    </div>
                  </div>

                  {/* Real-time Transcript Preview */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Transcript Preview (Editable):
                    </label>
                    <textarea
                      value={candidateTextAnswer}
                      onChange={(e) => setCandidateTextAnswer(e.target.value)}
                      placeholder="Your speech transcript will appear here. You can also edit or refine it before submitting..."
                      rows={3}
                      className="w-full rounded-lg border border-border bg-card p-3 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              ) : (
                /* Text Fallback Mode */
                <div className="space-y-3">
                  <textarea
                    value={candidateTextAnswer}
                    onChange={(e) => setCandidateTextAnswer(e.target.value)}
                    placeholder="Type your thorough answer here. Explain your architecture, code reasoning, or behavioral STAR story..."
                    rows={5}
                    className="w-full rounded-lg border border-border bg-card p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              )}

              {/* Submit Turn Action */}
              <div className="flex justify-between items-center pt-2">
                <span className="text-[11px] text-muted-foreground">
                  Press Submit to advance turn and evaluate response
                </span>
                <Button
                  variant="primary"
                  size="md"
                  className="font-semibold shadow-sm"
                  onClick={handleSubmitAnswer}
                  disabled={!candidateTextAnswer.trim()}
                  isLoading={isSubmittingAnswer}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Submit Answer Turn
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Code Sandbox OR Transcript Archive */}
        <div className={`space-y-6 ${showCodingDrawer ? 'lg:col-span-6' : 'lg:col-span-5'}`}>
          {showCodingDrawer ? (
            <div className="h-[650px]">
              <CodingEnvironment
                sessionId={sessionId}
                turnId={currentQuestion?.id}
                onSubmitCode={handleCodeSubmit}
              />
            </div>
          ) : (
            /* Live Transcript & Evaluation History */
            <Card className="p-6 h-[650px] flex flex-col">
              <div className="border-b border-border pb-3 mb-4">
                <h3 className="font-bold text-sm text-foreground">Interview Transcript & Progress</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Complete dialogue history and semantic score evaluations
                </p>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {turns.map((turn, i) => (
                  <div
                    key={turn.id || i}
                    className={`p-3.5 rounded-xl text-xs space-y-1.5 ${
                      turn.speaker === 'interviewer'
                        ? 'bg-primary/5 border border-primary/20 text-foreground'
                        : 'bg-muted/60 border border-border text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className={turn.speaker === 'interviewer' ? 'text-primary' : 'text-foreground'}>
                        {turn.speaker === 'interviewer' ? 'AI Interviewer' : 'Candidate'}
                      </span>
                      <span className="text-muted-foreground font-normal">Turn #{turn.sequence}</span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap">{turn.text}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
