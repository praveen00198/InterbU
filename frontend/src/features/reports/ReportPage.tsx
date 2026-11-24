import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api/client.js';
import { PerformanceReport, InterviewSession, InterviewTurn, AnswerEvaluation } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Brain,
  MessageSquare,
  FileCheck,
} from 'lucide-react';

export const ReportPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [evaluations, setEvaluations] = useState<AnswerEvaluation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;

    const fetchReportData = async () => {
      try {
        const [reportData, sessionDetails] = await Promise.all([
          api.getReport(sessionId).catch(() => null),
          api.getInterview(sessionId).catch(() => null),
        ]);

        setReport(reportData);
        if (sessionDetails) {
          setSession(sessionDetails.session);
          setTurns(sessionDetails.turns);
          setEvaluations(sessionDetails.evaluations);
          if (!reportData && sessionDetails.report) {
            setReport(sessionDetails.report);
          }
        }
      } catch (err) {
        console.error('Failed to load performance report', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReportData();
  }, [sessionId]);

  if (isLoading) {
    return <LoadingSpinner message="Synthesizing your assessment scorecard..." />;
  }

  if (!report) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-foreground">Scorecard Not Ready Yet</h2>
        <p className="text-sm text-muted-foreground">
          The interview session has not concluded or the report is still processing.
        </p>
        <Link to={`/interview/${sessionId}`}>
          <Button variant="primary">Return to Interview Room</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Report Header Card */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="primary" className="text-xs">
                Performance Assessment Scorecard
              </Badge>
              <span className="text-xs text-muted-foreground">
                Session ID: {session?.id || sessionId}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-2 tracking-tight">
              {session?.targetRole || 'Software Engineering'} Assessment
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Evaluated on {new Date(report.generatedAt).toLocaleDateString()} • {session?.difficulty || 'Senior'} level • {session?.persona || 'Challenging'} demeanor
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Overall Score
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-primary">
                {report.overallScore}
                <span className="text-base text-muted-foreground font-normal">/100</span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-primary/10 text-primary">
              <Award className="w-8 h-8" />
            </div>
          </div>
        </div>

        {/* Grade & Summary Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground">Hiring Recommendation:</span>
            <Badge
              variant={
                report.overallScore >= 80 ? 'success' : report.overallScore >= 65 ? 'primary' : 'warning'
              }
              className="text-sm px-3 py-1 font-bold"
            >
              {report.grade}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            Evidence-backed multi-dimensional evaluation rubric
          </span>
        </div>
      </div>

      {/* Competency Breakdown Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Technical Accuracy',
            score: report.competencyBreakdown.technicalAccuracy,
            icon: <FileCheck className="w-4 h-4 text-primary" />,
          },
          {
            label: 'Conceptual Depth',
            score: report.competencyBreakdown.conceptualDepth,
            icon: <Brain className="w-4 h-4 text-indigo-600" />,
          },
          {
            label: 'Problem Solving',
            score: report.competencyBreakdown.problemSolving,
            icon: <TrendingUp className="w-4 h-4 text-emerald-600" />,
          },
          {
            label: 'Communication Clarity',
            score: report.competencyBreakdown.communication,
            icon: <MessageSquare className="w-4 h-4 text-amber-600" />,
          },
        ].map((item, i) => (
          <Card key={i} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">{item.label}</span>
              {item.icon}
            </div>
            <div className="text-2xl font-extrabold text-foreground">{item.score}%</div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-500"
                style={{ width: `${item.score}%` }}
              />
            </div>
          </Card>
        ))}
      </div>

      {/* Strengths & Weaknesses Split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4 border-emerald-200 bg-emerald-50/30">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Demonstrated Strengths</span>
          </div>
          <ul className="space-y-2 text-xs text-slate-800">
            {report.strengths.map((str, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold">•</span>
                <span className="leading-relaxed">{str}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6 space-y-4 border-amber-200 bg-amber-50/30">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Critical Growth Areas</span>
          </div>
          <ul className="space-y-2 text-xs text-slate-800">
            {report.weaknesses.map((w, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-600 font-bold">•</span>
                <span className="leading-relaxed">{w}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Personalized Learning Roadmap */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <BookOpen className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">Personalized Study Roadmap</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.learningRoadmap.map((item, i) => (
            <div key={i} className="p-4 rounded-xl bg-muted/40 border border-border space-y-1.5">
              <span className="font-bold text-xs text-primary">{item.topic}</span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {item.recommendation}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Turn-by-Turn Evidence & Evaluation Audit */}
      {evaluations && evaluations.length > 0 && (
        <Card className="p-6 space-y-6">
          <div className="border-b border-border pb-3">
            <h2 className="text-base font-bold text-foreground">Turn-by-Turn Evaluation Audit</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Transparent review of candidate responses, demonstrated principles, and citation quotes.
            </p>
          </div>

          <div className="space-y-6">
            {evaluations.map((ev, i) => (
              <div key={ev.id || i} className="p-5 rounded-xl border border-border bg-card space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span className="font-bold text-xs text-primary">Turn #{i + 1} Assessment</span>
                  <Badge variant="primary">{ev.scores.compositeScore}% Score</Badge>
                </div>

                <div className="space-y-1 text-xs">
                  <span className="font-semibold text-muted-foreground uppercase text-[10px]">Question:</span>
                  <p className="font-medium text-foreground">{ev.questionText}</p>
                </div>

                <div className="space-y-1 text-xs bg-muted/40 p-3 rounded-lg border border-border">
                  <span className="font-semibold text-muted-foreground uppercase text-[10px]">Candidate Answer:</span>
                  <p className="text-foreground leading-relaxed italic">&quot;{ev.candidateAnswer}&quot;</p>
                </div>

                {ev.demonstratedConcepts?.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-emerald-700">Demonstrated Concepts:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {ev.demonstratedConcepts.map((c, idx) => (
                        <Badge key={idx} variant="success">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {ev.missingConcepts?.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-amber-700">Missed / Unaddressed Concepts:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {ev.missingConcepts.map((c, idx) => (
                        <Badge key={idx} variant="warning">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {ev.feedback && (
                  <p className="text-xs text-muted-foreground border-t border-border pt-2">
                    <strong className="text-foreground">Observation:</strong> {ev.feedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Return Actions */}
      <div className="flex justify-between items-center pt-4">
        <Link to="/history">
          <Button variant="outline">Back to Interview History</Button>
        </Link>
        <Link to="/interview/new">
          <Button variant="primary">
            Start Another Simulation
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </div>
    </div>
  );
};
