import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Download,
  Compass,
  ArrowRight,
} from 'lucide-react';
import { api } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';
import { ScoreBarChart } from '../components/ScoreBarChart.jsx';

export function ReportPage() {
  const { sessionId } = useParams();
  const [report, setReport] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) return;
    setLoading(true);
    Promise.all([
      api.getReport(sessionId).catch(() => null),
      api.getSessionDetails(sessionId).catch(() => null),
    ])
      .then(([rep, sess]) => {
        setReport(rep || sess?.report || null);
        setDetails(sess);
        if (!rep && !sess?.report) {
          setError('Report is not available yet for this session.');
        }
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  const handleDownloadPdf = () => {
    window.print();
  };

  if (loading) return <LoadingSpinner message="Loading interview performance report..." />;

  if (!report) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Report Not Ready</h1>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Link
          to={`/interview/${sessionId}`}
          className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
        >
          Return to Interview
        </Link>
      </div>
    );
  }

  const session = details?.session;
  const responses = (details?.responses || []).filter((r) => r.answer);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Card */}
      <section className="bg-card rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6 print-avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <span className="inline-block px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
              Performance Report
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-2">
              {session?.candidateName || 'Candidate'} — Interview Assessment
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Type: <span className="capitalize font-semibold">{session?.interviewType || 'mixed'}</span> • Difficulty:{' '}
              <span className="capitalize font-semibold">{session?.difficulty || 'medium'}</span> • Generated{' '}
              {new Date(report.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs uppercase font-semibold text-muted-foreground">Overall Score</span>
              <div className="text-4xl font-extrabold text-primary">
                {report.overallScore}
                <span className="text-base font-normal text-muted-foreground">/100</span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-primary/10 text-primary">
              <Award className="w-8 h-8" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <Link
            to="/sessions"
            className="text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Back to Past Sessions
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-white hover:bg-muted text-sm font-semibold"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Report as PDF</span>
            </button>
            <Link
              to="/setup"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold"
            >
              <span>New Interview</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Category Score Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 print-avoid-break">
        {[
          { label: 'Technical', score: report.categoryScores?.technical ?? 0 },
          { label: 'Communication', score: report.categoryScores?.communication ?? 0 },
          { label: 'Problem Solving', score: report.categoryScores?.problemSolving ?? 0 },
          { label: 'Behavioral', score: report.categoryScores?.behavioral ?? 0 },
        ].map((cat) => (
          <div key={cat.label} className="bg-card rounded-2xl border border-border p-4 space-y-2 shadow-sm">
            <span className="text-xs font-semibold text-muted-foreground">{cat.label}</span>
            <div className="text-2xl font-extrabold text-foreground">{cat.score}%</div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-2 rounded-full bg-primary" style={{ width: `${cat.score}%` }} />
            </div>
          </div>
        ))}
      </section>

      {/* Visual Score Chart */}
      <section className="bg-card rounded-2xl border border-border p-6 shadow-sm space-y-4 print-avoid-break">
        <h2 className="text-base font-bold text-foreground">Category Score Breakdown Chart</h2>
        <ScoreBarChart categoryScores={report.categoryScores} />
      </section>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-avoid-break">
        <section className="bg-emerald-50/50 rounded-2xl border border-emerald-200 p-6 space-y-3">
          <h2 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            <span>Strengths</span>
          </h2>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-800">
            {(report.strengths || []).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>

        <section className="bg-amber-50/50 rounded-2xl border border-amber-200 p-6 space-y-3">
          <h2 className="text-sm font-bold text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" aria-hidden="true" />
            <span>Areas for Improvement</span>
          </h2>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-800">
            {(report.weaknesses || []).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Topic-Wise Feedback */}
      {report.topicWiseFeedback?.length > 0 && (
        <section className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm print-avoid-break">
          <h2 className="text-base font-bold text-foreground">Topic-Wise Feedback</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.topicWiseFeedback.map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-muted/40 border border-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-primary">{item.topic}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-white border border-border">
                    {item.score}/100
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.feedback}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommendations & Suggested Topics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-avoid-break">
        <section className="bg-card rounded-2xl border border-border p-6 space-y-3 shadow-sm">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Compass className="w-5 h-5 text-primary" aria-hidden="true" />
            <span>Actionable Recommendations</span>
          </h2>
          <ul className="list-disc list-inside space-y-2 text-sm text-foreground">
            {(report.recommendations || []).map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </section>

        <section className="bg-card rounded-2xl border border-border p-6 space-y-3 shadow-sm">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" aria-hidden="true" />
            <span>Suggested Topics to Study</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {(report.suggestedTopicsToStudy || []).map((topic, i) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-semibold"
              >
                {topic}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Turn-by-Turn Transcript */}
      {responses.length > 0 && (
        <section className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-sm">
          <h2 className="text-base font-bold text-foreground">Question &amp; Answer Audit</h2>
          <div className="space-y-4">
            {responses.map((r, i) => (
              <div key={r.responseId || i} className="p-4 rounded-xl border border-border space-y-2 print-avoid-break">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-primary">
                    Q{i + 1} • {r.topic} {r.isFollowUp ? '(Follow-up)' : ''}
                  </span>
                  {r.evaluation && (
                    <span className="capitalize px-2 py-0.5 rounded bg-muted">
                      Verdict: {r.evaluation.verdict}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-foreground">{r.questionText}</p>
                <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg whitespace-pre-wrap">
                  {r.answer}
                </p>
                {r.evaluation?.feedback && (
                  <p className="text-xs text-slate-700">
                    <strong>Feedback:</strong> {r.evaluation.feedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
