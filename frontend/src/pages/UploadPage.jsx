import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileText, Trash2, ArrowRight, AlertTriangle, ShieldCheck } from 'lucide-react';
import { api } from '../services/api.js';
import { useInterview } from '../hooks/useInterviewContext.jsx';

export function UploadPage() {
  const navigate = useNavigate();
  const { candidates, selectCandidate, refreshCandidates, health } = useInterview();

  const [resumeText, setResumeText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setIsUploading(true);
    try {
      const candidate = await api.uploadResumeFile(file);
      await refreshCandidates();
      selectCandidate(candidate.candidateId);
      navigate(`/profile/${candidate.candidateId}`);
    } catch (err) {
      setError(err.message || 'Failed to upload and parse resume.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (resumeText.trim().length < 20) {
      setError('Please paste at least 20 characters of resume text.');
      return;
    }

    setError('');
    setIsUploading(true);
    try {
      const candidate = await api.uploadResumeText(resumeText.trim());
      await refreshCandidates();
      selectCandidate(candidate.candidateId);
      navigate(`/profile/${candidate.candidateId}`);
    } catch (err) {
      setError(err.message || 'Failed to analyze resume text.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (candidateId) => {
    try {
      await api.deleteCandidate(candidateId);
      await refreshCandidates();
    } catch (err) {
      setError(err.message || 'Could not delete candidate.');
    }
  };

  const ollamaOffline = health && !health.llm?.available;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <section className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>100% Local &amp; Offline — Powered by Ollama LLaMA</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Upload Your Resume to Start
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Your resume is parsed locally with <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">pdf-parse</code> and structured into a candidate profile by your local LLaMA model. Nothing leaves your machine.
        </p>
      </section>

      {ollamaOffline && (
        <div role="alert" className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 flex items-start gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">Local Ollama Runtime Not Detected</p>
            <p className="text-xs mt-1">
              Start Ollama (<code className="font-mono">ollama serve</code>) and pull the model (<code className="font-mono">ollama pull {health?.llm?.model || 'llama3'}</code>) before uploading a resume, or set <code className="font-mono">USE_MOCK_LLM=true</code> in <code className="font-mono">backend/.env</code> for offline UI testing.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* File Upload Card */}
        <section className="bg-card rounded-2xl border border-border p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-foreground">Option 1: Upload PDF or TXT File</h2>
          <label
            htmlFor="resume-file-input"
            className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              isUploading
                ? 'border-primary/40 bg-primary/5 opacity-70 pointer-events-none'
                : 'border-primary/30 bg-primary/5 hover:bg-primary/10'
            }`}
          >
            <span className="p-3 rounded-2xl bg-primary text-white mb-3">
              <UploadCloud className="w-6 h-6" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-foreground">
              {isUploading ? 'Extracting & analyzing with LLaMA...' : 'Click to choose a PDF or TXT file'}
            </span>
            <span className="text-xs text-muted-foreground mt-1">Max file size: 10MB</span>
            <input
              id="resume-file-input"
              name="resume"
              type="file"
              accept=".pdf,.txt"
              onChange={handleFileChange}
              disabled={isUploading}
              className="visually-hidden"
            />
          </label>
        </section>

        {/* Paste Text Form */}
        <section className="bg-card rounded-2xl border border-border p-6 shadow-sm">
          <form onSubmit={handleTextSubmit} className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Option 2: Paste Resume Text</h2>
            <div className="space-y-1.5">
              <label htmlFor="resume-text-area" className="block text-xs font-semibold text-muted-foreground">
                Resume Content
              </label>
              <textarea
                id="resume-text-area"
                name="resumeText"
                rows={6}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your skills, projects, education, and experience here..."
                className="w-full rounded-xl border border-border bg-white p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              type="submit"
              disabled={isUploading}
              className="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {isUploading ? 'Analyzing with LLaMA...' : 'Extract Profile & Continue'}
            </button>
          </form>
        </section>
      </div>

      {/* Saved Profiles */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">
          Saved Candidate Profiles ({candidates.length})
        </h2>
        {candidates.length === 0 ? (
          <div className="bg-card rounded-xl border border-border p-8 text-center text-sm text-muted-foreground">
            No candidate profiles yet. Upload a resume above to generate your first structured profile.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {candidates.map((c) => (
              <div
                key={c.candidateId}
                className="bg-card rounded-xl border border-border p-4 flex items-center justify-between gap-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">
                    <FileText className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-foreground truncate">{c.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {c.originalFilename} • {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      selectCandidate(c.candidateId);
                      navigate(`/profile/${c.candidateId}`);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20"
                  >
                    <span>Preview</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.candidateId)}
                    aria-label={`Delete profile for ${c.name}`}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
