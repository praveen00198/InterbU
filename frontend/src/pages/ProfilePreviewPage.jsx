import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Save, PlayCircle, Plus, Trash2, UserCheck } from 'lucide-react';
import { api } from '../services/api.js';
import { useInterview } from '../hooks/useInterviewContext.jsx';
import { LoadingSpinner } from '../components/LoadingSpinner.jsx';

const splitCsv = (str) =>
  str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export function ProfilePreviewPage() {
  const { candidateId: paramId } = useParams();
  const navigate = useNavigate();
  const { selectedCandidateId, selectCandidate, refreshCandidates } = useInterview();

  const activeId = paramId || selectedCandidateId;
  const [candidate, setCandidate] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .getCandidate(activeId)
      .then((data) => {
        setCandidate(data);
        setProfile(structuredClone(data.profile));
        selectCandidate(data.candidateId);
      })
      .catch((err) => setError(err.message || 'Could not load candidate profile.'))
      .finally(() => setLoading(false));
  }, [activeId, selectCandidate]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activeId || !profile) return;
    setSaving(true);
    setError('');
    setStatusMsg('');

    try {
      const updated = await api.updateCandidateProfile(activeId, profile);
      setCandidate(updated);
      setProfile(structuredClone(updated.profile));
      await refreshCandidates();
      setStatusMsg('Profile changes saved to database.');
    } catch (err) {
      setError(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading candidate profile..." />;

  if (!activeId || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">No Candidate Profile Selected</h1>
        <p className="text-sm text-muted-foreground">Upload a resume first to inspect and edit the extracted JSON profile.</p>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
        >
          Go to Upload Resume
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-primary" aria-hidden="true" />
            <span>Profile Preview &amp; Editor</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Review and refine the AI-extracted profile from {candidate?.originalFilename}. Questions will be personalized from this data.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/setup?candidateId=${activeId}`)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold shadow-sm"
        >
          <PlayCircle className="w-4 h-4" aria-hidden="true" />
          <span>Configure Interview</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}
      {statusMsg && (
        <div role="status" aria-live="polite" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {statusMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Info & Education */}
        <section className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground">Candidate Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="cand-name" className="block text-xs font-semibold text-muted-foreground">
                Full Name
              </label>
              <input
                id="cand-name"
                type="text"
                required
                value={profile.name || ''}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cand-education" className="block text-xs font-semibold text-muted-foreground">
                Education (comma-separated)
              </label>
              <input
                id="cand-education"
                type="text"
                value={(profile.education || []).join(', ')}
                onChange={(e) => setProfile({ ...profile, education: splitCsv(e.target.value) })}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Skills */}
        <section className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="text-base font-bold text-foreground">Extracted Skills (comma-separated)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'languages', label: 'Programming Languages' },
              { key: 'frameworks', label: 'Frameworks & Libraries' },
              { key: 'tools', label: 'Tools & Databases' },
              { key: 'concepts', label: 'Core Concepts' },
            ].map((field) => (
              <div key={field.key} className="space-y-1">
                <label htmlFor={`skill-${field.key}`} className="block text-xs font-semibold text-muted-foreground">
                  {field.label}
                </label>
                <input
                  id={`skill-${field.key}`}
                  type="text"
                  value={(profile.skills?.[field.key] || []).join(', ')}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      skills: { ...profile.skills, [field.key]: splitCsv(e.target.value) },
                    })
                  }
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Projects</h2>
            <button
              type="button"
              onClick={() =>
                setProfile({
                  ...profile,
                  projects: [...(profile.projects || []), { title: '', description: '', techStack: [] }],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Project
            </button>
          </div>

          <div className="space-y-4">
            {(profile.projects || []).map((proj, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-muted/40 border border-border space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    aria-label={`Project ${idx + 1} title`}
                    type="text"
                    placeholder="Project title"
                    value={proj.title || ''}
                    onChange={(e) => {
                      const next = [...profile.projects];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setProfile({ ...profile, projects: next });
                    }}
                    className="flex-1 rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-semibold"
                  />
                  <button
                    type="button"
                    aria-label={`Remove project ${idx + 1}`}
                    onClick={() =>
                      setProfile({
                        ...profile,
                        projects: profile.projects.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <textarea
                  aria-label={`Project ${idx + 1} description`}
                  rows={2}
                  placeholder="Project summary"
                  value={proj.description || ''}
                  onChange={(e) => {
                    const next = [...profile.projects];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setProfile({ ...profile, projects: next });
                  }}
                  className="w-full rounded-lg border border-border bg-white px-3 py-1.5 text-xs"
                />

                <input
                  aria-label={`Project ${idx + 1} tech stack`}
                  type="text"
                  placeholder="Tech stack (comma-separated)"
                  value={(proj.techStack || []).join(', ')}
                  onChange={(e) => {
                    const next = [...profile.projects];
                    next[idx] = { ...next[idx], techStack: splitCsv(e.target.value) };
                    setProfile({ ...profile, projects: next });
                  }}
                  className="w-full rounded-lg border border-border bg-white px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Experience */}
        <section className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Experience</h2>
            <button
              type="button"
              onClick={() =>
                setProfile({
                  ...profile,
                  experience: [
                    ...(profile.experience || []),
                    { role: '', company: '', duration: '', responsibilities: [] },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Experience
            </button>
          </div>

          <div className="space-y-4">
            {(profile.experience || []).map((exp, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-muted/40 border border-border space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    aria-label={`Experience ${idx + 1} role`}
                    type="text"
                    placeholder="Role"
                    value={exp.role || ''}
                    onChange={(e) => {
                      const next = [...profile.experience];
                      next[idx] = { ...next[idx], role: e.target.value };
                      setProfile({ ...profile, experience: next });
                    }}
                    className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                  <input
                    aria-label={`Experience ${idx + 1} company`}
                    type="text"
                    placeholder="Company"
                    value={exp.company || ''}
                    onChange={(e) => {
                      const next = [...profile.experience];
                      next[idx] = { ...next[idx], company: e.target.value };
                      setProfile({ ...profile, experience: next });
                    }}
                    className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      aria-label={`Experience ${idx + 1} duration`}
                      type="text"
                      placeholder="Duration"
                      value={exp.duration || ''}
                      onChange={(e) => {
                        const next = [...profile.experience];
                        next[idx] = { ...next[idx], duration: e.target.value };
                        setProfile({ ...profile, experience: next });
                      }}
                      className="flex-1 rounded-lg border border-border bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      aria-label={`Remove experience ${idx + 1}`}
                      onClick={() =>
                        setProfile({
                          ...profile,
                          experience: profile.experience.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <textarea
                  aria-label={`Experience ${idx + 1} responsibilities`}
                  rows={2}
                  placeholder="Responsibilities (one per line)"
                  value={(exp.responsibilities || []).join('\n')}
                  onChange={(e) => {
                    const next = [...profile.experience];
                    next[idx] = {
                      ...next[idx],
                      responsibilities: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                    };
                    setProfile({ ...profile, experience: next });
                  }}
                  className="w-full rounded-lg border border-border bg-white px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-white hover:bg-muted text-sm font-semibold"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
