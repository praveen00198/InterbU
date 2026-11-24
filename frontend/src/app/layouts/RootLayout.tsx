import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../../components/navigation/Navbar.js';

export const RootLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-card py-6 text-center text-xs text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            &copy; {new Date().getFullYear()} InterviewGenAI. Modular Monolith Architecture & Clean DDD.
          </div>
          <div className="flex gap-4">
            <span className="hover:text-foreground cursor-pointer">WCAG 2.2 AA Accessible</span>
            <span>•</span>
            <span className="hover:text-foreground cursor-pointer">Isolated Subprocess Sandbox</span>
            <span>•</span>
            <span className="hover:text-foreground cursor-pointer">Responsible AI Guardrails</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
