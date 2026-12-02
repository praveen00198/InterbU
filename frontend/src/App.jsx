import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { InterviewProvider } from './hooks/useInterviewContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { UploadPage } from './pages/UploadPage.jsx';
import { ProfilePreviewPage } from './pages/ProfilePreviewPage.jsx';
import { InterviewSetupPage } from './pages/InterviewSetupPage.jsx';
import { InterviewChatPage } from './pages/InterviewChatPage.jsx';
import { ReportPage } from './pages/ReportPage.jsx';
import { PastSessionsPage } from './pages/PastSessionsPage.jsx';

export function App() {
  return (
    <BrowserRouter>
      <InterviewProvider>
        <div className="min-h-screen flex flex-col bg-background">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<UploadPage />} />
              <Route path="/profile" element={<ProfilePreviewPage />} />
              <Route path="/profile/:candidateId" element={<ProfilePreviewPage />} />
              <Route path="/setup" element={<InterviewSetupPage />} />
              <Route path="/interview/:sessionId" element={<InterviewChatPage />} />
              <Route path="/report/:sessionId" element={<ReportPage />} />
              <Route path="/sessions" element={<PastSessionsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </InterviewProvider>
    </BrowserRouter>
  );
}

export default App;
