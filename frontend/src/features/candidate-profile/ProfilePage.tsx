import React, { useState, useEffect } from 'react';
import { useAuth } from '../../app/providers/AuthContext.js';
import { api } from '../../services/api/client.js';
import { Button } from '../../components/ui/Button.js';
import { Input, Textarea } from '../../components/ui/Input.js';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { CheckCircle2, User, Plus, X } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [headline, setHeadline] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [experienceTier, setExperienceTier] = useState<'entry' | 'mid' | 'senior' | 'lead'>('entry');
  const [targetRoles, setTargetRoles] = useState<string[]>([]);
  const [newRoleInput, setNewRoleInput] = useState('');
  const [primarySkills, setPrimarySkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [summary, setSummary] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (profile) {
      setHeadline(profile.headline || '');
      setExperienceYears(profile.experienceYears || 0);
      setExperienceTier(profile.experienceTier || 'entry');
      setTargetRoles(profile.targetRoles || []);
      setPrimarySkills(profile.primarySkills || []);
      setSummary(profile.summary || '');
    }
  }, [profile]);

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRoleInput.trim() && !targetRoles.includes(newRoleInput.trim())) {
      setTargetRoles([...targetRoles, newRoleInput.trim()]);
      setNewRoleInput('');
    }
  };

  const handleRemoveRole = (role: string) => {
    setTargetRoles(targetRoles.filter((r) => r !== role));
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSkillInput.trim() && !primarySkills.includes(newSkillInput.trim())) {
      setPrimarySkills([...primarySkills, newSkillInput.trim()]);
      setNewSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setPrimarySkills(primarySkills.filter((s) => s !== skill));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await api.updateProfile({
        headline,
        experienceYears,
        experienceTier,
        targetRoles,
        primarySkills,
        summary,
      });
      await refreshProfile();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update profile', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
          <User className="w-6 h-6 text-primary" />
          Candidate Profile
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your professional background and target roles calibrate the AI interviewer's questioning baseline.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Profile saved successfully!</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Professional Details</CardTitle>
          <CardDescription>
            Specify your experience level and desired software engineering disciplines.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6">
            <Input
              label="Professional Headline"
              placeholder="e.g. Senior Backend Architect | Distributed Systems & Node.js"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Years of Experience"
                type="number"
                min={0}
                max={50}
                value={experienceYears}
                onChange={(e) => setExperienceYears(parseInt(e.target.value, 10) || 0)}
              />

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground">
                  Experience Tier
                </label>
                <select
                  value={experienceTier}
                  onChange={(e) => setExperienceTier(e.target.value as any)}
                  className="block w-full rounded-lg border border-border bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="entry">Entry Level (0 - 2 Years)</option>
                  <option value="mid">Mid Level (2 - 5 Years)</option>
                  <option value="senior">Senior Level (5 - 8 Years)</option>
                  <option value="lead">Staff / Lead Level (8+ Years)</option>
                </select>
              </div>
            </div>

            {/* Target Roles */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                Target Roles
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {targetRoles.map((role) => (
                  <Badge key={role} variant="secondary" className="gap-1 py-1 px-3">
                    {role}
                    <button
                      type="button"
                      onClick={() => handleRemoveRole(role)}
                      className="hover:text-destructive cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Fullstack Engineer"
                  value={newRoleInput}
                  onChange={(e) => setNewRoleInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddRole(e); } }}
                  className="flex-1 rounded-lg border border-border bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddRole}>
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </div>
            </div>

            {/* Primary Skills */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                Primary Technologies & Skills
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {primarySkills.map((skill) => (
                  <Badge key={skill} variant="primary" className="gap-1 py-1 px-3">
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="hover:text-destructive cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. TypeScript, Redis, Docker"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(e); } }}
                  className="flex-1 rounded-lg border border-border bg-card px-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddSkill}>
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </div>
            </div>

            <Textarea
              label="Professional Summary"
              rows={4}
              placeholder="Brief summary of your background, architectural focus, and engineering achievements..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" size="md" isLoading={isSaving}>
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
