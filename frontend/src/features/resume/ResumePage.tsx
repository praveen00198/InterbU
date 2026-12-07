import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api/client.js';
import { Resume } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card.js';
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
} from 'lucide-react';

export const ResumePage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState<Resume | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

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

    try {
      const uploaded = await api.uploadResume(file);
      setResumes([uploaded, ...resumes]);
      setSelectedResume(uploaded);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload and parse resume');
    } finally {
      setIsUploading(false);
      e.target.value = '';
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
      }
    } catch (err) {
      console.error('Failed to delete resume', err);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading your resumes..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
          <FileText className="w-6 h-6 text-primary" />
          Resume Intelligence
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload your resume in PDF or DOCX format. Our AI securely analyzes your skills and projects to calibrate interview questions.
        </p>
      </div>

      {/* Upload Dropzone */}
      <label className="block border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors p-8 text-center cursor-pointer relative rounded-xl shadow-sm">
        <input
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={handleFileUpload}
          disabled={isUploading}
          title=""
          className="sr-only"
        />
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="p-3.5 rounded-2xl bg-primary text-white shadow-md">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              {isUploading ? 'Analyzing and parsing resume...' : 'Click or drag resume here to upload'}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Supports PDF, DOCX, TXT up to 10MB • Automatic prompt-injection protection enabled
            </p>
          </div>
          {uploadError && <p className="text-xs font-semibold text-destructive">{uploadError}</p>}
        </div>
      </label>

      {/* Resumes & Intelligence Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Resumes List */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-foreground">Your Uploaded Resumes ({resumes.length})</h2>
          {resumes.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              No resumes uploaded yet. Upload one above to get started.
            </Card>
          ) : (
            <div className="space-y-3">
              {resumes.map((resume) => {
                const isSelected = selectedResume?.id === resume.id;
                return (
                  <Card
                    key={resume.id}
                    onClick={() => setSelectedResume(resume)}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 shadow-md'
                        : 'hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-xs text-foreground line-clamp-1">
                            {resume.originalFilename}
                          </h4>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {(resume.fileSizeBytes / 1024).toFixed(1)} KB • {new Date(resume.uploadedAt).toLocaleDateString()}
                          </p>
                          <Badge variant="success" className="mt-2 text-[10px] py-0 px-2">
                            Parsed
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

        {/* Right: Extracted Intelligence Preview */}
        <div className="lg:col-span-2">
          {selectedResume?.analysis ? (
            <Card className="p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Extracted Intelligence Analysis</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedResume.originalFilename} • Ready for contextual simulation
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`/interview/new?resumeId=${selectedResume.id}`)}
                >
                  <PlayCircle className="w-4 h-4 mr-1.5" />
                  Launch Interview with this Resume
                </Button>
              </div>

              {/* Skills Section */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Demonstrated Technical Skills
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedResume.analysis.extractedSkills.map((skill, i) => (
                    <Badge key={i} variant="primary" className="py-1 px-2.5">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Projects Section */}
              {selectedResume.analysis.projects && selectedResume.analysis.projects.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    Key Projects
                  </h4>
                  <div className="space-y-2">
                    {selectedResume.analysis.projects.map((proj, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-foreground">{proj.name}</span>
                          <div className="flex gap-1">
                            {proj.techStack?.map((t, idx) => (
                              <Badge key={idx} variant="muted" className="text-[10px]">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">{proj.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience Section */}
              {selectedResume.analysis.experience && selectedResume.analysis.experience.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4" />
                    Professional Experience
                  </h4>
                  <div className="space-y-2">
                    {selectedResume.analysis.experience.map((exp, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-foreground">{exp.role}</span>
                          <span className="text-xs text-muted-foreground">{exp.duration}</span>
                        </div>
                        <div className="text-xs text-primary font-medium">{exp.company}</div>
                        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5 mt-1">
                          {exp.highlights?.map((h, idx) => (
                            <li key={idx}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education Section */}
              {selectedResume.analysis.education && selectedResume.analysis.education.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" />
                    Education
                  </h4>
                  <div className="flex gap-2 flex-wrap">
                    {selectedResume.analysis.education.map((edu, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-muted/50 border border-border text-xs">
                        <div className="font-semibold text-foreground">{edu.degree}</div>
                        <div className="text-muted-foreground text-[11px]">{edu.institution} ({edu.year})</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-12 text-center text-muted-foreground">
              Select an uploaded resume on the left to inspect extracted skills and architecture topics.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
