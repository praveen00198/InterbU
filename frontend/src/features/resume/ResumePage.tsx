import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api/client.js';
import { Resume, ResumeAnalysisData } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';
import {
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle2,
  PlayCircle,
  Briefcase,
  Layers,
  GraduationCap,
  Edit3,
  Save,
  X,
  Plus,
  AlertCircle,
} from 'lucide-react';

export const ResumePage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Paste text mode
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');

  // Profile Preview Editing State
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ResumeAnalysisData | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState<{
    category: 'languages' | 'frameworks' | 'tools' | 'concepts';
    value: string;
  }>({ category: 'languages', value: '' });

  const navigate = useNavigate();

  const fetchResumes = async () => {
    try {
      const data = await api.listResumes();
      setResumes(data);
      if (data.length > 0 && !selectedResume) {
        setSelectedResume(data[0]);
      }
    } catch (err) {
      console.error('Failed to load resumes', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds maximum limit of 10MB');
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    setIsEditing(false);

    try {
      const uploaded = await api.uploadResume(file);
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResume(uploaded);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload and parse resume');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handlePasteUpload = async () => {
    if (pastedText.trim().length < 30) {
      setUploadError('Please paste at least 30 characters of resume text.');
      return;
    }
    setUploadError(null);
    setIsUploading(true);
    setIsEditing(false);

    try {
      const uploaded = await api.uploadResumeText(pastedText.trim(), 'pasted-resume.txt');
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResume(uploaded);
      setPastedText('');
      setShowPasteBox(false);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to analyze resume text');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this resume?')) return;
    try {
      await api.deleteResume(id);
      const updated = resumes.filter((r) => r.id !== id);
      setResumes(updated);
      if (selectedResume?.id === id) {
        setSelectedResume(updated[0] || null);
        setIsEditing(false);
      }
    } catch (err) {
      console.error('Failed to delete resume', err);
    }
  };

  const startEditing = () => {
    if (!selectedResume?.analysis) return;
    setDraft(JSON.parse(JSON.stringify(selectedResume.analysis)));
    setIsEditing(true);
    setSaveMessage(null);
  };

  const handleAddSkillToCategory = () => {
    if (!draft || !skillInput.value.trim()) return;
    const val = skillInput.value.trim();
    const list = draft.skills[skillInput.category] || [];
    if (!list.includes(val)) {
      setDraft({
        ...draft,
        skills: {
          ...draft.skills,
          [skillInput.category]: [...list, val],
        },
      });
    }
    setSkillInput({ ...skillInput, value: '' });
  };

  const handleRemoveSkill = (category: 'languages' | 'frameworks' | 'tools' | 'concepts', skill: string) => {
    if (!draft) return;
    setDraft({
      ...draft,
      skills: {
        ...draft.skills,
        [category]: draft.skills[category].filter((s) => s !== skill),
      },
    });
  };

  const handleSaveProfileEdits = async () => {
    if (!selectedResume || !draft) return;
    setIsSavingEdit(true);
    try {
      const updated = await api.updateResumeAnalysis(selectedResume.id, draft);
      setSelectedResume(updated);
      setResumes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setIsEditing(false);
      setSaveMessage('Extracted profile updated in database!');
      setTimeout(() => setSaveMessage(null), 3500);
    } catch (err: any) {
      alert(err.message || 'Failed to save changes');
    } finally {
      setIsSavingEdit(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading your resumes..." />;
  }

  const activeAnalysis = isEditing ? draft : selectedResume?.analysis;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <FileText className="w-6 h-6 text-primary" />
            Resume Analyzer & Profile Preview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload a PDF/TXT resume or paste text. Local LLaMA extracts a structured profile that you can review and edit before your interview.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowPasteBox(!showPasteBox)}
        >
          {showPasteBox ? 'Hide Text Paste' : 'Or Paste Resume Text'}
        </Button>
      </div>

      {/* Upload Dropzone */}
      <Card className="border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors p-8 text-center cursor-pointer relative">
        <input
          type="file"
          accept=".pdf,.txt,.md"
          onChange={handleFileUpload}
          disabled={isUploading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="p-3.5 rounded-2xl bg-primary text-white shadow-md">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              {isUploading ? 'Local LLaMA is extracting your structured profile...' : 'Click or drag resume PDF / TXT here to upload'}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              100% offline processing • Nothing leaves your machine • Max 10MB
            </p>
          </div>
          {uploadError && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-destructive bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Optional Paste Text Box */}
      {showPasteBox && (
        <Card className="p-6 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Paste Resume Text</h3>
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            rows={6}
            placeholder="Paste plain text from your resume here..."
            className="w-full rounded-lg border border-border bg-card p-3 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowPasteBox(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" isLoading={isUploading} onClick={handlePasteUpload}>
              Analyze Text with Local AI
            </Button>
          </div>
        </Card>
      )}

      {/* Resumes & Extracted Profile Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Resumes List */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-foreground">Uploaded Resumes ({resumes.length})</h2>
          {resumes.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              No resumes uploaded yet. Upload a PDF/TXT above to get started.
            </Card>
          ) : (
            <div className="space-y-3">
              {resumes.map((resume) => {
                const isSelected = selectedResume?.id === resume.id;
                return (
                  <Card
                    key={resume.id}
                    onClick={() => {
                      setSelectedResume(resume);
                      setIsEditing(false);
                    }}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 shadow-md'
                        : 'hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-blue-50 text-blue-600 shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-foreground line-clamp-1">
                            {resume.analysis?.name && resume.analysis.name !== 'Candidate'
                              ? `${resume.analysis.name} — ${resume.originalFilename}`
                              : resume.originalFilename}
                          </h4>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {(resume.fileSizeBytes / 1024).toFixed(1)} KB • {new Date(resume.uploadedAt).toLocaleDateString()}
                          </p>
                          <Badge variant="success" className="mt-2 text-[10px] py-0 px-2">
                            {resume.analysis?.extractedSkills?.length || 0} Skills Extracted
                          </Badge>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(resume.id);
                        }}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Delete resume"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Structured Profile Preview & Inline Editor */}
        <div className="lg:col-span-2">
          {selectedResume && activeAnalysis ? (
            <Card className="p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    {isEditing ? 'Edit Extracted Profile' : activeAnalysis.name || 'Candidate Profile Preview'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedResume.originalFilename} • Structured JSON profile used for personalized questions
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                        <X className="w-4 h-4 mr-1" /> Cancel
                      </Button>
                      <Button variant="primary" size="sm" isLoading={isSavingEdit} onClick={handleSaveProfileEdits}>
                        <Save className="w-4 h-4 mr-1" /> Save Profile
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="outline" size="sm" onClick={startEditing}>
                        <Edit3 className="w-4 h-4 mr-1.5" /> Edit Profile
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/interview/new?resumeId=${selectedResume.id}`)}
                      >
                        <PlayCircle className="w-4 h-4 mr-1.5" />
                        Start Interview
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {saveMessage && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {saveMessage}
                </div>
              )}

              {/* Candidate Name & Summary */}
              {isEditing && draft ? (
                <div className="grid grid-cols-1 gap-3 p-4 rounded-xl bg-muted/40 border border-border">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Candidate Name</label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1">Summary</label>
                    <textarea
                      rows={2}
                      value={draft.summary}
                      onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                      className="w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ) : activeAnalysis.summary ? (
                <p className="text-xs text-muted-foreground leading-relaxed bg-muted/40 p-3.5 rounded-xl border border-border">
                  {activeAnalysis.summary}
                </p>
              ) : null}

              {/* Categorized Skills */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Extracted Skills by Category
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['languages', 'frameworks', 'tools', 'concepts'] as const).map((cat) => {
                    const list = activeAnalysis.skills?.[cat] || [];
                    return (
                      <div key={cat} className="p-3 rounded-xl bg-muted/40 border border-border space-y-2">
                        <span className="text-[11px] font-bold uppercase text-muted-foreground">{cat}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {list.length === 0 ? (
                            <span className="text-[11px] italic text-muted-foreground">None listed</span>
                          ) : (
                            list.map((skill, idx) => (
                              <Badge key={idx} variant="primary" className="py-0.5 px-2 text-[11px] gap-1">
                                {skill}
                                {isEditing && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSkill(cat, skill)}
                                    className="hover:text-red-200 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </Badge>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {isEditing && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <select
                      value={skillInput.category}
                      onChange={(e) => setSkillInput({ ...skillInput, category: e.target.value as any })}
                      className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs"
                    >
                      <option value="languages">Languages</option>
                      <option value="frameworks">Frameworks</option>
                      <option value="tools">Tools</option>
                      <option value="concepts">Concepts</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Add skill (e.g. React, Redis)..."
                      value={skillInput.value}
                      onChange={(e) => setSkillInput({ ...skillInput, value: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSkillToCategory();
                        }
                      }}
                      className="flex-1 min-w-[180px] rounded-lg border border-border bg-card px-3 py-1.5 text-xs"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={handleAddSkillToCategory}>
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Skill
                    </Button>
                  </div>
                )}
              </div>

              {/* Projects Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    Projects ({activeAnalysis.projects?.length || 0})
                  </h4>
                  {isEditing && draft && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          projects: [...draft.projects, { title: 'New Project', description: '', techStack: [] }],
                        })
                      }
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Project
                    </Button>
                  )}
                </div>

                {activeAnalysis.projects && activeAnalysis.projects.length > 0 ? (
                  <div className="space-y-2">
                    {activeAnalysis.projects.map((proj, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border space-y-1.5">
                        {isEditing && draft ? (
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={proj.title}
                                onChange={(e) => {
                                  const next = [...draft.projects];
                                  next[i] = { ...next[i], title: e.target.value };
                                  setDraft({ ...draft, projects: next });
                                }}
                                placeholder="Project title"
                                className="flex-1 rounded border border-border bg-card px-2.5 py-1 text-xs font-semibold"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    projects: draft.projects.filter((_, idx) => idx !== i),
                                  })
                                }
                                className="text-destructive text-xs px-2"
                              >
                                Remove
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={proj.description}
                              onChange={(e) => {
                                const next = [...draft.projects];
                                next[i] = { ...next[i], description: e.target.value };
                                setDraft({ ...draft, projects: next });
                              }}
                              placeholder="Project description"
                              className="w-full rounded border border-border bg-card px-2.5 py-1 text-xs"
                            />
                            <input
                              type="text"
                              value={proj.techStack.join(', ')}
                              onChange={(e) => {
                                const next = [...draft.projects];
                                next[i] = {
                                  ...next[i],
                                  techStack: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                                };
                                setDraft({ ...draft, projects: next });
                              }}
                              placeholder="Tech stack (comma-separated)"
                              className="w-full rounded border border-border bg-card px-2.5 py-1 text-xs"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-xs text-foreground">{proj.title}</span>
                              <div className="flex flex-wrap gap-1">
                                {proj.techStack?.map((t, idx) => (
                                  <Badge key={idx} variant="muted" className="text-[10px]">
                                    {t}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground">{proj.description}</p>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">No projects extracted.</p>
                )}
              </div>

              {/* Experience Section */}
              {activeAnalysis.experience && activeAnalysis.experience.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4" />
                    Experience
                  </h4>
                  <div className="space-y-2">
                    {activeAnalysis.experience.map((exp, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-foreground">{exp.role}</span>
                          <span className="text-xs text-muted-foreground">{exp.duration}</span>
                        </div>
                        <div className="text-xs text-primary font-medium">{exp.company}</div>
                        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5 mt-1">
                          {exp.responsibilities?.map((h, idx) => (
                            <li key={idx}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education Section */}
              {activeAnalysis.education && activeAnalysis.education.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" />
                    Education
                  </h4>
                  <div className="flex gap-2 flex-wrap">
                    {activeAnalysis.education.map((edu, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-muted/50 border border-border text-xs">
                        <div className="font-semibold text-foreground">{edu.degree}</div>
                        <div className="text-muted-foreground text-[11px]">
                          {edu.institution} {edu.year ? `(${edu.year})` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-12 text-center text-muted-foreground">
              Select an uploaded resume on the left to preview or edit its extracted JSON profile.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
