import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext.js';
import { api } from '../../services/api/client.js';
import { InterviewDifficulty, Resume, SystemHealthStatus } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { Card } from '../../components/ui/Card.js';
import {
  PlayCircle,
  FileText,
  Sparkles,
  Bot,
  BrainCircuit,
  Sliders,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const InterviewSetupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialResumeId = searchParams.get('resumeId') || undefined;

  const { profile } = useAuth();
  const navigate = useNavigate();

  const [targetRole, setTargetRole] = useState(
    profile?.targetRoles?.[0] || 'Fullstack Software Engineer'
  );
  const [interviewMode, setInterviewMode] = useState<'technical' | 'behavioral' | 'mixed'>('mixed');
  const [persona, setPersona] = useState<'professional' | 'friendly' | 'challenging' | 'strict'>('professional');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('medium');
  const [maxMainQuestions, setMaxMainQuestions] = useState(8);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string | undefined>(initialResumeId);
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.listResumes().then((data) => {
      setResumes(data);
      if (!selectedResumeId && data.length > 0) {
        setSelectedResumeId(data[0].id);
      }
    }).catch(() => {});

    api.getHealth().then(setHealth).catch(() => {});
  }, [selectedResumeId]);

  const quickRoles = [
    'Fullstack Software Engineer',
    'Backend Developer (Node.js / Python)',
    'Frontend Engineer (React)',
    'Data Structures & Algorithms',
    'DevOps & Cloud Engineer',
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
        targetDurationMinutes: maxMainQuestions * 4,
        maxMainQuestions,
        resumeId: selectedResumeId,
      });

      navigate(`/interview/${session.id}`);
    } catch (err: any) {
      console.error('Failed to create interview session', err);
      alert(err.message || 'Failed to initialize session. Please verify backend connectivity.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>100% Offline Adaptive Interview Setup</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Configure Your Interview Simulation
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Questions are generated dynamically by your local LLaMA model from your resume profile and conversation history.
        </p>
      </div>

      {health && (!health.llm.reachable || !health.llm.modelAvailable) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Local AI Model Attention Required</p>
            {!health.llm.reachable ? (
              <p>
                Ollama is not reachable at <code>{health.llm.url}</code>. Start Ollama locally before starting the interview.
              </p>
            ) : (
              <p>
                Ollama is running, but model <code>{health.llm.model}</code> is not pulled yet. Run{' '}
                <code>ollama pull {health.llm.model}</code>.
              </p>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleStart} className="space-y-6">
        {/* Step 1: Target Role */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <BrainCircuit className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">1. Target Role</h2>
          </div>

          <div className="space-y-3">
            <Input
              label="Role to Simulate"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Fullstack Software Engineer"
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

        {/* Step 2: Interview Type & Persona */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Bot className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">2. Interview Type & Interviewer Style</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">Interview Type</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'technical', title: 'Technical', desc: 'Fundamentals, stack internals, project walkthroughs, scenarios' },
                { id: 'behavioral', title: 'Behavioral', desc: 'Soft skills, conflict resolution, ownership, lessons learned' },
                { id: 'mixed', title: 'Mixed', desc: 'Balanced technical depth + behavioral scenarios' },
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

          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">Interviewer Persona</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'professional', title: 'Professional', desc: 'Structured, realistic engineering lead' },
                { id: 'friendly', title: 'Friendly', desc: 'Supportive, encouraging conversation' },
                { id: 'challenging', title: 'Challenging', desc: 'Probes architecture trade-offs deeply' },
                { id: 'strict', title: 'Strict', desc: 'Concise, demands exact specifics' },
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
                  <div className="font-semibold text-xs text-foreground flex items-center justify-between">
                    <span>{p.title}</span>
                    {persona === p.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Step 3: Difficulty, Question Count & Resume */}
        <Card className="p-6 space-y-6">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Sliders className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">3. Difficulty, Length & Resume Context</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">Starting Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'medium', 'hard'] as const).map((lvl) => (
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
              <p className="text-[11px] text-muted-foreground">
                Difficulty adapts automatically based on your answer quality.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                Main Questions ({maxMainQuestions})
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[5, 8, 10].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setMaxMainQuestions(count)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      maxMainQuestions === count
                        ? 'border-primary bg-primary text-white shadow-sm'
                        : 'border-border text-foreground hover:bg-muted'
                    }`}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Adaptive follow-ups probe gaps without counting against main questions.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <label className="block text-sm font-medium text-foreground flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span>Personalize Using Uploaded Resume</span>
            </label>
            {resumes.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No resumes uploaded yet.{' '}
                <Link to="/resumes" className="text-primary underline font-medium">
                  Upload & analyze your resume first
                </Link>{' '}
                for personalized project/skill questions.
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
                  General (No Resume)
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
                    {r.analysis?.name && r.analysis.name !== 'Candidate'
                      ? `${r.analysis.name} (${r.originalFilename})`
                      : r.originalFilename}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full sm:w-auto px-8 font-semibold shadow-lg shadow-accent/20"
            isLoading={isSubmitting}
          >
            <PlayCircle className="w-5 h-5 mr-2" />
            Launch Interview Chat
          </Button>
        </div>
      </form>
    </div>
  );
};
