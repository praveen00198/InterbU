import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../services/api/client.js';
import { InterviewSession, InterviewTurn, AnswerEvaluation, CrisisResource } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';
import { CrisisBanner } from '../../components/feedback/CrisisBanner.js';
import { CodingEnvironment } from '../coding-assessment/CodingEnvironment.js';
import {
  Send,
  Play,
  Terminal,
  AlertCircle,
  Sparkles,
  Bot,
  User as UserIcon,
  Volume2,
  VolumeX,
  StopCircle,
  Loader2,
} from 'lucide-react';

export const LiveInterviewPage: React.FC = () => {
  const { id: sessionId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewTurn | null>(null);
  const [evaluations, setEvaluations] = useState<AnswerEvaluation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  const [interviewState, setInterviewState] = useState<
    'ready' | 'listening' | 'processing' | 'paused_safety' | 'completed'
  >('ready');

  const [candidateTextAnswer, setCandidateTextAnswer] = useState('');
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [adaptiveStatusNote, setAdaptiveStatusNote] = useState<string | null>(null);

  // Optional local TTS & Code Sandbox
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [showCodingDrawer, setShowCodingDrawer] = useState(false);

  // Safety Intervention State
  const [safetyIntervention, setSafetyIntervention] = useState<{
    message: string;
    resources: CrisisResource[];
  } | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, isSubmittingAnswer]);

  useEffect(() => {
    if (!sessionId) return;

    const fetchSession = async () => {
      try {
        const data = await api.getInterview(sessionId);
        setSession(data.session);
        setTurns(data.turns);
        setEvaluations(data.evaluations);

        if (data.session.status === 'in_progress') {
          const latestQuestion = data.turns.filter((t) => t.speaker === 'interviewer').pop() || null;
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
      } catch (err: any) {
        setErrorBanner(err.message || 'Failed to load interview session.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  const speakIfEnabled = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const handleStartInterview = async () => {
    if (!sessionId) return;
    setIsStarting(true);
    setErrorBanner(null);

    try {
      const result = await api.startInterview(sessionId);
      setSession(result.session);
      setCurrentQuestion(result.openingQuestion);
      setTurns([result.openingQuestion]);
      setInterviewState('listening');
      speakIfEnabled(result.openingQuestion.text);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to start interview. Make sure Ollama is running.');
    } finally {
      setIsStarting(false);
    }
  };

  const handleSubmitAnswer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!sessionId || !currentQuestion || !candidateTextAnswer.trim() || isSubmittingAnswer) return;

    const answerText = candidateTextAnswer.trim();
    setErrorBanner(null);
    setIsSubmittingAnswer(true);
    setInterviewState('processing');

    try {
      const result = await api.submitAnswer(sessionId, currentQuestion.sequence, answerText);

      setSession(result.session);
      setEvaluations((prev) => [...prev, result.evaluation]);
      setCandidateTextAnswer('');

      const candidateTurn: InterviewTurn = {
        id: `turn_cand_${Date.now()}`,
        sessionId,
        sequence: currentQuestion.sequence,
        speaker: 'candidate',
        messageType: 'answer',
        text: answerText,
        topic: currentQuestion.topic,
        isFollowUp: currentQuestion.isFollowUp,
        createdAt: new Date().toISOString(),
      };

      // Show subtle adaptive indicator
      if (result.adaptiveDecision === 'follow_up_weak') {
        setAdaptiveStatusNote('Probing gap with a targeted follow-up on the same topic');
      } else if (result.adaptiveDecision === 'follow_up_average') {
        setAdaptiveStatusNote('Asking a quick follow-up to clarify details');
      } else if (result.adaptiveDecision === 'difficulty_increased') {
        setAdaptiveStatusNote(`Strong answer! Difficulty stepped up to ${result.session.difficulty}`);
      } else if (result.adaptiveDecision === 'advance_new_topic') {
        setAdaptiveStatusNote('Moving to a new personalized topic');
      }

      if (result.isComplete || !result.nextQuestion) {
        setTurns((prev) => [...prev, candidateTurn]);
        setInterviewState('completed');
        navigate(`/reports/${sessionId}`);
      } else {
        const nextQ = result.nextQuestion;
        setTurns((prev) => [...prev, candidateTurn, nextQ]);
        setCurrentQuestion(nextQ);
        setInterviewState('listening');

        if (nextQ.messageType === 'code_prompt') {
          setShowCodingDrawer(true);
        }
        speakIfEnabled(nextQ.text);
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.code === 'SAFETY_INTERVENTION') {
        setInterviewState('paused_safety');
        setSafetyIntervention({
          message: err.message,
          resources: (err.details as any)?.crisisResources || [],
        });
      } else {
        setErrorBanner(err.message || 'Error evaluating answer with local LLaMA. You can retry submitting.');
        setInterviewState('listening');
      }
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  const handleEndInterview = async () => {
    if (!sessionId || isEnding) return;
    if (!confirm('End the interview now and generate your performance report?')) return;

    setIsEnding(true);
    setErrorBanner(null);
    try {
      await api.completeInterview(sessionId);
      navigate(`/reports/${sessionId}`);
    } catch (err: any) {
      setErrorBanner(err.message || 'Failed to generate report.');
      setIsEnding(false);
    }
  };

  const handleCodeSubmit = (code: string, summary: string) => {
    setCandidateTextAnswer(`Here is my code implementation:\n\`\`\`\n${code}\n\`\`\`\n${summary}`);
    setShowCodingDrawer(false);
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading interview room..." />;
  }

  const mainQNum = session?.mainQuestionCount || 1;
  const maxMainQs = session?.maxMainQuestions || 8;
  const progressPct = Math.min(100, Math.round((mainQNum / maxMainQs) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-foreground tracking-tight">
              {session?.targetRole || 'Interview Session'}
            </h1>
            <Badge variant="primary" className="uppercase text-[10px]">
              {session?.difficulty}
            </Badge>
            <Badge variant="secondary" className="capitalize text-[10px]">
              {session?.interviewMode}
            </Badge>
            {session?.currentTopic && (
              <Badge variant="outline" className="text-[10px]">
                Topic: {session.currentTopic}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              Question {mainQNum} of {maxMainQs}
            </span>
            <div className="w-32 bg-muted rounded-full h-1.5">
              <div
                className="bg-primary h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {adaptiveStatusNote && (
              <span className="text-[11px] text-primary font-medium hidden sm:inline">
                • {adaptiveStatusNote}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-8"
            onClick={() => setTtsEnabled(!ttsEnabled)}
            title="Toggle local browser voice readout"
          >
            {ttsEnabled ? <Volume2 className="w-3.5 h-3.5 mr-1" /> : <VolumeX className="w-3.5 h-3.5 mr-1" />}
            {ttsEnabled ? 'Voice On' : 'Voice Off'}
          </Button>

          {session?.interviewMode !== 'behavioral' && (
            <Button
              size="sm"
              variant={showCodingDrawer ? 'primary' : 'outline'}
              className="text-xs h-8"
              onClick={() => setShowCodingDrawer(!showCodingDrawer)}
            >
              <Terminal className="w-3.5 h-3.5 mr-1" />
              {showCodingDrawer ? 'Hide Sandbox' : 'Code Sandbox'}
            </Button>
          )}

          <Button
            size="sm"
            variant="destructive"
            className="text-xs h-8"
            isLoading={isEnding}
            onClick={handleEndInterview}
          >
            <StopCircle className="w-3.5 h-3.5 mr-1" />
            End Interview
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {errorBanner && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Safety Alert */}
      {interviewState === 'paused_safety' && safetyIntervention && (
        <CrisisBanner
          message={safetyIntervention.message}
          resources={safetyIntervention.resources}
        />
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chat Interview Container */}
        <div className={showCodingDrawer ? 'lg:col-span-6' : 'lg:col-span-12'}>
          <Card className="flex flex-col h-[72vh] min-h-[520px] overflow-hidden">
            {/* Chat Thread */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-muted/20">
              {interviewState === 'ready' ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 max-w-md">
                    <h2 className="text-xl font-bold text-foreground">Ready to Start Your Interview?</h2>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Your local LLaMA interviewer will generate personalized questions based on your profile and adapt follow-ups to your answers.
                    </p>
                  </div>
                  <Button variant="primary" size="lg" isLoading={isStarting} onClick={handleStartInterview}>
                    <Play className="w-4 h-4 mr-2 fill-current" />
                    {isStarting ? 'Generating First Question...' : 'Start Interview'}
                  </Button>
                </div>
              ) : (
                <>
                  {turns.map((turn, i) => {
                    const isAI = turn.speaker === 'interviewer';
                    // Match evaluation if this is a candidate turn
                    const matchingEval = !isAI
                      ? evaluations.find((ev) => ev.candidateAnswer === turn.text)
                      : undefined;

                    return (
                      <div
                        key={turn.id || i}
                        className={`flex gap-3 ${isAI ? 'justify-start' : 'justify-end'}`}
                      >
                        {isAI && (
                          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shrink-0 mt-1 shadow-sm">
                            <Bot className="w-4 h-4" />
                          </div>
                        )}

                        <div
                          className={`max-w-[82%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm space-y-1.5 shadow-sm ${
                            isAI
                              ? 'bg-card border border-border text-foreground rounded-tl-sm'
                              : 'bg-primary text-white rounded-tr-sm'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className={`font-bold ${isAI ? 'text-primary' : 'text-blue-100'}`}>
                              {isAI ? 'AI Interviewer' : 'You'}
                            </span>
                            {turn.topic && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  isAI ? 'bg-muted text-muted-foreground' : 'bg-white/20 text-white'
                                }`}
                              >
                                {turn.topic}
                              </span>
                            )}
                            {turn.isFollowUp && isAI && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                                Follow-up
                              </span>
                            )}
                          </div>

                          <p className="leading-relaxed whitespace-pre-wrap">{turn.text}</p>

                          {matchingEval && (
                            <div className="pt-1.5 mt-1.5 border-t border-white/20 flex flex-wrap items-center gap-2 text-[10px] text-blue-100">
                              <span className="uppercase font-bold">
                                Verdict: {matchingEval.verdict}
                              </span>
                              <span>•</span>
                              <span>Completeness: {matchingEval.completenessScore}/10</span>
                              <span>•</span>
                              <span>Depth: {matchingEval.technicalDepthScore}/10</span>
                              <span>•</span>
                              <span>Clarity: {matchingEval.clarityScore}/10</span>
                            </div>
                          )}
                        </div>

                        {!isAI && (
                          <div className="w-8 h-8 rounded-full bg-slate-700 text-white flex items-center justify-center shrink-0 mt-1 shadow-sm">
                            <UserIcon className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {isSubmittingAnswer && (
                    <div className="flex gap-3 justify-start">
                      <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shrink-0 mt-1">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3 text-xs text-muted-foreground flex items-center gap-2 shadow-sm">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span>Local LLaMA is evaluating your answer and preparing the next question...</span>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </>
              )}
            </div>

            {/* Answer Input Bar */}
            {interviewState !== 'ready' &&
              interviewState !== 'paused_safety' &&
              interviewState !== 'completed' && (
                <form
                  onSubmit={handleSubmitAnswer}
                  className="p-4 border-t border-border bg-card space-y-2"
                >
                  <textarea
                    value={candidateTextAnswer}
                    onChange={(e) => setCandidateTextAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        handleSubmitAnswer();
                      }
                    }}
                    placeholder="Type your answer here... (Press Ctrl+Enter to send)"
                    rows={3}
                    disabled={isSubmittingAnswer}
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">
                      Tip: Explain trade-offs, architecture, and real examples for higher depth scores.
                    </span>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={!candidateTextAnswer.trim() || isSubmittingAnswer}
                      isLoading={isSubmittingAnswer}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Submit Answer
                    </Button>
                  </div>
                </form>
              )}
          </Card>
        </div>

        {/* Optional Code Sandbox Drawer */}
        {showCodingDrawer && (
          <div className="lg:col-span-6 h-[72vh] min-h-[520px]">
            <CodingEnvironment
              sessionId={sessionId}
              turnId={currentQuestion?.id}
              onSubmitCode={handleCodeSubmit}
            />
          </div>
        )}
      </div>
    </div>
  );
};
