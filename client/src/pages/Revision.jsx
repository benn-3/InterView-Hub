import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Star,
  CheckCircle2,
  BookOpen,
  Code2,
  Database,
  ArrowRight,
  Flame,
  AlertTriangle,
  Layers,
  Clock,
  Play,
  Calendar
} from 'lucide-react';
import { allTopics } from '../utils/markdownLoader';
import { getTopicById, matchesSubject } from '../contentRegistry';
import { flashcardsData } from '../data/flashcards';
import { getFlashcardSrsMap, getFlashcardLocalLogs, getStreakData } from '../utils/storage';
import {
  classifyCardSchedule,
  computeRevisionDashboardStats,
  isFrequentlyForgotten,
  formatIntervalLabel
} from '../../../shared/utils/spacedRepetition';
import { sqlProblemsData } from '../data/sqlProblems';
import { codingProblemsData } from '../data/codingProblems';
import { interviewQuestionsData } from '../data/interviewQuestions';
import CodeBlock from '../components/markdown/CodeBlock';
import DifficultyBadge from '../components/common/DifficultyBadge';

export default function RevisionMode() {
  const [activeTab, setActiveTab] = useState('spaced');
  const [srsSubject, setSrsSubject] = useState('all');
  const [srsTopic, setSrsTopic] = useState('all');
  const [srsVersion, setSrsVersion] = useState(0);

  React.useEffect(() => {
    const onUpdate = () => setSrsVersion((v) => v + 1);
    window.addEventListener('interview_storage_updated', onUpdate);
    return () => window.removeEventListener('interview_storage_updated', onUpdate);
  }, []);

  const srsMap = useMemo(() => {
    void srsVersion;
    return getFlashcardSrsMap();
  }, [srsVersion]);

  const revisionStats = useMemo(() => {
    return computeRevisionDashboardStats({
      cards: flashcardsData,
      progressMap: srsMap,
      reviewLogs: getFlashcardLocalLogs(),
      currentStreak: getStreakData().currentStreak || 0
    });
  }, [srsMap]);

  const srsSubjects = useMemo(() => Array.from(new Set(flashcardsData.map((c) => c.subject))), []);

  const availableTopics = useMemo(() => {
    const ids = new Set(
      flashcardsData
        .filter((c) => srsSubject === 'all' || matchesSubject(c.subject, srsSubject))
        .map((c) => c.relatedTopicId)
        .filter(Boolean)
    );
    return allTopics.filter((t) => ids.has(t.id));
  }, [srsSubject]);

  const filteredFlashcards = useMemo(() => {
    return flashcardsData.filter((c) => {
      if (srsSubject !== 'all' && !matchesSubject(c.subject, srsSubject)) return false;
      if (srsTopic !== 'all' && c.relatedTopicId !== srsTopic) return false;
      return true;
    });
  }, [srsSubject, srsTopic]);

  const overdueCards = useMemo(
    () => filteredFlashcards.filter((c) => classifyCardSchedule(srsMap[c.id]) === 'overdue'),
    [filteredFlashcards, srsMap]
  );
  const dueTodayCards = useMemo(
    () => filteredFlashcards.filter((c) => classifyCardSchedule(srsMap[c.id]) === 'due_today'),
    [filteredFlashcards, srsMap]
  );
  const upcomingCards = useMemo(
    () => filteredFlashcards.filter((c) => classifyCardSchedule(srsMap[c.id]) === 'upcoming'),
    [filteredFlashcards, srsMap]
  );
  const forgottenCards = useMemo(
    () => filteredFlashcards.filter((c) => isFrequentlyForgotten(srsMap[c.id])),
    [filteredFlashcards, srsMap]
  );

  // Topics with importance: high or must-know
  const highPriorityTopics = useMemo(() => {
    return allTopics.filter(t => t.importance === 'high');
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '2.25rem',
          background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.12) 0%, rgba(99, 102, 241, 0.1) 100%)',
          border: '1px solid rgba(236, 72, 153, 0.3)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem' }}>
          <Zap size={28} color="var(--accent-important)" fill="currentColor" />
          <h1 style={{ fontSize: '2.25rem', fontWeight: 800 }}>LAST-MINUTE REVISION</h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: '720px' }}>
          High-yield summary extracted from Markdown metadata (<code>importance: high</code>), curated for the final 24 hours before your technical interview.
        </p>

        {/* Tab switcher */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          flexWrap: 'wrap',
          marginTop: '1.75rem',
          borderTop: '1px solid var(--border-color)',
          paddingTop: '1rem'
        }}>
          {[
            { id: 'spaced', label: `SPACED REPETITION (${revisionStats.dueNowTotal + revisionStats.frequentlyForgottenCount})` },
            { id: 'must-know', label: 'MUST KNOW TOPICS' },
            { id: 'differences', label: 'IMPORTANT DIFFERENCES' },
            { id: 'questions', label: 'COMMON QUESTIONS' },
            { id: 'code', label: 'IMPORTANT CODE' },
            { id: 'sql', label: 'IMPORTANT SQL QUERIES' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: activeTab === tab.id ? 'var(--accent-important)' : 'var(--bg-card)',
                color: activeTab === tab.id ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: '0.825rem',
                border: '1px solid var(--border-color)',
                transition: 'all var(--transition-fast)'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 0: SPACED REPETITION & WEAK AREAS */}
      {activeTab === 'spaced' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Summary Strip & Launch CTA */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
            {[
              { label: 'Due Today', value: revisionStats.dueToday, color: 'var(--accent-warning)', icon: Clock },
              { label: 'Overdue', value: revisionStats.overdue, color: 'var(--accent-danger)', icon: AlertTriangle },
              { label: 'Upcoming (7d)', value: revisionStats.upcomingNext7Days, color: 'var(--accent-primary)', icon: Calendar },
              { label: 'Frequently Forgotten', value: revisionStats.frequentlyForgottenCount, color: '#ec4899', icon: Flame },
              { label: 'Weak Topics', value: revisionStats.weakTopics.length, color: 'var(--accent-important)', icon: BookOpen }
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="glass-panel" style={{ padding: '1rem 1.15rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{stat.label}</span>
                    <Icon size={15} color={stat.color} />
                  </div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: stat.color }}>{stat.value}</div>
                </div>
              );
            })}
          </div>

          {/* Filter & Action Toolbar */}
          <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={srsSubject}
                onChange={(e) => {
                  setSrsSubject(e.target.value);
                  setSrsTopic('all');
                }}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem'
                }}
              >
                <option value="all">All Subjects (22)</option>
                {srsSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>

              <select
                value={srsTopic}
                onChange={(e) => setSrsTopic(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem',
                  maxWidth: '240px'
                }}
              >
                <option value="all">All Topics ({availableTopics.length})</option>
                {availableTopics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </div>

            <Link
              to={`/flashcards?mode=review${srsSubject !== 'all' ? `&subject=${encodeURIComponent(srsSubject)}` : ''}${srsTopic !== 'all' ? `&topic=${encodeURIComponent(srsTopic)}` : ''}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1.15rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-primary)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.85rem',
                textDecoration: 'none'
              }}
            >
              <Play size={15} fill="currentColor" />
              <span>Start Spaced Review Session</span>
            </Link>
          </div>

          {/* Weak Topics from SM-2 Ease & Lapses */}
          {revisionStats.weakTopics.length > 0 && (
            <div className="glass-panel" style={{ padding: '1.35rem' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.85rem' }}>
                Weak Topics Needing Conceptual Reinforcement
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '0.9rem' }}>
                {revisionStats.weakTopics.map((wt) => {
                  const topic = getTopicById(wt.relatedTopicId);
                  if (!topic) return null;
                  return (
                    <div key={wt.relatedTopicId} style={{ padding: '1rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', borderLeft: '3px solid var(--accent-important)' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)' }}>{wt.subject}</div>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0.2rem 0' }}>{topic.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.7rem' }}>
                        {wt.weakCardCount} weak card{wt.weakCardCount > 1 ? 's' : ''} • {wt.totalLapses} lapses • Avg ease {wt.avgEaseFactor}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Link to={`/topic/${topic.id}`} style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-important)' }}>
                          Open Lesson →
                        </Link>
                        <Link to={`/flashcards?mode=review&topic=${encodeURIComponent(topic.id)}`} style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                          Drill Topic Cards →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Overdue, Due Today, Frequently Forgotten & Upcoming Cards Lists */}
          {[
            { title: 'Overdue Cards', items: overdueCards, empty: 'No overdue cards for the selected filter.', accent: 'var(--accent-danger)' },
            { title: 'Due Today', items: dueTodayCards, empty: 'No cards scheduled specifically for today.', accent: 'var(--accent-warning)' },
            { title: 'Frequently Forgotten Cards', items: forgottenCards, empty: 'No frequently forgotten cards yet.', accent: '#ec4899' },
            { title: 'Upcoming Scheduled Reviews', items: upcomingCards.slice(0, 12), empty: 'No upcoming scheduled reviews yet — rate flashcards in a review session to schedule them.', accent: 'var(--accent-primary)' }
          ].map((section) => (
            <div key={section.title} className="glass-panel" style={{ padding: '1.35rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.85rem', color: section.accent }}>
                {section.title} ({section.items.length})
              </h3>
              {section.items.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>{section.empty}</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.85rem' }}>
                  {section.items.map((c) => {
                    const st = srsMap[c.id];
                    const topic = c.relatedTopicId ? getTopicById(c.relatedTopicId) : null;
                    return (
                      <div key={c.id} style={{ padding: '0.95rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-tertiary)', borderLeft: `3px solid ${section.accent}`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.55rem' }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                            <span style={{ color: 'var(--accent-primary)' }}>{c.subject}</span>
                            {st?.intervalDays ? (
                              <span style={{ color: 'var(--text-muted)' }}>Interval: {formatIntervalLabel(st.intervalDays)}</span>
                            ) : null}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.4 }}>{c.front}</div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.35rem', borderTop: '1px solid var(--border-color)' }}>
                          {topic ? (
                            <Link to={`/topic/${topic.id}`} style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent-important)' }}>
                              Study: {topic.title}
                            </Link>
                          ) : <span />}
                          <Link to={`/flashcards?mode=review&subject=${encodeURIComponent(c.subject)}`} style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                            Review →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 1: MUST KNOW */}
      {activeTab === 'must-know' && (
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Star size={20} color="var(--accent-warning)" fill="currentColor" />
            <span>High-Yield Study Topics ({highPriorityTopics.length})</span>
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1.25rem'
          }}>
            {highPriorityTopics.map(topic => (
              <div
                key={topic.id}
                className="glass-panel"
                style={{
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderTop: '3px solid var(--accent-important)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                      {topic.subject}
                    </span>
                    <DifficultyBadge difficulty={topic.difficulty} />
                  </div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                    {topic.title}
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem', lineClamp: 2 }}>
                    {topic.markdown.slice(0, 110)}...
                  </p>
                </div>

                <Link
                  to={`/topic/${topic.id}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: 'var(--accent-important)'
                  }}
                >
                  <span>Quick Read</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: IMPORTANT DIFFERENCES */}
      {activeTab === 'differences' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
              1. Method Overloading vs Method Overriding
            </h3>
            <table style={{ width: '100%', fontSize: '0.9rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-tertiary)', textAlign: 'left' }}>
                  <th style={{ padding: '0.75rem' }}>Property</th>
                  <th style={{ padding: '0.75rem' }}>Overloading (Static)</th>
                  <th style={{ padding: '0.75rem' }}>Overriding (Dynamic)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>Resolution Time</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Compile-time</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Runtime (Dynamic Dispatch)</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>Scope</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Same class</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Parent and child subclass</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>Method Signature</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Must differ in parameters</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Must be identical</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
              2. Abstract Class vs Interface (Java 8+)
            </h3>
            <table style={{ width: '100%', fontSize: '0.9rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-tertiary)', textAlign: 'left' }}>
                  <th style={{ padding: '0.75rem' }}>Feature</th>
                  <th style={{ padding: '0.75rem' }}>Abstract Class</th>
                  <th style={{ padding: '0.75rem' }}>Interface</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>Inheritance</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Single inheritance only</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Multiple interfaces can be implemented</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>State & Variables</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Instance variables allowed</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Only public static final constants</td>
                </tr>
                <tr>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', fontWeight: 600 }}>Constructors</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Can have constructors</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>Cannot have constructors</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COMMON & TRICKY QUESTIONS */}
      {activeTab === 'questions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {interviewQuestionsData.map((q) => (
            <div key={q.id} className="glass-panel" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                  {q.subject}
                </span>
                <span style={{ color: 'var(--border-light)' }}>•</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{q.category}</span>
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                {q.interviewerPrompt}
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {q.idealAnswer}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: IMPORTANT CODE */}
      {activeTab === 'code' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {codingProblemsData.slice(0, 3).map((p) => (
            <div key={p.id} className="glass-panel" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{p.title}</h3>
                <DifficultyBadge difficulty={p.difficulty} />
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                {p.expectedApproach}
              </p>
              <CodeBlock language="java" value={p.solution} />
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: IMPORTANT SQL QUERIES */}
      {activeTab === 'sql' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {sqlProblemsData.map((s) => (
            <div key={s.id} className="glass-panel" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>{s.title}</h3>
                <DifficultyBadge difficulty={s.difficulty} />
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                {s.question}
              </p>
              <CodeBlock language="sql" value={s.expectedQuery} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
