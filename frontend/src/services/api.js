const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, code = 'ERROR', details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(endpoint, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const message = payload?.error?.message || `Request failed with HTTP ${response.status}`;
    const code = payload?.error?.code || 'REQUEST_FAILED';
    throw new ApiError(message, response.status, code, payload?.error?.details);
  }

  return payload.data;
}

export const api = {
  // System health (Backend + MongoDB + Ollama)
  getHealth() {
    return request('/health');
  },

  // Resume & Candidate Profile endpoints
  uploadResumeFile(file) {
    const formData = new FormData();
    formData.append('resume', file);
    return request('/resume/upload', { method: 'POST', body: formData });
  },

  uploadResumeText(text, filename = 'pasted-resume.txt') {
    return request('/resume/upload', {
      method: 'POST',
      body: JSON.stringify({ text, filename }),
    });
  },

  listCandidates() {
    return request('/resume');
  },

  getCandidate(candidateId) {
    return request(`/resume/${candidateId}`);
  },

  updateCandidateProfile(candidateId, profile) {
    return request(`/resume/${candidateId}`, {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  },

  deleteCandidate(candidateId) {
    return request(`/resume/${candidateId}`, { method: 'DELETE' });
  },

  // Adaptive Interview endpoints
  startInterview({ candidateId, interviewType, difficulty, maxQuestions }) {
    return request('/interview/start', {
      method: 'POST',
      body: JSON.stringify({ candidateId, interviewType, difficulty, maxQuestions }),
    });
  },

  submitAnswer(sessionId, answer) {
    return request('/interview/answer', {
      method: 'POST',
      body: JSON.stringify({ sessionId, answer }),
    });
  },

  endInterview(sessionId) {
    return request('/interview/end', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
  },

  getReport(sessionId) {
    return request(`/interview/report/${sessionId}`);
  },

  // Sessions history
  listSessions() {
    return request('/sessions');
  },

  getSessionDetails(sessionId) {
    return request(`/sessions/${sessionId}`);
  },
};
