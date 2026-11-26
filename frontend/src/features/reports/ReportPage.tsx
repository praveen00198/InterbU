import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api/client.js';
import { PerformanceReport, InterviewSession, AnswerEvaluation } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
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
  Download,
  Target,
} from 'lucide-react';

/**
 * Pure offline SVG radar + bar chart for category scores (zero external CDN or chart libs).
 */
const CategoryRadarChart: React.FC<{
  scores: { technical: number; communication: number; problemSolving: number; behavioral: number };
}> = ({ scores }) => {
  const axes = [
    { label: 'Technical', value: scores.technical },
    { label: 'Communication', value: scores.communication },
    { label: 'Problem Solving', value: scores.problemSolving },
    { label: 'Behavioral', value: scores.behavioral },
  ];

  const cx = 130;
  const cy = 120;
  const maxR = 80;

  const points = axes.map((axis, idx) => {
    const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, axis.value)) / 100) * maxR;
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 260 240" className="w-56 h-52 shrink-0" aria-label="Category performance radar chart">
        {[25, 50, 75, 100].map((ring) => {
          const ringPoints = axes
            .map((_, idx) => {
              const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
              const r = (ring / 100) * maxR;
              return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={ringPoints}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {axes.map((axis, idx) => {
          const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
          const x2 = cx + maxR * Math.cos(angle);
          const y2 = cy + maxR * Math.sin(angle);
          const lx = cx + (maxR + 22) * Math.cos(angle);
          const ly = cy + (maxR + 18) * Math.sin(angle);
          return (
            <g key={axis.label}>
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#CBD5E1" strokeWidth="1" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 text-[10px] font-semibold"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <polygon
          points={points.join(' ')}
          fill="rgba(37, 99, 235, 0.22)"
          stroke="#2563EB"
          strokeWidth="2.5"
        />

        {axes.map((axis, idx) => {
          const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
          const r = (Math.max(0, Math.min(100, axis.value)) / 100) * maxR;
          return (
            <circle
              key={axis.label}
              cx={cx + r * Math.cos(angle)}
              cy={cy + r * Math.sin(angle)}
              r="4"
              fill="#2563EB"
            />
          );
        })}
      </svg>

      <div className="flex-1 w-full space-y-3">
        {axes.map((axis) => (
          <div key={axis.label} className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-foreground">{axis.label}</span>
              <span className="text-primary">{axis.value}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2.5">
              <div
                className="bg-primary h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${axis.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [session, setSession] = useState<InterviewSession | null>(null);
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

  const handleDownloadPdf = () => {
    window.print();
  };

  if (isLoading) {
    return <LoadingSpinner message="Generating your performance report..." />;
  }

  if (!report) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-foreground">Scorecard Not Ready Yet</h2>
        <p className="text-sm text-muted-foreground">
          The interview session has not concluded yet.
        </p>
        <Link to={`/interview/${sessionId}`}>
          <Button variant="primary">Return to Interview Room</Button>
        </Link>
      </div>
    );
  }

  const categoryScores = report.categoryScores || {
    technical: report.competencyBreakdown.technicalAccuracy,
    communication: report.competencyBreakdown.communication,
    problemSolving: report.competencyBreakdown.problemSolving,
    behavioral: report.competencyBreakdown.communication,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Card */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="primary" className="text-xs">
                Performance Report
              </Badge>
              <span className="text-xs text-muted-foreground">
                Session: {session?.id || sessionId}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mt-2 tracking-tight">
              {session?.targetRole || 'Software Engineering'} Assessment
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Evaluated on {new Date(report.generatedAt).toLocaleDateString()} • {session?.interviewMode || 'mixed'} mode •{' '}
              {session?.difficulty || 'medium'} difficulty
            </p>
          </div>

          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              className="no-print font-semibold"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Download Report as PDF
            </Button>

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

        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground">Hiring Recommendation:</span>
            <Badge
              variant={
                report.overallScore >= 80 ? 'success' : report.overallScore >= 60 ? 'primary' : 'warning'
              }
              className="text-sm px-3 py-1 font-bold"
            >
              {report.grade}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            100% locally evaluated via InterviewGenAI
          </span>
        </div>
      </div>

      {/* Category Score Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print-break-inside-avoid">
        {[
          { label: 'Technical', score: categoryScores.technical, icon: <FileCheck className="w-4 h-4 text-primary" /> },
          { label: 'Communication', score: categoryScores.communication, icon: <MessageSquare className="w-4 h-4 text-amber-600" /> },
          { label: 'Problem Solving', score: categoryScores.problemSolving, icon: <Brain className="w-4 h-4 text-indigo-600" /> },
          { label: 'Behavioral', score: categoryScores.behavioral, icon: <TrendingUp className="w-4 h-4 text-emerald-600" /> },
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

      {/* Visual Radar & Bar Chart */}
      <Card className="p-6 space-y-4 print-break-inside-avoid">
        <h2 className="text-base font-bold text-foreground">Competency Breakdown Chart</h2>
        <CategoryRadarChart scores={categoryScores} />
      </Card>

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-break-inside-avoid">
        <Card className="p-6 space-y-4 border-emerald-200 bg-emerald-50/30">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Strengths</span>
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
            <span>Weaknesses & Gaps</span>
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

      {/* Topic-wise Feedback */}
      {report.topicWiseFeedback && report.topicWiseFeedback.length > 0 && (
        <Card className="p-6 space-y-4 print-break-inside-avoid">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Target className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">Topic-Wise Feedback</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.topicWiseFeedback.map((item, i) => (
              <div key={i} className="p-4 rounded-xl bg-muted/40 border border-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-foreground">{item.topic}</span>
                  <Badge variant={item.score >= 70 ? 'success' : item.score >= 50 ? 'primary' : 'warning'}>
                    {item.score}%
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.feedback}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Actionable Recommendations & Suggested Topics */}
      <Card className="p-6 space-y-5 print-break-inside-avoid">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <BookOpen className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">Recommendations & Study Plan</h2>
        </div>

        {report.recommendations && report.recommendations.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Actionable Next Steps
            </h3>
            <ul className="space-y-2 text-xs text-foreground">
              {report.recommendations.map((rec, i) => (
                <li key={i} className="p-3 rounded-lg bg-muted/40 border border-border flex items-start gap-2">
                  <span className="font-bold text-primary">{i + 1}.</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {report.suggestedTopicsToStudy && report.suggestedTopicsToStudy.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Suggested Topics to Study
            </h3>
            <div className="flex flex-wrap gap-2">
              {report.suggestedTopicsToStudy.map((topic, i) => (
                <Badge key={i} variant="primary" className="py-1 px-3 text-xs">
                  {topic}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Turn-by-Turn Audit */}
      {evaluations && evaluations.length > 0 && (
        <Card className="p-6 space-y-6">
          <div className="border-b border-border pb-3">
            <h2 className="text-base font-bold text-foreground">Turn-by-Turn Question Evaluation</h2>
          </div>

          <div className="space-y-4">
            {evaluations.map((ev, i) => (
              <div key={ev.id || i} className="p-4 rounded-xl border border-border bg-card space-y-3 print-break-inside-avoid">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-primary">Turn #{i + 1}</span>
                    {ev.topic && <Badge variant="outline">{ev.topic}</Badge>}
                    {ev.isFollowUp && <Badge variant="warning">Follow-up</Badge>}
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <Badge variant={ev.verdict === 'good' ? 'success' : ev.verdict === 'weak' ? 'destructive' : 'primary'}>
                      {ev.verdict?.toUpperCase()} ({ev.scores.compositeScore}%)
                    </Badge>
                  </div>
                </div>

                <p className="text-xs font-semibold text-foreground">{ev.questionText}</p>
                <p className="text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-border italic">
                  &quot;{ev.candidateAnswer}&quot;
                </p>

                <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                  <span>Completeness: <strong>{ev.completenessScore}/10</strong></span>
                  <span>Technical Depth: <strong>{ev.technicalDepthScore}/10</strong></span>
                  <span>Clarity: <strong>{ev.clarityScore}/10</strong></span>
                </div>

                {ev.feedback && (
                  <p className="text-xs text-muted-foreground">
                    <strong className="text-foreground">Feedback:</strong> {ev.feedback}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Footer Actions */}
      <div className="flex justify-between items-center pt-4 no-print">
        <Link to="/history">
          <Button variant="outline">Past Sessions</Button>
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
