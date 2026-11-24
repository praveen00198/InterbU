import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api/client.js';
import { InterviewSession } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Input } from '../../components/ui/Input.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';
import { History, Search, ArrowRight, PlayCircle, Award } from 'lucide-react';

export const HistoryPage: React.FC = () => {
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'in_progress'>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .listInterviews()
      .then((data) => setSessions(data))
      .catch((err) => console.error('Failed to load history', err))
      .finally(() => setIsLoading(false));
  }, []);

  const filtered = sessions.filter((s) => {
    const matchesSearch = s.targetRole.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'completed'
        ? s.status === 'completed' || s.status === 'report_generated'
        : s.status === 'in_progress' || s.status === 'created';
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return <LoadingSpinner message="Loading your interview history..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <History className="w-6 h-6 text-primary" />
            Interview History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Audit past simulation transcripts, performance scorecards, and learning trends.
          </p>
        </div>
        <Link to="/interview/new">
          <Button variant="primary">
            <PlayCircle className="w-4 h-4 mr-2" />
            New Simulation
          </Button>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-card p-4 rounded-xl border border-border shadow-sm">
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search role (e.g. Backend, Frontend)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="flex rounded-lg bg-muted p-1 text-xs font-semibold w-full sm:w-auto">
          {(['all', 'completed', 'in_progress'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`flex-1 sm:flex-none px-3 py-1.5 rounded-md capitalize transition-all cursor-pointer ${
                statusFilter === filter
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {filter.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* History Items List */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          No interview sessions match the selected filters.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const isFinished = s.status === 'completed' || s.status === 'report_generated';
            return (
              <Card key={s.id} className="p-5 hover:border-primary/40 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm text-foreground">{s.targetRole}</h3>
                      <Badge
                        variant={
                          isFinished
                            ? 'success'
                            : s.status === 'in_progress'
                            ? 'primary'
                            : s.status === 'paused_safety'
                            ? 'destructive'
                            : 'muted'
                        }
                      >
                        {s.status.replace(/_/g, ' ')}
                      </Badge>
                      <Badge variant="outline" className="capitalize text-[11px]">
                        {s.difficulty}
                      </Badge>
                      <Badge variant="muted" className="capitalize text-[11px]">
                        {s.persona} Persona
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Session ID: <code className="font-mono text-[11px]">{s.id}</code> • Created on{' '}
                      {new Date(s.createdAt).toLocaleDateString()} at{' '}
                      {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                      {s.targetDurationMinutes} min duration
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {isFinished ? (
                      <Link to={`/reports/${s.id}`}>
                        <Button variant="outline" size="sm" className="font-semibold text-xs gap-1.5">
                          <Award className="w-3.5 h-3.5 text-primary" />
                          View Scorecard
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    ) : (
                      <Link to={`/interview/${s.id}`}>
                        <Button variant="primary" size="sm" className="font-semibold text-xs gap-1.5">
                          Resume Simulation
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
