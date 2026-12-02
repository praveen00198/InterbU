import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { History, ArrowRight, PlayCircle, Award } from 'lucide-react';
import { api } from '../services/api.js';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';

export function PastSessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listSessions()
      .then((data) => setSessions(data))
      .catch((err) => setError(err.message || 'Could not load sessions.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading past interview sessions..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground flex items-center gap-2">
            <History className="w-6 h-6 text-primary" aria-hidden="true" />
            <span>Past Sessions &amp; Progress</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your scores across interviews, review reports, or resume in-progress sessions.
          </p>
        </div>
        <Link
          to="/setup"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold"
        >
          <PlayCircle className="w-4 h-4" aria-hidden="true" />
          <span>New Interview</span>
        </Link>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center space-y-3">
          <p className="text-sm text-muted-foreground">No interview sessions recorded yet.</p>
          <Link
            to="/setup"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
          >
            Start Your First Interview
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const done = s.status === 'completed';
            return (
              <div
                key={s.sessionId}
                className="bg-card rounded-2xl border border-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-foreground">{s.candidateName || 'Candidate'}</h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        done ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {s.status.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-muted text-xs font-semibold capitalize">
                      {s.interviewType} • {s.difficulty}
                    </span>
                    {s.overallScore !== null && s.overallScore !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-bold">
                        Score: {s.overallScore}/100
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Date(s.startTime).toLocaleString()} • {s.mainQuestionsAsked}/{s.maxQuestions} main questions
                  </p>
                </div>

                {done ? (
                  <Link
                    to={`/report/${s.sessionId}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-white hover:bg-muted text-xs font-semibold shrink-0"
                  >
                    <Award className="w-4 h-4 text-primary" aria-hidden="true" />
                    <span>View Report</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    to={`/interview/${s.sessionId}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold shrink-0"
                  >
                    <span>Resume Interview</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
