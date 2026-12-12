// Centralized API client for Interview Hub backend

const API_BASE = (
  import.meta.env?.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? '/api' : 'https://interview-hub-1-1dah.onrender.com/api')
).replace(/\/+$/, '');

/**
 * Universal fetch wrapper enforcing JSON headers and credentials
 */
async function request(endpoint, options = {}) {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE}${normalizedEndpoint}`;

  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
    credentials: 'include', // Mandated for HTTP-only cookie sessions
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      if (res.status === 401 && !normalizedEndpoint.includes('/auth/me')) {
        window.dispatchEvent(new CustomEvent('interview_session_expired'));
      }
      const error = new Error(data.error || `HTTP error ${res.status}`);
      error.status = res.status;
      error.details = data;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      console.warn(`[API] Network failure or server offline when reaching ${url}`);
    }
    throw err;
  }
}

// Authentication API
export const authApi = {
  getMe: () => request('/auth/me'),
  loginWithGoogle: (idToken) =>
    request('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    }),
  logout: () =>
    request('/auth/logout', {
      method: 'POST',
    }),
};

// User Profile API
export const userApi = {
  getProfile: () => request('/users/me'),
  updatePreferences: (preferences) =>
    request('/users/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify(preferences),
    }),
};

// Study Progress API
export const progressApi = {
  getProgress: () => request('/progress'),
  syncProgress: (payload) =>
    request('/progress', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  completeLesson: (lessonId) =>
    request(`/progress/lessons/${encodeURIComponent(lessonId)}/complete`, {
      method: 'POST',
      body: JSON.stringify({
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  uncompleteLesson: (lessonId) =>
    request(`/progress/lessons/${encodeURIComponent(lessonId)}/uncomplete`, {
      method: 'POST',
    }),
  addBookmark: (contentId, type = 'lesson') =>
    request('/progress/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ contentId, type }),
    }),
  removeBookmark: (contentId) =>
    request(`/progress/bookmarks/${encodeURIComponent(contentId)}`, {
      method: 'DELETE',
    }),
  clearBookmarks: () =>
    request('/progress/bookmarks', {
      method: 'DELETE',
    }),
  resetProgress: () =>
    request('/progress', {
      method: 'DELETE',
    }),
  updateCodingStatus: (problemId, status, note = null) =>
    request(`/progress/coding/${encodeURIComponent(problemId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        status,
        note,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  markSqlSolved: (problemId, query = '') =>
    request(`/progress/sql/${encodeURIComponent(problemId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        query,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  updateFlashcard: (flashcardId, status) =>
    request(`/progress/flashcards/${encodeURIComponent(flashcardId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        status,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  saveMockResult: ({ sessionId, category = 'all', scores = [] }) =>
    request('/progress/mock', {
      method: 'POST',
      body: JSON.stringify({
        sessionId,
        category,
        scores,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  getDashboardStats: (timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) =>
    request(`/progress/dashboard?timeZone=${encodeURIComponent(timeZone)}`),
  recordActivity: ({ activityType, contentId, subject, metadata }) =>
    request('/progress/activity', {
      method: 'POST',
      body: JSON.stringify({
        activityType,
        contentId,
        subject,
        metadata,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
};

// Quiz Attempts & History API
export const quizApi = {
  startSession: (sessionData) =>
    request('/quizzes/sessions', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    }),
  saveAttempt: (attemptData) =>
    request('/quizzes/attempts', {
      method: 'POST',
      body: JSON.stringify({
        ...attemptData,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  getHistory: (page = 1, subject = 'all', limit = 10) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (subject && subject !== 'all') params.append('subject', subject);
    return request(`/quizzes/history?${params.toString()}`);
  },
  getAttempt: (attemptId) =>
    request(`/quizzes/attempts/${encodeURIComponent(attemptId)}`),
  getAnalytics: () => request('/quizzes/analytics'),
};

// Spaced-Repetition Flashcard & Revision API
export const flashcardApi = {
  getDue: ({ subject = 'all', topicId = 'all', mode = 'due', maxNew = 15, limit = 50 } = {}) => {
    const params = new URLSearchParams({
      mode,
      maxNew: String(maxNew),
      limit: String(limit),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (subject && subject !== 'all') params.append('subject', subject);
    if (topicId && topicId !== 'all') params.append('topicId', topicId);
    return request(`/flashcards/due?${params.toString()}`);
  },
  getStats: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return request(`/flashcards/stats?timeZone=${encodeURIComponent(tz)}`);
  },
  getSubjects: () => request('/flashcards/subjects'),
  submitReview: ({ flashcardId, rating, clientEventId = null, sessionId = null }) =>
    request('/flashcards/reviews', {
      method: 'POST',
      body: JSON.stringify({
        flashcardId,
        rating,
        clientEventId,
        sessionId,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  syncReviews: (events = []) =>
    request('/flashcards/sync', {
      method: 'POST',
      body: JSON.stringify({
        events,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  getHistory: (page = 1, subject = 'all', limit = 20) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (subject && subject !== 'all') params.append('subject', subject);
    return request(`/flashcards/history?${params.toString()}`);
  },
  getActiveSession: () => request('/flashcards/sessions/active'),
  startSession: ({ sessionId, subject = 'all', topicId = 'all', mode = 'due', cardIds = [] }) =>
    request('/flashcards/sessions', {
      method: 'POST',
      body: JSON.stringify({ sessionId, subject, topicId, mode, cardIds }),
    }),
  updateSession: (sessionId, updates) =>
    request(`/flashcards/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),
};

// Personalized Learning, Interview Readiness & Study Plan API
export const learningApi = {
  getProfile: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return request(`/learning/profile?timeZone=${encodeURIComponent(tz)}`);
  },
  getReadiness: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return request(`/learning/readiness?timeZone=${encodeURIComponent(tz)}`);
  },
  getRecommendations: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return request(`/learning/recommendations?timeZone=${encodeURIComponent(tz)}`);
  },
  getPlan: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return request(`/learning/plan?timeZone=${encodeURIComponent(tz)}`);
  },
  generatePlan: ({ durationMinutes = 60, focusSubject = 'all', preserveCompleted = true }) =>
    request('/learning/plan', {
      method: 'POST',
      body: JSON.stringify({
        durationMinutes,
        focusSubject,
        preserveCompleted,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  updatePlanTask: (taskId, completed, actualMinutes = null) =>
    request(`/learning/plan/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        completed,
        actualMinutes,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  getAnalytics: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return request(`/learning/analytics?timeZone=${encodeURIComponent(tz)}`);
  },
  getRolePreparation: (roleId = 'swe', { companyId = null, saveTarget = false } = {}) => {
    const params = new URLSearchParams({
      saveTarget: saveTarget ? 'true' : 'false',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (companyId) params.append('companyId', companyId);
    return request(`/learning/roles/${encodeURIComponent(roleId)}?${params.toString()}`);
  },
  startDiagnostic: ({ subjects = [], difficulty = 'all', questionCount = 10, submissionId = null }) =>
    request('/learning/diagnostic', {
      method: 'POST',
      body: JSON.stringify({
        subjects,
        difficulty,
        questionCount,
        ...(submissionId ? { submissionId } : {}),
      }),
    }),
};

// Phase 6: AI Mock Interviews & Adaptive Interview Simulation API
export const interviewApi = {
  startSession: (config = {}) =>
    request('/interviews/sessions', {
      method: 'POST',
      body: JSON.stringify({
        ...config,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  listSessions: (limit = 20, skip = 0, status = null) => {
    const params = new URLSearchParams({ limit: String(limit), skip: String(skip) });
    if (status) params.append('status', status);
    return request(`/interviews/sessions?${params.toString()}`);
  },
  getSession: (sessionId) =>
    request(`/interviews/sessions/${encodeURIComponent(sessionId)}`),
  submitAnswer: (sessionId, { questionId, answerText, submissionEventId }) =>
    request(`/interviews/sessions/${encodeURIComponent(sessionId)}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        questionId,
        answerText,
        submissionEventId,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  skipQuestion: (sessionId, { questionId, submissionEventId }) =>
    request(`/interviews/sessions/${encodeURIComponent(sessionId)}/evaluate`, {
      method: 'POST',
      body: JSON.stringify({
        questionId,
        skip: true,
        submissionEventId,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  submitFollowUp: (sessionId, { questionId, followUpAnswer }) =>
    request(`/interviews/sessions/${encodeURIComponent(sessionId)}/follow-up`, {
      method: 'POST',
      body: JSON.stringify({ questionId, followUpAnswer }),
    }),
  updateStatus: (sessionId, status) =>
    request(`/interviews/sessions/${encodeURIComponent(sessionId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  getAnalytics: () => request('/interviews/analytics'),
};

// Phase 7: Coding Interview Workspace & Execution Sandbox API
export const codingApi = {
  listProblems: ({ difficulty = 'all', subject = 'all', tag = '' } = {}) => {
    const params = new URLSearchParams();
    if (difficulty && difficulty !== 'all') params.append('difficulty', difficulty);
    if (subject && subject !== 'all') params.append('subject', subject);
    if (tag) params.append('tag', tag);
    const qs = params.toString();
    return request(`/coding/problems${qs ? `?${qs}` : ''}`);
  },
  getProblemDetail: (problemId) =>
    request(`/coding/problems/${encodeURIComponent(problemId)}`),
  executeCode: ({ problemId, language, sourceCode, includeAiReview = false }) =>
    request('/coding/execute', {
      method: 'POST',
      body: JSON.stringify({ problemId, language, sourceCode, includeAiReview }),
    }),
  submitSolution: ({
    problemId,
    language,
    sourceCode,
    submissionEventId,
    includeAiReview = true,
  }) =>
    request('/coding/submit', {
      method: 'POST',
      body: JSON.stringify({
        problemId,
        language,
        sourceCode,
        submissionEventId,
        includeAiReview,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  startInterview: (config = {}) =>
    request('/coding/interviews', {
      method: 'POST',
      body: JSON.stringify(config),
    }),
  listInterviews: (limit = 20, skip = 0) =>
    request(`/coding/interviews?limit=${limit}&skip=${skip}`),
  getInterview: (sessionId) =>
    request(`/coding/interviews/${encodeURIComponent(sessionId)}`),
  updateInterview: (sessionId, updates = {}) =>
    request(`/coding/interviews/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...updates,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    }),
  getAnalytics: () => request('/coding/analytics'),
};
