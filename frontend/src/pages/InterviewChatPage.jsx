import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Send, Bot, User, Flag, Loader2 } from 'lucide-react';
import { api } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';

export function InterviewChatPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [responses, setResponses] = useState([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');

  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    api
      .getSessionDetails(sessionId)
      .then((data) => {
        setSession(data.session);
        setResponses(data.responses || []);
      })
      .catch((err) => setError(err.message || 'Could not load interview session.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [responses, submitting]);

  const handleSubmitAnswer = async (e) => {
    e?.preventDefault();
    if (!answer.trim() || submitting || !sessionId) return;

    const trimmed = answer.trim();
    setError('');
    setSubmitting(true);

    try {
      const result = await api.submitAnswer(sessionId, trimmed);
      setAnswer('');

      // Update the latest pending question with the submitted answer + evaluation
      setResponses((prev) => {
        const updated = [...prev];
        const pendingIdx = [...updated].reverse().findIndex((r) => !r.answer);
        if (pendingIdx !== -1) {
          const actualIdx = updated.length - 1 - pendingIdx;
          updated[actualIdx] = {
            ...updated[actualIdx],
            answer: trimmed,
            evaluation: result.evaluation,
          };
        }
        if (result.nextQuestion) {
          updated.push(result.nextQuestion);
        }
        return updated;
      });

      setSession(result.session);

      if (result.isComplete) {
        navigate(`/report/${sessionId}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to evaluate your answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndInterview = async () => {
    if (!sessionId || ending) return;
    setEnding(true);
    setError('');
    try {
      await api.endInterview(sessionId);
      navigate(`/report/${sessionId}`);
    } catch (err) {
      setError(err.message || 'Could not generate report.');
      setEnding(false);
    }
  };

  const handleKeyDown = (e) => {
    // Check isComposing so IME text composition is never interrupted
    if (e.nativeEvent?.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmitAnswer();
    }
  };

  if (loading) return <LoadingSpinner message="Loading interview conversation..." />;

  if (!session) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold text-foreground">Session Not Found</h1>
        <p className="text-sm text-muted-foreground">{error || 'This interview session does not exist.'}</p>
      </div>
    );
  }

  const mainQ = session.mainQuestionsAsked || 1;
  const maxQ = session.maxQuestions || 8;
  const activeQuestion = [...responses].reverse().find((r) => !r.answer);
  const isCompleted = session.status === 'completed';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4 h-[calc(100vh-4.5rem)]">
      {/* Top Status Bar */}
      <div className="bg-card rounded-2xl border border-border p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-extrabold text-foreground">
              Live Interview — {session.candidateName}
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold capitalize">
              {session.interviewType}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs font-semibold capitalize">
              {session.currentDifficulty || session.difficulty}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>
              Question {mainQ} of {maxQ}
            </span>
            {activeQuestion?.isFollowUp && (
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                Adaptive Follow-Up ({activeQuestion.topic})
              </span>
            )}
          </div>
          <progress
            value={mainQ}
            max={maxQ}
            aria-label={`Interview progress: question ${mainQ} of ${maxQ}`}
            className="w-56 h-1.5 rounded overflow-hidden accent-primary"
          />
        </div>

        <button
          type="button"
          onClick={handleEndInterview}
          disabled={ending || submitting}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-destructive hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-60"
        >
          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{ending ? 'Generating Report...' : 'End Interview'}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Chat Conversation Feed */}
      <div className="flex-1 overflow-y-auto bg-card rounded-2xl border border-border p-4 sm:p-6 space-y-5 shadow-sm">
        {responses.map((item) => (
          <div key={item.responseId} className="space-y-4">
            {/* Interviewer Question Bubble */}
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-primary text-white shrink-0 mt-0.5">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="max-w-[85%] space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                  <span>LLaMA Interviewer</span>
                  <span>•</span>
                  <span className="text-primary">{item.topic}</span>
                  {item.isFollowUp && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Follow-up</span>
                  )}
                </div>
                <div className="p-3.5 rounded-2xl rounded-tl-sm bg-muted/60 border border-border text-sm text-foreground leading-relaxed">
                  {item.questionText}
                </div>
              </div>
            </div>

            {/* Candidate Answer Bubble */}
            {item.answer && (
              <div className="flex items-start justify-end gap-3">
                <div className="max-w-[85%] space-y-1.5 text-right">
                  <span className="text-[11px] font-semibold text-muted-foreground">You</span>
                  <div className="p-3.5 rounded-2xl rounded-tr-sm bg-primary text-white text-sm text-left leading-relaxed whitespace-pre-wrap">
                    {item.answer}
                  </div>
                  {item.evaluation && (
                    <div className="inline-flex flex-wrap items-center gap-2 text-[11px] bg-slate-100 border border-border rounded-lg px-2.5 py-1 text-slate-700">
                      <span className="font-bold capitalize">Verdict: {item.evaluation.verdict}</span>
                      <span>• Depth {item.evaluation.technicalDepthScore}/10</span>
                      <span>• Clarity {item.evaluation.clarityScore}/10</span>
                    </div>
                  )}
                </div>
                <div className="p-2 rounded-xl bg-slate-200 text-slate-700 shrink-0 mt-0.5">
                  <User className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Thinking Indicator */}
        {submitting && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            </div>
            <span>Evaluating your answer and preparing next question via local LLaMA...</span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Answer Input Box */}
      {isCompleted ? (
        <div className="bg-card rounded-2xl border border-border p-4 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">This interview session is complete.</p>
          <button
            type="button"
            onClick={() => navigate(`/report/${sessionId}`)}
            className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
          >
            View Performance Report
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmitAnswer} className="bg-card rounded-2xl border border-border p-3 shadow-sm flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="answer-input" className="visually-hidden">
              Your interview answer
            </label>
            <textarea
              id="answer-input"
              name="answer"
              rows={3}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={submitting || ending}
              placeholder="Type your answer here... (Press Enter to send, Shift+Enter for a new line)"
              className="w-full rounded-xl border border-border bg-white p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            type="submit"
            disabled={!answer.trim() || submitting || ending}
            className="sm:self-end inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold disabled:opacity-50"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Thinking...' : 'Send Answer'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
