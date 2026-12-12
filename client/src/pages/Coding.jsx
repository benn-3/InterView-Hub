import React, { useState, useMemo, useEffect } from 'react';
import { Filter, Code2, ArrowLeft, Terminal, Timer, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import { codingProblemsData } from '../data/codingProblems';
import { codingApi } from '../services/api';
import { getCodingProgress, setCodingStatus } from '../utils/storage';
import { useProgress } from '../hooks/useProgress';
import CodingProblemCard from '../components/practice/CodingProblemCard';
import CodingWorkspace from '../components/practice/CodingWorkspace';
import CodingInterviewRunner from '../components/practice/CodingInterviewRunner';
import '../styles/coding.css';
import '../styles/interview.css';

export default function CodingPractice() {
  const [workspaceMode, setWorkspaceMode] = useState('ide'); // ide | interview | list
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [analytics, setAnalytics] = useState(null);
  const progress = useProgress();
  const codingProgress = getCodingProgress();

  const refreshAnalytics = () => {
    codingApi
      .getAnalytics()
      .then((res) => {
        if (res?.analytics) setAnalytics(res.analytics);
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshAnalytics();
  }, []);

  const subjects = useMemo(() => {
    return Array.from(new Set(codingProblemsData.map((p) => p.subject)));
  }, []);

  const filteredProblems = useMemo(() => {
    return codingProblemsData.filter((p) => {
      if (selectedDifficulty !== 'all' && p.difficulty !== selectedDifficulty) return false;
      if (selectedSubject !== 'all' && p.subject !== selectedSubject) return false;
      return true;
    });
  }, [selectedDifficulty, selectedSubject]);

  const handleStatusChange = (problemId, status) => {
    setCodingStatus(problemId, status);
    progress.refresh();
    refreshAnalytics();
  };

  const handleSaveNote = (problemId, note) => {
    setCodingStatus(problemId, null, note);
    progress.refresh();
  };

  return (
    <div className="coding-workspace-page">
      <div>
        <Link
          to="/practice"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: 'var(--text-secondary)',
            fontSize: '0.85rem',
            marginBottom: '0.75rem',
          }}
        >
          <ArrowLeft size={16} /> Back to Practice Hub
        </Link>

        <div className="coding-topbar">
          <div>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Code2 size={26} color="var(--accent-primary)" /> Coding Interview Workspace
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
              Write solutions across Java, Python, JavaScript & C++, validate test cases, and track readiness.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '1rem',
              padding: '0.7rem 1.1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Problems</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{codingProblemsData.length}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--accent-success)' }}>Solved</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--accent-success)' }}>
                {codingProgress.solved.length}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--accent-warning)' }}>For Review</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--accent-warning)' }}>
                {codingProgress.forReview.length}
              </div>
            </div>
            {analytics?.acceptanceRate !== null && analytics?.acceptanceRate !== undefined && (
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Verified Accept</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                  {analytics.acceptanceRate}%
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="coding-mode-tabs" style={{ width: 'fit-content' }}>
        <button
          type="button"
          className={`coding-tab-btn ${workspaceMode === 'ide' ? 'active' : ''}`}
          onClick={() => setWorkspaceMode('ide')}
        >
          <Terminal size={15} /> Coding Workspace
        </button>
        <button
          type="button"
          className={`coding-tab-btn ${workspaceMode === 'interview' ? 'active' : ''}`}
          onClick={() => setWorkspaceMode('interview')}
        >
          <Timer size={15} /> Timed Coding Interview
        </button>
        <button
          type="button"
          className={`coding-tab-btn ${workspaceMode === 'list' ? 'active' : ''}`}
          onClick={() => setWorkspaceMode('list')}
        >
          <List size={15} /> Problem Cards & Notes
        </button>
      </div>

      {workspaceMode === 'ide' && (
        <CodingWorkspace
          solvedIds={codingProgress.solved}
          forReviewIds={codingProgress.forReview}
          onProgressRefresh={() => {
            progress.refresh();
            refreshAnalytics();
          }}
        />
      )}

      {workspaceMode === 'interview' && (
        <CodingInterviewRunner
          onSolvedRefresh={() => {
            progress.refresh();
            refreshAnalytics();
          }}
        />
      )}

      {workspaceMode === 'list' && (
        <>
          <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <Filter size={15} />
              <span>Filters:</span>
            </div>

            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
              }}
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
              }}
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div>
            {filteredProblems.map((p) => (
              <CodingProblemCard
                key={p.id}
                problem={p}
                isSolved={codingProgress.solved.includes(p.id)}
                isForReview={codingProgress.forReview.includes(p.id)}
                savedNote={codingProgress.notes ? codingProgress.notes[p.id] : ''}
                onStatusChange={handleStatusChange}
                onSaveNote={handleSaveNote}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
