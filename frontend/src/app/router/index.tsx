import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useAuth } from '../providers/AuthContext.js';
import { RootLayout } from '../layouts/RootLayout.js';
import { LandingPage } from '../../features/landing/LandingPage.js';
import { AuthPage } from '../../features/auth/AuthPage.js';
import { DashboardPage } from '../../features/dashboard/DashboardPage.js';
import { ProfilePage } from '../../features/candidate-profile/ProfilePage.js';
import { ResumePage } from '../../features/resume/ResumePage.js';
import { InterviewSetupPage } from '../../features/interview/InterviewSetupPage.js';
import { LiveInterviewPage } from '../../features/live-interview/LiveInterviewPage.js';
import { ReportPage } from '../../features/reports/ReportPage.js';
import { HistoryPage } from '../../features/interview-history/HistoryPage.js';
import { PlatformALaunchPage } from '../../features/learning-integration/PlatformALaunchPage.js';
import { LoadingSpinner } from '../../components/feedback/LoadingSpinner.js';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner message="Verifying authentication session..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <>{children}</>;
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'auth', element: <AuthPage /> },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'resumes',
        element: (
          <ProtectedRoute>
            <ResumePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'interview/new',
        element: (
          <ProtectedRoute>
            <InterviewSetupPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'interview/:id',
        element: (
          <ProtectedRoute>
            <LiveInterviewPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'reports/:sessionId',
        element: (
          <ProtectedRoute>
            <ReportPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'history',
        element: (
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        ),
      },
      { path: 'platform-a', element: <PlatformALaunchPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
