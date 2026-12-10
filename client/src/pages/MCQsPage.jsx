import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Filter,
  Brain,
  Timer,
  BarChart3,
  BookOpen
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { mcqsData } from '../data/mcqs';
import { CURRICULUM_SUBJECTS, matchesSubject } from '../contentRegistry';
import { getMCQProgress, saveMCQAttempt } from '../utils/storage';
import { quizApi } from '../services/api';
import { useProgress } from '../hooks/useProgress';
import MCQCard from '../components/practice/MCQCard';
import QuizAssessmentRunner from '../components/practice/QuizAssessmentRunner';
import QuizHistoryPanel from '../components/practice/QuizHistoryPanel';

export default function MCQsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode');
  const initialSubject = searchParams.get('subject') || 'all';

  const [activeMode, setActiveMode] = useState(
    ['browse', 'assessment', 'history'].includes(initialMode) ? initialMode : 'browse'
  );
  const [selectedSubject, setSelectedSubject] = useState(initialSubject);
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const progress = useProgress();
  const mcqProgress = getMCQProgress();

  const filteredMCQs = useMemo(() => {
    return mcqsData.filter((m) => {
      if (selectedSubject !== 'all' && !matchesSubject(m.subject, selectedSubject)) return false;
      if (selectedDifficulty !== 'all' && m.difficulty !== selectedDifficulty) return false;
      return true;
    });
  }, [selectedSubject, selectedDifficulty]);

  const handleModeChange = (mode) => {
    setActiveMode(mode);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('mode', mode);
    setSearchParams(nextParams, { replace: true });
  };

  const handleAttempt = (questionId, selectedIdx, isCorrect) => {
    saveMCQAttempt(questionId, selectedIdx, isCorrect);
    const questionObj = mcqsData.find((m) => m.id === questionId);
    quizApi.saveAttempt({
      quizId: `mcq_${questionId}`,
      subject: questionObj?.subject || (selectedSubject !== 'all' ? selectedSubject : 'MCQs'),
      mode: 'practice',
      totalQuestions: 1,
      answers: [{ questionId, selectedOption: selectedIdx }]
    }).catch(() => {});
    progress.refresh();
  };

  const handleAssessmentComplete = () => {
    progress.refresh();
    setHistoryRefreshKey((k) => k + 1);
  };

  const attemptedCount = Object.keys(mcqProgress.attempted || {}).length;
  const accuracy = attemptedCount > 0
    ? Math.round(((mcqProgress.correctCount || 0) / attemptedCount) * 100)
    : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <Link to="/practice" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
          <ArrowLeft size={16} /> Back to Practice Hub
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Interview MCQs &amp; Assessments</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Browse topic MCQs, launch timed server-graded assessments, and review your accuracy analytics
            </p>
          </div>

          {/* Real-time browse progress indicator */}
          <div style={{
            display: 'flex',
            gap: '1rem',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            flexWrap: 'wrap'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Attempted</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{attemptedCount} / {mcqsData.length}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-success)' }}>Correct</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-success)' }}>{mcqProgress.correctCount || 0}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-danger)' }}>Incorrect</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-danger)' }}>{mcqProgress.incorrectCount || 0}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>Accuracy</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-secondary)' }}>{accuracy}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem' }}>
        {[
          { id: 'browse', label: 'Browse & Practice', icon: BookOpen },
          { id: 'assessment', label: 'Timed Assessment', icon: Timer },
          { id: 'history', label: 'Quiz History & Analytics', icon: BarChart3 }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleModeChange(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1.15rem',
                borderRadius: 'var(--radius-md)',
                background: active ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                color: active ? '#ffffff' : 'var(--text-secondary)',
                border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* MODE 1: BROWSE & PRACTICE */}
      {activeMode === 'browse' && (
        <>
          <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <Filter size={15} />
                <span>Filters ({filteredMCQs.length}):</span>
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
                  fontSize: '0.85rem'
                }}
              >
                <option value="all">All Subjects</option>
                {CURRICULUM_SUBJECTS.map((s) => (
                  <option key={s.slug} value={s.slug}>{s.shortTitle}</option>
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
                  fontSize: '0.85rem'
                }}
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleModeChange('assessment')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.95rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-primary-light)',
                color: 'var(--accent-primary)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                fontWeight: 700,
                fontSize: '0.825rem',
                cursor: 'pointer'
              }}
            >
              <Brain size={15} />
              <span>Launch Timed Quiz</span>
            </button>
          </div>

          <div>
            {filteredMCQs.map((q) => (
              <MCQCard
                key={q.id}
                question={q}
                savedAttempt={mcqProgress.attempted ? mcqProgress.attempted[q.id] : null}
                onAttempt={handleAttempt}
              />
            ))}
          </div>
        </>
      )}

      {/* MODE 2: TIMED ASSESSMENT RUNNER */}
      {activeMode === 'assessment' && (
        <QuizAssessmentRunner
          initialSubject={selectedSubject}
          onAssessmentComplete={handleAssessmentComplete}
        />
      )}

      {/* MODE 3: QUIZ HISTORY & ANALYTICS */}
      {activeMode === 'history' && (
        <QuizHistoryPanel refreshKey={historyRefreshKey} />
      )}
    </div>
  );
}
