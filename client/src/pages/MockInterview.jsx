import React, { useState, useEffect, useCallback } from 'react';
import {
  Bot,
  History,
  BarChart3,
  BookOpen,
  Play,
  FileText,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  WifiOff,
  Loader2,
} from 'lucide-react';
import { interviewApi } from '../services/api';
import { interviewQuestionsData } from '../data/interviewQuestions';
import { getLocalInterviewHistory } from '../utils/storage';
import { RUBRIC_DIMENSIONS } from '../../../shared/utils/interviewSimulationEngine';
import AIInterviewRunner from '../components/practice/AIInterviewRunner';
import MockInterviewCard from '../components/practice/MockInterviewCard';
import ProgressBar from '../components/common/ProgressBar';
import '../styles/interview.css';

export default function MockInterview() {
  const [activeTab, setActiveTab] = useState('simulator'); // simulator | history | analytics | classic
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaOffline, setMetaOffline] = useState(false);
  const [selectedSessionToLoad, setSelectedSessionToLoad] = useState(null);
  const [loadingSessionId, setLoadingSessionId] = useState(null);

  // Classic self-practice filter state
  const [classicCategory, setClassicCategory] = useState('all');

  const fetchHistoryAndAnalytics = useCallback(async () => {
    setLoadingMeta(true);
    setMetaOffline(false);
    try {
      const [sessRes, analyticsRes] = await Promise.all([
        interviewApi.listSessions(25, 0),
        interviewApi.getAnalytics(),
      ]);
      const serverSessions = Array.isArray(sessRes?.sessions) ? sessRes.sessions : [];
      const localOnly = getLocalInterviewHistory().filter(
        (l) => !serverSessions.some((s) => s.sessionId === l.sessionId)
      );
      setSessions([...serverSessions, ...localOnly]);
      setAnalytics(analyticsRes?.analytics || null);
    } catch {
      setMetaOffline(true);
      setSessions(getLocalInterviewHistory());
      setAnalytics(null);
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    fetchHistoryAndAnalytics();
  }, [fetchHistoryAndAnalytics]);

  const handleOpenSession = async (summary) => {
    if (summary.offlineOnly || summary.questions) {
      setSelectedSessionToLoad({ ...summary });
      setActiveTab('simulator');
      return;
    }
    setLoadingSessionId(summary.sessionId);
    try {
      const res = await interviewApi.getSession(summary.sessionId);
      if (res?.session) {
        setSelectedSessionToLoad(res.session);
        setActiveTab('simulator');
      }
    } catch {
      // ignore
    } finally {
      setLoadingSessionId(null);
    }
  };

  const classicCategories = ['all', ...Array.from(new Set(interviewQuestionsData.map((q) => q.subject)))];
  const classicPool =
    classicCategory === 'all'
      ? interviewQuestionsData.slice(0, 15)
      : interviewQuestionsData.filter((q) => q.subject === classicCategory).slice(0, 15);

  return (
    <div className="interview-hub-page">
      {/* Header & Navigation Tabs */}
      <div className="interview-header-bar">
        <div>
          <h1 style={{ fontSize: '1.75rem', display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Bot size={26} color="var(--accent-primary)" /> Adaptive AI Mock Interview Simulator
          </h1>
          <p style={{ fontSize: '0.92rem', marginTop: '0.25rem' }}>
            Practice realistic role & company rounds with 5-dimension rubric evaluation, follow-up probes, and readiness tracking.
          </p>
        </div>

        <div className="interview-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            className={`interview-tab-btn ${activeTab === 'simulator' ? 'active' : ''}`}
            onClick={() => setActiveTab('simulator')}
          >
            <Play size={15} /> Live Simulator
          </button>
          <button
            type="button"
            role="tab"
            className={`interview-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('history');
              fetchHistoryAndAnalytics();
            }}
          >
            <History size={15} /> History ({sessions.length})
          </button>
          <button
            type="button"
            role="tab"
            className={`interview-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('analytics');
              fetchHistoryAndAnalytics();
            }}
          >
            <BarChart3 size={15} /> Analytics
          </button>
          <button
            type="button"
            role="tab"
            className={`interview-tab-btn ${activeTab === 'classic' ? 'active' : ''}`}
            onClick={() => setActiveTab('classic')}
          >
            <BookOpen size={15} /> Question Bank Mode
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE ADAPTIVE SIMULATOR */}
      {activeTab === 'simulator' && (
        <AIInterviewRunner
          resumeSession={selectedSessionToLoad}
          onSessionComplete={() => {
            setSelectedSessionToLoad(null);
            fetchHistoryAndAnalytics();
          }}
          onSessionPaused={() => {
            setSelectedSessionToLoad(null);
            fetchHistoryAndAnalytics();
          }}
        />
      )}

      {/* TAB 2: SESSION HISTORY */}
      {activeTab === 'history' && (
        <div className="interview-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.15rem' }}>Interview Session History</h2>
            {metaOffline && (
              <span className="interview-badge offline">
                <WifiOff size={13} /> Showing local offline sessions only
              </span>
            )}
          </div>

          {loadingMeta ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Loader2 size={22} className="spin" /> Loading interview history...
            </div>
          ) : sessions.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <p style={{ marginBottom: '0.85rem' }}>No mock interview sessions recorded yet.</p>
              <button
                type="button"
                className="interview-btn-primary"
                onClick={() => setActiveTab('simulator')}
              >
                Start Your First Adaptive Interview
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {sessions.map((s) => (
                <div
                  key={s.sessionId}
                  style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                      <strong style={{ fontSize: '0.96rem' }}>
                        {(s.interviewType || s.config?.interviewType || 'technical').replace('_', ' ').toUpperCase()} —{' '}
                        {(s.targetRoleId || 'swe').toUpperCase()}
                      </strong>
                      {s.companyName && (
                        <span className="interview-chip neutral">{s.companyName}</span>
                      )}
                      <span
                        className={`interview-badge ${
                          s.status === 'completed' ? 'ai' : 'fallback'
                        }`}
                      >
                        {s.status}
                      </span>
                      {s.evaluationMode === 'ai_provider' ? (
                        <span className="interview-badge ai">
                          <Sparkles size={12} /> AI
                        </span>
                      ) : (
                        <span className="interview-badge fallback">Rule-Based</span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {new Date(s.completedAt || s.updatedAt || s.startedAt).toLocaleDateString()} •{' '}
                      {s.answeredCount ?? (s.answers || []).length}/{s.questionCount ?? s.config?.questionCount ?? 5} questions
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    {s.status === 'completed' && (
                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ fontSize: '1.1rem', color: 'var(--accent-primary)' }}>
                          {(Number(s.finalScore) || 0).toFixed(1)}/10
                        </strong>
                      </div>
                    )}
                    <button
                      type="button"
                      className="interview-btn-secondary"
                      onClick={() => handleOpenSession(s)}
                      disabled={loadingSessionId === s.sessionId}
                    >
                      <FileText size={14} />{' '}
                      {s.status === 'completed' ? 'View Report' : 'Resume Interview'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {loadingMeta ? (
            <div className="interview-panel" style={{ padding: '2rem', textAlign: 'center' }}>
              <Loader2 size={22} className="spin" /> Calculating interview analytics...
            </div>
          ) : !analytics || analytics.completedSessions === 0 ? (
            <div className="interview-panel" style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ marginBottom: '0.85rem' }}>
                Complete at least one mock interview session to unlock performance trends, rubric averages, and gap analysis.
              </p>
              <button
                type="button"
                className="interview-btn-primary"
                onClick={() => setActiveTab('simulator')}
              >
                Launch Mock Interview
              </button>
            </div>
          ) : (
            <>
              <div className="interview-summary-cards">
                <div className="interview-stat-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Completed Sessions</span>
                  <strong style={{ fontSize: '1.5rem' }}>{analytics.completedSessions}</strong>
                </div>
                <div className="interview-stat-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Average Score</span>
                  <strong style={{ fontSize: '1.5rem', color: 'var(--accent-primary)' }}>
                    {analytics.averageScore}/10
                  </strong>
                </div>
                <div className="interview-stat-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Best Score</span>
                  <strong style={{ fontSize: '1.5rem', color: '#34d399' }}>{analytics.bestScore}/10</strong>
                </div>
                <div className="interview-stat-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Trend vs Prior Avg</span>
                  <strong style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <TrendingUp size={18} />
                    {analytics.improvementDelta === null
                      ? 'Need 2+ sessions'
                      : `${analytics.improvementDelta >= 0 ? '+' : ''}${analytics.improvementDelta}`}
                  </strong>
                </div>
              </div>

              <div className="interview-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.05rem' }}>5-Dimension Rubric Profile</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Evaluations: {analytics.aiEvaluatedAnswers} AI • {analytics.fallbackEvaluatedAnswers} Rule-Based
                  </span>
                </div>
                <div className="interview-rubric-grid">
                  {RUBRIC_DIMENSIONS.map((dim) => {
                    const val = Number(analytics.rubricAverages?.[dim.key] || 0);
                    return (
                      <div key={dim.key} className="interview-rubric-cell">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.35rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{dim.label}</span>
                          <strong>{val.toFixed(1)}/10</strong>
                        </div>
                        <ProgressBar progress={(val / 10) * 100} height={6} />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="interview-two-col">
                <div className="interview-panel">
                  <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>Subject Performance Breakdown</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {(analytics.subjectBreakdown || []).map((sb) => (
                      <div key={sb.slug}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.25rem' }}>
                          <span>{sb.subject} ({sb.questionsAnswered} Qs)</span>
                          <strong>{sb.averageScore}/10</strong>
                        </div>
                        <ProgressBar progress={(sb.averageScore / 10) * 100} height={6} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="interview-panel">
                  <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
                    <AlertTriangle size={17} color="#fbbf24" /> Most Common Knowledge Gaps
                  </h3>
                  {(analytics.commonWeaknesses || []).length === 0 ? (
                    <p style={{ fontSize: '0.86rem' }}>No repeated concept gaps recorded yet.</p>
                  ) : (
                    <div className="interview-concept-chips">
                      {analytics.commonWeaknesses.map((w) => (
                        <span key={w.concept} className="interview-chip missing">
                          {w.concept} ({w.count}x)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: CLASSIC SELF-PRACTICE QUESTION BANK MODE (Preserves Existing Feature) */}
      {activeTab === 'classic' && (
        <div className="interview-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.1rem' }}>Quick Self-Assessment Question Bank</h2>
              <p style={{ fontSize: '0.84rem' }}>
                Browse canonical technical interview prompts directly for rapid self-grading drills.
              </p>
            </div>
            <select
              className="interview-select"
              style={{ width: 'auto', minWidth: '180px' }}
              value={classicCategory}
              onChange={(e) => setClassicCategory(e.target.value)}
            >
              {classicCategories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Subjects' : c}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {classicPool.map((q) => (
              <MockInterviewCard key={q.id} question={q} onScoreChange={() => {}} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
