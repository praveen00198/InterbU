import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { PlayCircle, Sliders } from 'lucide-react';
import { api } from '../services/api.js';
import { useInterview } from '../hooks/useInterviewContext.jsx';

export function InterviewSetupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { candidates, selectedCandidateId, selectCandidate } = useInterview();

  const initialId = searchParams.get('candidateId') || selectedCandidateId || '';
  const [candidateId, setCandidateId] = useState(initialId);
  const [interviewType, setInterviewType] = useState('mixed');
  const [difficulty, setDifficulty] = useState('medium');
  const [maxQuestions, setMaxQuestions] = useState(8);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!candidateId && candidates.length > 0) {
      setCandidateId(candidates[0].candidateId);
    }
  }, [candidateId, candidates]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!candidateId) {
      setError('Please upload and select a candidate resume first.');
      return;
    }

    setError('');
    setIsStarting(true);
    try {
      selectCandidate(candidateId);
      const data = await api.startInterview({
        candidateId,
        interviewType,
        difficulty,
        maxQuestions,
      });
      navigate(`/interview/${data.session.sessionId}`);
    } catch (err) {
      setError(err.message || 'Could not start interview session.');
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-foreground flex items-center gap-2">
          <Sliders className="w-6 h-6 text-primary" aria-hidden="true" />
          <span>Interview Setup</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your adaptive simulation. LLaMA will tailor every question to your resume and adapt follow-ups to your answers.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
          {error}
        </div>
      )}

      {candidates.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-8 text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            You need at least one analyzed candidate profile before starting an interview.
          </p>
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
          >
            Upload Resume First
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          {/* Candidate Selector */}
          <div className="space-y-1.5">
            <label htmlFor="setup-candidate" className="block text-sm font-semibold text-foreground">
              Candidate Profile
            </label>
            <select
              id="setup-candidate"
              name="candidateId"
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value)}
              className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm"
            >
              {candidates.map((c) => (
                <option key={c.candidateId} value={c.candidateId}>
                  {c.name} ({c.originalFilename})
                </option>
              ))}
            </select>
          </div>

          {/* Interview Type (Radio Group for 3 options) */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-foreground">Interview Type</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'technical', title: 'Technical', desc: 'Fundamentals, project deep-dives & scenarios' },
                { id: 'behavioral', title: 'Behavioral', desc: 'Ownership, teamwork & conflict resolution' },
                { id: 'mixed', title: 'Mixed', desc: 'Balanced technical + behavioral simulation' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  htmlFor={`type-${opt.id}`}
                  className={`flex items-start gap-2.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    interviewType === opt.id
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                      : 'border-border hover:bg-muted/40'
                  }`}
                >
                  <input
                    id={`type-${opt.id}`}
                    type="radio"
                    name="interviewType"
                    value={opt.id}
                    checked={interviewType === opt.id}
                    onChange={() => setInterviewType(opt.id)}
                    className="mt-1 accent-primary"
                  />
                  <div>
                    <span className="block text-sm font-bold text-foreground">{opt.title}</span>
                    <span className="block text-xs text-muted-foreground mt-0.5">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Difficulty (Radio Group for 3 options) */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-foreground">Starting Difficulty</legend>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'easy', label: 'Easy' },
                { id: 'medium', label: 'Medium' },
                { id: 'hard', label: 'Hard' },
              ].map((lvl) => (
                <label
                  key={lvl.id}
                  htmlFor={`diff-${lvl.id}`}
                  className={`flex items-center justify-center gap-2 p-3 rounded-xl border cursor-pointer text-sm font-semibold transition-colors ${
                    difficulty === lvl.id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-foreground hover:bg-muted/40'
                  }`}
                >
                  <input
                    id={`diff-${lvl.id}`}
                    type="radio"
                    name="difficulty"
                    value={lvl.id}
                    checked={difficulty === lvl.id}
                    onChange={() => setDifficulty(lvl.id)}
                    className="accent-primary"
                  />
                  <span>{lvl.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Question Count */}
          <div className="space-y-1.5">
            <label htmlFor="setup-max-questions" className="flex justify-between text-sm font-semibold text-foreground">
              <span>Main Questions</span>
              <span className="text-primary">{maxQuestions} questions</span>
            </label>
            <input
              id="setup-max-questions"
              type="range"
              min="3"
              max="12"
              value={maxQuestions}
              onChange={(e) => setMaxQuestions(Number(e.target.value))}
              className="w-full accent-primary"
            />
          </div>

          <button
            type="submit"
            disabled={isStarting}
            className="w-full py-3 px-5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            <PlayCircle className="w-5 h-5" aria-hidden="true" />
            <span>{isStarting ? 'Generating Opening Question with LLaMA...' : 'Start Interview'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
