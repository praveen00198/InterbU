import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';

const InterviewContext = createContext(null);

/**
 * Provides shared candidate list, active candidate selection, and local LLM/DB health status.
 */
export function InterviewProvider({ children }) {
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState(
    () => localStorage.getItem('interviewgenai_candidate_id') || ''
  );
  const [health, setHealth] = useState(null);
  const [loadingCandidates, setLoadingCandidates] = useState(true);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await api.getHealth();
      setHealth(data);
    } catch {
      setHealth({ status: 'DOWN', database: 'unknown', llm: { available: false } });
    }
  }, []);

  const refreshCandidates = useCallback(async () => {
    setLoadingCandidates(true);
    try {
      const list = await api.listCandidates();
      setCandidates(list);
      if (list.length > 0 && !list.some((c) => c.candidateId === selectedCandidateId)) {
        const firstId = list[0].candidateId;
        setSelectedCandidateId(firstId);
        localStorage.setItem('interviewgenai_candidate_id', firstId);
      }
    } catch {
      setCandidates([]);
    } finally {
      setLoadingCandidates(false);
    }
  }, [selectedCandidateId]);

  const selectCandidate = useCallback((candidateId) => {
    setSelectedCandidateId(candidateId);
    if (candidateId) {
      localStorage.setItem('interviewgenai_candidate_id', candidateId);
    } else {
      localStorage.removeItem('interviewgenai_candidate_id');
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    refreshCandidates();
  }, [refreshHealth, refreshCandidates]);

  const selectedCandidate =
    candidates.find((c) => c.candidateId === selectedCandidateId) || null;

  return (
    <InterviewContext.Provider
      value={{
        candidates,
        selectedCandidate,
        selectedCandidateId,
        selectCandidate,
        refreshCandidates,
        health,
        refreshHealth,
        loadingCandidates,
      }}
    >
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const ctx = useContext(InterviewContext);
  if (!ctx) {
    throw new Error('useInterview must be used inside InterviewProvider');
  }
  return ctx;
}
