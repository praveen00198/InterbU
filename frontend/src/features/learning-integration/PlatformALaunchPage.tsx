import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api/client.js';
import { CompactLearningContext } from '../../types/index.js';
import { Button } from '../../components/ui/Button.js';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import {
  Link2,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Play,
  BookOpen,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

export const PlatformALaunchPage: React.FC = () => {
  const [launchToken, setLaunchToken] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [verifiedPayload, setVerifiedPayload] = useState<{
    assessmentSessionId: string;
    redirectUrl: string;
    learningContext: CompactLearningContext;
  } | null>(null);

  const navigate = useNavigate();

  const handleGenerateTestToken = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await api.generateTestLaunchToken();
      setLaunchToken(res.launchToken);
    } catch (err: any) {
      setError(err.message || 'Failed to mint test token');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleVerifyAndLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!launchToken.trim()) return;

    setIsVerifying(true);
    setError(null);

    try {
      const res = await api.launchPlatformA(launchToken.trim());
      setVerifiedPayload(res);
    } catch (err: any) {
      setError(err.message || 'Token verification failed. Check HMAC signature or expiration.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-3">
          <Link2 className="w-3.5 h-3.5" />
          <span>Platform A (LMS) Assessment Bridge</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          External Assessment Launch Protocol
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Verify and simulate post-module skill assessment handoffs using cryptographically signed, short-lived HMAC launch tokens.
        </p>
      </div>

      {/* Protocol Architecture Banner */}
      <Card className="p-6 bg-slate-900 text-slate-100 border-slate-800 space-y-4">
        <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Zero-Trust Security Contract</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Platform A mints a single-use token signed with a shared HMAC-SHA256 secret. It carries only a compact Learning Context Package (course title, module objectives) with a 300-second TTL. Platform B verifies the cryptographic signature, blocks replay attacks via nonces, and initiates a targeted assessment.
        </p>
      </Card>

      {/* Token Verification Form */}
      <Card className="p-6 space-y-6">
        <CardHeader className="p-0">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary" />
            Launch Token Verification Console
          </CardTitle>
          <CardDescription className="text-xs">
            Generate a sample signed token or paste a launch token received from Platform A.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0 space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleGenerateTestToken}
              isLoading={isGenerating}
              className="text-xs gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Generate Signed Platform A Token (Demo)
            </Button>
          </div>

          <form onSubmit={handleVerifyAndLaunch} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Signed Token Payload (<code className="font-mono text-primary">&lt;base64&gt;.&lt;hmac_sha256&gt;</code>):
              </label>
              <textarea
                value={launchToken}
                onChange={(e) => setLaunchToken(e.target.value)}
                rows={3}
                placeholder="eyJhbGciOiJIUzI1NiJ9...3a8f9c1"
                className="w-full rounded-lg border border-border bg-slate-950 font-mono text-xs text-slate-200 p-3 outline-none focus:ring-2 focus:ring-primary/20"
                required
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-destructive flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full font-semibold"
              isLoading={isVerifying}
              disabled={!launchToken.trim()}
            >
              Verify Token & Authorize Assessment Session
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Verified Launch Preview */}
      {verifiedPayload && (
        <Card className="p-6 border-emerald-200 bg-emerald-50/40 space-y-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Token Cryptographically Verified</span>
            </div>
            <Badge variant="success">Single-Use Nonce Consumed</Badge>
          </div>

          <div className="space-y-3 text-xs text-slate-800">
            <div>
              <span className="font-semibold text-muted-foreground uppercase text-[10px]">Module Title:</span>
              <div className="text-base font-bold text-foreground">
                {verifiedPayload.learningContext.moduleTitle}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Course: {verifiedPayload.learningContext.courseTitle} ({verifiedPayload.learningContext.courseId})
              </p>
            </div>

            <div>
              <span className="font-semibold text-muted-foreground uppercase text-[10px]">
                Targeted Learning Objectives:
              </span>
              <ul className="list-disc list-inside mt-1 space-y-0.5 text-xs">
                {verifiedPayload.learningContext.learningObjectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate(verifiedPayload.redirectUrl)}
            >
              <Play className="w-4 h-4 mr-2 fill-current" />
              Enter Scoped Assessment Simulation
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
