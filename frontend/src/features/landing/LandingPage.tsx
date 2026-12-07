import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthContext.js';
import { Button } from '../../components/ui/Button.js';
import { Card, CardContent } from '../../components/ui/Card.js';
import {
  Sparkles,
  Bot,
  BrainCircuit,
  Terminal,
  Mic,
  ShieldCheck,
  Award,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(51,65,85,0.16),rgba(255,255,255,0))]"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-8 animate-in fade-in slide-in-from-bottom-3 duration-500">
            <Sparkles className="w-4 h-4" />
            <span>Next-Gen AI Interview Assessment Engine</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground max-w-4xl mx-auto leading-[1.1]">
            Master Your Next Tech Interview with an{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-700 to-slate-500">
              Adaptive AI Lead
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Experience realistic, multi-turn technical and behavioral interview simulations. Real semantic reasoning, objective code execution, and evidence-backed scorecards.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to={user ? '/dashboard' : '/auth'}>
              <Button size="lg" className="px-8 font-semibold shadow-lg shadow-accent/20">
                {user ? 'Go to Dashboard' : 'Start Free Simulation'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/platform-a">
              <Button variant="outline" size="lg" className="font-semibold">
                Explore Platform A Bridge
              </Button>
            </Link>
          </div>

          {/* Social Proof Badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground font-medium">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Contextual Resume Intelligence</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Isolated Code Sandbox</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Voice & Text Multimodal Interaction</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="py-20 bg-card border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary mb-3">
              Engineered for Production Rigor
            </h2>
            <p className="text-3xl font-extrabold text-foreground sm:text-4xl tracking-tight">
              Beyond Static Question Banks & Keyword Checkers
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="p-8 hover:shadow-md transition-shadow">
              <CardContent className="p-0 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <BrainCircuit className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Adaptive Questioning</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  The interviewer investigates incomplete explanations, probes subtle misconceptions, dynamically adjusts difficulty, and never repeats questions.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8 hover:shadow-md transition-shadow">
              <CardContent className="p-0 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
                  <Terminal className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Secure Code Sandbox</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Write and execute algorithms in TypeScript, JavaScript, or Python. Runs in an isolated subprocess with strict CPU, memory, and timeout containment.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8 hover:shadow-md transition-shadow">
              <CardContent className="p-0 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Real-time Voice & Audio</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Listen to voice questions via natural speech synthesis and speak your answers with real-time transcription, backed by instant text fallback.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8 hover:shadow-md transition-shadow">
              <CardContent className="p-0 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Evidence-Based Rubrics</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Evaluates meaning rather than exact keywords. Answers are graded across technical accuracy, conceptual depth, reasoning, and communication clarity.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8 hover:shadow-md transition-shadow">
              <CardContent className="p-0 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Custom Interview Personas</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Configure your interviewer demeanor: Professional, Friendly, Challenging, or Strict. Experience different interview styles before the big day.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8 hover:shadow-md transition-shadow">
              <CardContent className="p-0 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Responsible AI & Safety</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Zero abusive or degrading responses. Built-in distress intervention automatically de-escalates and surfaces verified emergency helpline resources.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="py-20 bg-background text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-foreground sm:text-4xl tracking-tight">
            Ready to Accelerate Your Career?
          </h2>
          <p className="mt-4 text-base text-muted-foreground max-w-xl mx-auto">
            Build confidence through rigorous, realistic interview simulations today.
          </p>
          <div className="mt-8">
            <Link to={user ? '/dashboard' : '/auth'}>
              <Button size="lg" className="px-8 shadow-md">
                Get Started Now
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
