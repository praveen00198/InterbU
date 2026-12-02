import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Cpu, Upload, UserCheck, PlayCircle, History } from 'lucide-react';
import { useInterview } from '../hooks/useInterviewContext.jsx';

export function Navbar() {
  const location = useLocation();
  const { health, selectedCandidateId } = useInterview();

  const navItems = [
    { to: '/', label: 'Upload Resume', icon: Upload },
    {
      to: selectedCandidateId ? `/profile/${selectedCandidateId}` : '/profile',
      label: 'Profile Preview',
      icon: UserCheck,
    },
    { to: '/setup', label: 'Start Interview', icon: PlayCircle },
    { to: '/sessions', label: 'Past Sessions', icon: History },
  ];

  const llmAvailable = health?.llm?.available;
  const llmMode = health?.llm?.mode;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-border no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 font-extrabold text-lg text-foreground">
          <span className="p-2 rounded-xl bg-primary text-white">
            <Cpu className="w-5 h-5" aria-hidden="true" />
          </span>
          <span>InterviewGenAI</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to.split('/').slice(0, 2).join('/'));

            return (
              <Link
                key={item.label}
                to={item.to}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold border ${
              llmAvailable
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${llmAvailable ? 'bg-emerald-500' : 'bg-amber-500'}`}
              aria-hidden="true"
            />
            {llmAvailable
              ? llmMode === 'mock'
                ? 'Mock LLM Mode'
                : `Ollama: ${health?.llm?.model || 'llama3'}`
              : 'Ollama Offline'}
          </span>
        </div>
      </div>

      {/* Mobile Nav */}
      <nav aria-label="Mobile" className="md:hidden flex border-t border-border overflow-x-auto px-2 py-1.5 gap-1">
        {navItems.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className="whitespace-nowrap px-3 py-1.5 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
