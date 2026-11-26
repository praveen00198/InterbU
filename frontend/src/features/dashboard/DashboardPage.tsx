import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext.js';
import { api } from '../../services/api/client.js';
import { InterviewSession, Resume, SystemHealthStatus } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';
import {
  PlayCircle,
  FileText,
  Award,
  Clock,
  TrendingUp,
  ArrowRight,
  Sparkles,
  Link2,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [health, setHealth] = useState<SystemHealthStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sessionsData, resumesData, healthData] = await Promise.all([
          api.listInterviews().catch(() => []),
          api.listResumes().catch(() => []),
          api.getHealth().catch(() => null),
        ]);
        setSessions(sessionsData);
        setResumes(resumesData);
        setHealth(healthData);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  if (isLoading) {
    return <LoadingSpinner message="Loading your dashboard..." />;
  }

  const completedSessions = sessions.filter(
    (s) => s.status === 'completed' || s.status === 'report_generated'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-primary to-indigo-700 text-white p-6 sm:p-8 shadow-lg">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Interview Readiness Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.fullName || 'Candidate'}
          </h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            {profile?.headline || 'Configure your target role and run adaptive technical simulations with real semantic evaluation.'}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/interview/new">
              <Button variant="primary" size="md" className="font-semibold shadow-md">
                <PlayCircle className="w-4 h-4 mr-2" />
                Start Simulation
              </Button>
            </Link>
            <Link to="/resumes">
              <Button variant="outline" size="md" className="bg-white/10 text-white border-white/30 hover:bg-white/20 font-semibold">
                <FileText className="w-4 h-4 mr-2" />
                Manage Resumes
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Simulations Completed
              </p>
              <h3 className="text-2xl font-extrabold text-foreground mt-1">
                {completedSessions.length}
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-primary/10 text-primary">
              <Award className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Active Resumes
              </p>
              <h3 className="text-2xl font-extrabold text-foreground mt-1">
                {resumes.length}
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Experience Tier
              </p>
              <h3 className="text-xl font-extrabold text-foreground capitalize mt-1">
                {profile?.experienceTier || 'Entry'}
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-accent/10 text-accent">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Practice Time
              </p>
              <h3 className="text-2xl font-extrabold text-foreground mt-1">
                {completedSessions.length * 25}m
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Recent Interviews */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">Recent Interview Simulations</h2>
            <Link to="/history" className="text-xs font-semibold text-primary hover:underline">
              View All History
            </Link>
          </div>

          {sessions.length === 0 ? (
            <Card className="p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
                <PlayCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-foreground">No interview sessions yet</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
                Configure your target role and start an AI-led adaptive technical or behavioral simulation.
              </p>
              <Link to="/interview/new">
                <Button variant="primary" size="sm">
                  Start Your First Interview
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-3">
              {sessions.slice(0, 5).map((session) => (
                <Card key={session.id} className="p-4 hover:border-primary/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {session.targetRole}
                        </span>
                        <Badge
                          variant={
                            session.status === 'report_generated' || session.status === 'completed'
                              ? 'success'
                              : session.status === 'in_progress'
                              ? 'primary'
                              : 'muted'
                          }
                        >
                          {session.status.replace(/_/g, ' ')}
                        </Badge>
                        <Badge variant="outline">{session.interviewMode}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(session.createdAt).toLocaleDateString()} • {session.difficulty} difficulty • {session.persona} persona
                      </p>
                    </div>

                    <div>
                      {session.status === 'report_generated' || session.status === 'completed' ? (
                        <Link to={`/reports/${session.id}`}>
                          <Button variant="outline" size="sm" className="font-semibold text-xs">
                            View Scorecard
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </Link>
                      ) : (
                        <Link to={`/interview/${session.id}`}>
                          <Button variant="secondary" size="sm" className="font-semibold text-xs">
                            Resume
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Right: Quick Actions & Platform A info */}
        <div className="space-y-6">
          <Card className="p-6">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-base">Candidate Profile Summary</CardTitle>
              <CardDescription className="text-xs">
                Your profile shapes the AI interviewer's initial context.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground">Target Roles:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {profile?.targetRoles && profile.targetRoles.length > 0 ? (
                    profile.targetRoles.map((role, i) => (
                      <Badge key={i} variant="secondary">
                        {role}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground italic">None configured</span>
                  )}
                </div>
              </div>

              <div>
                <span className="text-muted-foreground">Primary Skills:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {profile?.primarySkills && profile.primarySkills.length > 0 ? (
                    profile.primarySkills.slice(0, 6).map((skill, i) => (
                      <Badge key={i} variant="muted">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground italic">None configured</span>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <Link to="/profile">
                  <Button variant="outline" size="sm" className="w-full text-xs">
                    Edit Profile Details
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Platform A Bridge Card */}
          <Card className="p-6 border-blue-200 bg-blue-50/50">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary text-white shrink-0">
                <Link2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-foreground">Local Runtime Status</h3>
                <div className="text-xs text-muted-foreground mt-1 space-y-1">
                  <p>
                    AI Model:{' '}
                    <span className={health?.llm.reachable && health?.llm.modelAvailable ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                      {health?.llm.reachable
                        ? health.llm.modelAvailable
                          ? `${health.llm.model} (Ready)`
                          : `${health.llm.model} (Run: ollama pull ${health.llm.model})`
                        : 'Ollama offline'}
                    </span>
                  </p>
                  <p>
                    Database:{' '}
                    <span className="font-semibold text-foreground">
                      {health?.database === 'connected' ? 'MongoDB Connected' : 'Local JSON Fallback'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
