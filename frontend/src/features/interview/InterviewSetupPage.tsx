import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext.js';
import { api } from '../../services/api/client.js';
import { Resume } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Card, CardContent } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import {
  PlayCircle,
  FileText,
  Clock,
  Sparkles,
  Bot,
  BrainCircuit,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

export const InterviewSetupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialResumeId = searchParams.get('resumeId') || undefined;

  const { profile } = useAuth();
  const navigate = useNavigate();

  const [targetRole, setTargetRole] = useState(
    profile?.targetRoles?.[0] || 'Senior Fullstack Engineer'
  );
  const [interviewMode, setInterviewMode] = useState<'technical' | 'behavioral' | 'mixed'>('technical');
  const [persona, setPersona] = useState<'professional' | 'friendly' | 'challenging' | 'strict'>('challenging');
  const mapTierToDifficulty = (tier?: string): 'junior' | 'mid' | 'senior' | 'staff' => {
    if (tier === 'entry') return 'junior';
    if (tier === 'mid') return 'mid';
    if (tier === 'lead') return 'staff';
    return 'senior';
  };

  const [difficulty, setDifficulty] = useState<'junior' | 'mid' | 'senior' | 'staff'>(
    mapTierToDifficulty(profile?.experienceTier)
  );
  const [targetDurationMinutes, setTargetDurationMinutes] = useState(30);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string | undefined>(initialResumeId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.listResumes().then((data) => {
      setResumes(data);
      if (!selectedResumeId && data.length > 0) {
        setSelectedResumeId(data[0].id);
      }
    });
  }, [selectedResumeId]);

  const quickRoles = [
    'Senior Fullstack Engineer',
    'Backend Systems Architect',
    'Frontend Specialist (React/Next.js)',
    'DevOps & Infrastructure Lead',
    'Distributed Systems Engineer',
  ];

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const session = await api.createInterview({
        interviewMode,
        persona,
        targetRole,
        difficulty,
        targetDurationMinutes,
        resumeId: selectedResumeId,
      });

      // Redirect into live room
      navigate(`/interview/${session.id}`);
    } catch (err) {
      console.error('Failed to create interview session', err);
      alert('Failed to initialize session. Please verify backend connectivity.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Interactive Simulation Setup</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Configure Your Interview Simulation
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Customize your role, interviewer persona, and assessment mode to simulate a realistic interview.
        </p>
      </div>

      <form onSubmit={handleStart} className="space-y-6">
        {/* Step 1: Target Role */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <BrainCircuit className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">1. Target Engineering Role</h2>
          </div>

          <div className="space-y-3">
            <Input
              label="Job Title / Role to Simulate"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Backend Architect"
              required
            />

            <div>
              <span className="text-xs text-muted-foreground font-medium">Quick suggestions:</span>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {quickRoles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setTargetRole(role)}
                    className={`text-xs px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      targetRole === role
                        ? 'border-primary bg-primary/10 text-primary font-semibold'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Step 2: Assessment Mode & Persona */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Bot className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">2. Assessment Mode & Interviewer Persona</h2>
          </div>

          {/* Mode Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">Interview Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'technical', title: 'Technical & Coding', desc: 'System design, algorithm sandbox, and concurrency' },
                { id: 'behavioral', title: 'Behavioral & Leadership', desc: 'STAR scenarios, ownership, collaboration, and culture' },
                { id: 'mixed', title: 'Mixed Comprehensive', desc: 'Balanced technical inquiry, problem solving, and behavioral' },
              ].map((m) => (
                <div
                  key={m.id}
                  onClick={() => setInterviewMode(m.id as any)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    interviewMode === m.id
                      ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                      : 'border-border hover:border-border/80'
                  }`}
                >
                  <div className="font-semibold text-xs text-foreground flex items-center justify-between">
                    <span>{m.title}</span>
                    {interviewMode === m.id && <CheckCircle2 className="w-4 h-4 text-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Persona Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">Interviewer Persona Demeanor</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'professional', title: 'Professional', desc: 'Structured, objective, corporate hiring lead' },
                { id: 'friendly', title: 'Friendly', desc: 'Supportive, conversational, mentorship tone' },
                { id: 'challenging', title: 'Challenging', desc: 'Deep-diving technical rigor, tests trade-off limits' },
                { id: 'strict', title: 'Strict', desc: 'Demands exact precision and concise specifics' },
              ].map((p) => (
                <div
                  key={p.id}
                  onClick={() => setPersona(p.id as any)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    persona === p.id
                      ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                      : 'border-border hover:border-border/80'
                  }`}
                >
                  <div className="font-semibold text-xs text-foreground capitalize flex items-center justify-between">
                    <span>{p.title}</span>
                    {persona === p.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Step 3: Difficulty & Duration */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Sliders className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">3. Difficulty & Duration</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">Difficulty Level</label>
              <div className="grid grid-cols-2 gap-2">
                {(['junior', 'mid', 'senior', 'staff'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
                      difficulty === lvl
                        ? 'border-primary bg-primary text-white shadow-sm'
                        : 'border-border text-foreground hover:bg-muted'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground flex items-center justify-between">
                <span>Target Duration</span>
                <span className="text-xs text-primary font-bold">{targetDurationMinutes} Minutes</span>
              </label>
              <input
                type="range"
                min="10"
                max="60"
                step="5"
                value={targetDurationMinutes}
                onChange={(e) => setTargetDurationMinutes(parseInt(e.target.value, 10))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>10m (Sprint)</span>
                <span>30m (Standard)</span>
                <span>60m (Comprehensive)</span>
              </div>
            </div>
          </div>

          {/* Optional Resume Selection */}
          <div className="space-y-2 pt-2 border-t border-border">
            <label className="block text-sm font-medium text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span>Ground Interview on Uploaded Resume (Optional)</span>
            </label>
            {resumes.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No resumes uploaded. The simulation will use general industry standards.{' '}
                <a href="/resumes" className="text-primary underline">Upload a resume</a>.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedResumeId(undefined)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    !selectedResumeId
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  Standard (No Resume)
                </button>
                {resumes.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedResumeId(r.id)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                      selectedResumeId === r.id
                        ? 'border-primary bg-primary/10 text-primary font-semibold'
                        : 'border-border text-muted-foreground hover:bg-muted'
                    }`}
                  >
                    {r.originalFilename}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Submit Action */}
        <div className="flex justify-end pt-4">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full sm:w-auto px-8 font-semibold shadow-lg shadow-accent/20"
            isLoading={isSubmitting}
          >
            <PlayCircle className="w-5 h-5 mr-2" />
            Launch Live Simulation Room
          </Button>
        </div>
      </form>
    </div>
  );
};
