import React, { useState, useMemo } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Filter,
  CheckCircle2,
  Bookmark,
  Layers,
  BookOpen,
  HelpCircle,
  Brain,
  Code2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Award,
  Play
} from 'lucide-react';
import { matchesSubject } from '../contentRegistry';
import { interviewQuestionsData } from '../data/interviewQuestions';
import { sqlProblemsData } from '../data/sqlProblems';
import { usePublishedContent } from '../hooks/usePublishedContent';
import { quizApi } from '../services/api';
import { useProgress } from '../hooks/useProgress';
import {
  getCompletedTopics,
  toggleCompletedTopic,
  getBookmarks,
  toggleBookmark,
  getImportantTopics,
  getDifficultTopics,
  getMCQProgress,
  saveMCQAttempt,
  getFlashcardProgress,
  setFlashcardStatus
} from '../utils/storage';
import TopicCard from '../components/common/TopicCard';
import ProgressBar from '../components/common/ProgressBar';
import EmptyState from '../components/common/EmptyState';
import MCQCard from '../components/practice/MCQCard';
import QuizAssessmentRunner from '../components/practice/QuizAssessmentRunner';
import Flashcard from '../components/practice/Flashcard';
import DifficultyBadge from '../components/common/DifficultyBadge';
import CodingProblemCard from '../components/practice/CodingProblemCard';
import SQLPracticeCard from '../components/practice/SQLPracticeCard';

export default function SubjectDetail() {
  const { subject: subjectSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'lessons';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedQuestionId, setExpandedQuestionId] = useState(null);
  const [subjectQuizActive, setSubjectQuizActive] = useState(false);

  const {
    items: publishedSubjects,
    loading: loadingSubjects,
    error: subjectsError,
    reload: reloadSubjects,
  } = usePublishedContent('subjects', { limit: 100 });
  const { items: publishedMaterials, loading: loadingMaterials } = usePublishedContent('materials', {
    subject: subjectSlug,
    limit: 200,
  });
  const { items: publishedMcqs } = usePublishedContent('mcqs', {
    subject: subjectSlug,
    limit: 300,
  });
  const { items: publishedFlashcards } = usePublishedContent('flashcards', {
    subject: subjectSlug,
    limit: 300,
  });
  const { items: publishedCoding } = usePublishedContent('coding', {
    subject: subjectSlug,
    limit: 100,
  });

  const subjectObj = useMemo(() => {
    return publishedSubjects.find((s) =>
      matchesSubject(s.slug || s.id || s.itemId, subjectSlug)
    );
  }, [publishedSubjects, subjectSlug]);

  const subjectContent = useMemo(() => {
    const slug = subjectObj?.itemId || subjectObj?.slug || subjectSlug;
    const questions = interviewQuestionsData.filter((q) => matchesSubject(q.subject, slug));
    const sqlProblems = sqlProblemsData.filter((s) => matchesSubject(s.subject, slug));
    const normalizedTopics = publishedMaterials.map((m) => ({
      ...m,
      id: m.id || m.itemId,
      markdown: m.markdownBody || m.markdown || m.content || '',
    }));
    const normalizedMcqs = publishedMcqs.map((q) => ({ ...q, id: q.id || q.itemId }));
    const normalizedFlashcards = publishedFlashcards.map((f) => ({ ...f, id: f.id || f.itemId }));
    const normalizedCoding = publishedCoding.map((c) => ({ ...c, id: c.id || c.itemId }));

    return {
      slug,
      shortTitle: subjectObj?.shortTitle || subjectObj?.title || slug.toUpperCase(),
      title: subjectObj?.title || slug.toUpperCase(),
      category: subjectObj?.category || 'Core Computer Science',
      description: subjectObj?.description || '',
      color: subjectObj?.color || 'var(--accent-primary)',
      topics: normalizedTopics,
      questions,
      mcqs: normalizedMcqs,
      flashcards: normalizedFlashcards,
      codingProblems: normalizedCoding,
      sqlProblems,
      counts: {
        topics: normalizedTopics.length,
        questions: questions.length,
        mcqs: normalizedMcqs.length,
        flashcards: normalizedFlashcards.length,
        coding: normalizedCoding.length,
        sql: sqlProblems.length,
      },
    };
  }, [subjectObj, subjectSlug, publishedMaterials, publishedMcqs, publishedFlashcards, publishedCoding]);

  const progress = useProgress();

  const completedIds = getCompletedTopics();
  const bookmarkIds = getBookmarks();
  const importantIds = getImportantTopics();
  const difficultIds = getDifficultTopics();
  const [mcqProgress, setMcqProgress] = useState(() => getMCQProgress());
  const flashcardProgress = getFlashcardProgress();

  const topics = subjectContent.topics || [];
  const completedInSubject = topics.filter(t => completedIds.includes(t.id)).length;
  const subjectPercent = topics.length > 0 
    ? Math.round((completedInSubject / topics.length) * 100) 
    : 0;

  const filteredTopics = useMemo(() => {
    return topics.filter(topic => {
      if (filterDifficulty !== 'all' && topic.difficulty !== filterDifficulty) return false;
      const isComp = completedIds.includes(topic.id);
      if (filterStatus === 'completed' && !isComp) return false;
      if (filterStatus === 'incomplete' && isComp) return false;
      return true;
    });
  }, [topics, filterDifficulty, filterStatus, completedIds]);

  const handleToggleComplete = (id) => {
    toggleCompletedTopic(id);
    progress.refresh();
  };

  const handleToggleBookmark = (id) => {
    toggleBookmark(id);
    progress.refresh();
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSubjectQuizActive(false);
    setSearchParams({ tab });
  };

  const handleMCQAttempt = async (questionId, optionIdx) => {
    try {
      const res = await quizApi.saveAttempt({
        quizId: `mcq_${questionId}`,
        subject: subjectContent.shortTitle,
        mode: 'practice',
        totalQuestions: 1,
        answers: [{ questionId, selectedOption: optionIdx }],
      });
      const grading = res?.grading || {};
      const verifiedCorrect = Boolean(grading.isCorrect);
      saveMCQAttempt(questionId, optionIdx, verifiedCorrect);
      setMcqProgress(getMCQProgress());
      progress.refresh();
      return {
        isCorrect: verifiedCorrect,
        correctOption: grading.correctOption ?? null,
        explanation: grading.explanation || '',
      };
    } catch {
      return { offlineUnverified: true };
    }
  };

  const handleFlashcardStatus = (cardId, status) => {
    setFlashcardStatus(cardId, status);
    progress.refresh();
  };

  if ((loadingSubjects || loadingMaterials) && !subjectObj && publishedMaterials.length === 0) {
    return (
      <div className="surface-card" aria-busy="true" aria-label="Loading subject content">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="route-loader-bar" style={{ width: '42%', height: '28px' }} />
          <div className="route-loader-bar" style={{ width: '68%' }} />
          <div className="route-loader-card" style={{ height: '180px' }} />
        </div>
      </div>
    );
  }

  if (subjectsError && !subjectObj) {
    return (
      <EmptyState
        type="content"
        title="Unable to load subject"
        description={subjectsError}
        actionText="Retry"
        onAction={reloadSubjects}
      />
    );
  }

  if (!loadingSubjects && publishedSubjects.length > 0 && !subjectObj) {
    return (
      <EmptyState
        type="content"
        title="Subject unavailable"
        description="This subject may have been unpublished or removed by an administrator."
        actionText="Browse All Subjects"
        actionLink="/subjects"
      />
    );
  }

  return (
    <div className="page-stack">
      {/* Back button */}
      <div>
        <Link to="/subjects" className="btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to All Subjects</span>
        </Link>
      </div>

      {/* Header Banner */}
      <div className="ot-hero-band" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div style={{ maxWidth: '680px' }}>
            <span className="ot-eyebrow" style={{ color: 'var(--ot-olive)' }}>
              {subjectContent.category} • Master Curriculum
            </span>
            <h1 className="page-title" style={{ color: 'var(--ot-cream)', margin: '0.35rem 0 0.55rem 0' }}>
              {subjectContent.title}
            </h1>
            <p style={{ color: '#D0D7EA', fontSize: '0.96rem', lineHeight: '1.6', margin: 0 }}>
              {subjectContent.description}
            </p>
          </div>

          <div
            className="ot-contrast-cream"
            style={{
              minWidth: 'min(260px, 100%)',
              padding: '1.1rem 1.25rem',
              borderRadius: 'var(--radius-lg)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.45rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <span style={{ color: '#555B68' }}>Curriculum Progress</span>
              <span style={{ color: '#171923', fontVariantNumeric: 'tabular-nums' }}>{completedInSubject} / {topics.length} ({subjectPercent}%)</span>
            </div>
            <ProgressBar progress={subjectPercent} height={10} color="#1937AD" />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tab-strip" style={{ width: 'fit-content', maxWidth: '100%', overflowX: 'auto' }}>
        <button
          type="button"
          onClick={() => handleTabChange('lessons')}
          className={`tab-btn ${activeTab === 'lessons' ? 'active' : ''}`}
        >
          <BookOpen size={16} />
          <span>Lessons ({subjectContent.counts.topics})</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('questions')}
          className={`tab-btn ${activeTab === 'questions' ? 'active' : ''}`}
        >
          <HelpCircle size={16} />
          <span>Interview Q&A ({subjectContent.counts.questions})</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('mcqs')}
          className={`tab-btn ${activeTab === 'mcqs' ? 'active' : ''}`}
        >
          <Brain size={16} />
          <span>Practice MCQs ({subjectContent.counts.mcqs})</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('flashcards')}
          className={`tab-btn ${activeTab === 'flashcards' ? 'active' : ''}`}
        >
          <Layers size={16} />
          <span>Flashcards ({subjectContent.counts.flashcards})</span>
        </button>

        {(subjectContent.counts.coding > 0 || subjectContent.counts.sql > 0) && (
          <button
            type="button"
            onClick={() => handleTabChange('problems')}
            className={`tab-btn ${activeTab === 'problems' ? 'active' : ''}`}
          >
            <Code2 size={16} />
            <span>Practice Problems ({subjectContent.counts.coding + subjectContent.counts.sql})</span>
          </button>
        )}
      </div>

      {/* TAB 1: LESSONS */}
      {activeTab === 'lessons' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Filter row */}
          {topics.length > 0 && (
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <Filter size={15} />
                <span>Filter:</span>
              </div>

              <select
                value={filterDifficulty}
                onChange={(e) => setFilterDifficulty(e.target.value)}
                className="form-input"
                style={{ width: 'auto', minHeight: '38px', padding: '0.4rem 0.9rem' }}
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="form-input"
                style={{ width: 'auto', minHeight: '38px', padding: '0.4rem 0.9rem' }}
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed Only</option>
                <option value="incomplete">Incomplete Only</option>
              </select>
            </div>
          )}

          {/* Lessons Grid */}
          {filteredTopics.length === 0 ? (
            <EmptyState
              type="content"
              title={topics.length === 0 ? "No lessons published yet" : "No matching lessons"}
              description={topics.length === 0 
                ? `Study modules for ${subjectContent.title} are being populated. You can still practice interview questions, MCQs, and flashcards using the tabs above.`
                : "No topics match the chosen difficulty or completion filter."}
              actionText={topics.length === 0 ? "Practice Interview Questions" : "Reset Filter"}
              onAction={() => {
                if (topics.length === 0) handleTabChange('questions');
                else {
                  setFilterDifficulty('all');
                  setFilterStatus('all');
                }
              }}
            />
          ) : (
            <div className="safe-grid">
              {filteredTopics.map(topic => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  isCompleted={completedIds.includes(topic.id)}
                  isBookmarked={bookmarkIds.includes(topic.id)}
                  isImportant={importantIds.includes(topic.id) || topic.importance === 'high'}
                  isDifficult={difficultIds.includes(topic.id)}
                  onToggleComplete={handleToggleComplete}
                  onToggleBookmark={handleToggleBookmark}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INTERVIEW Q&A */}
      {activeTab === 'questions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {subjectContent.interviewQuestions.length === 0 ? (
            <EmptyState
              type="content"
              title="No interview questions yet"
              description={`Interview questions for ${subjectContent.title} will appear here.`}
            />
          ) : (
            subjectContent.interviewQuestions.map((q, idx) => {
              const isExpanded = expandedQuestionId === q.id;
              const isBookmarked = bookmarkIds.includes(q.id);

              return (
                <div
                  key={q.id || idx}
                  className="glass-panel"
                  style={{
                    padding: '1.75rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                        Q{idx + 1}.
                      </span>
                      <DifficultyBadge difficulty={q.difficulty || 'medium'} />
                      {q.category && (
                        <span style={{
                          fontSize: '0.75rem',
                          background: 'var(--bg-tertiary)',
                          padding: '0.15rem 0.55rem',
                          borderRadius: 'var(--radius-full)',
                          color: 'var(--text-secondary)'
                        }}>
                          {q.category}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleToggleBookmark(q.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: isBookmarked ? 'var(--accent-warning)' : 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '0.25rem'
                      }}
                      title="Bookmark Question"
                    >
                      <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', lineHeight: '1.45' }}>
                    {q.interviewerPrompt}
                  </h3>

                  {/* Toggle Answer Button */}
                  <button
                    onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.45rem 0.95rem',
                      borderRadius: 'var(--radius-md)',
                      background: isExpanded ? 'var(--accent-primary-light)' : 'var(--bg-tertiary)',
                      color: isExpanded ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      marginBottom: isExpanded ? '1.25rem' : '0'
                    }}
                  >
                    <span>{isExpanded ? 'Hide Ideal Technical Answer' : 'Reveal Ideal Answer & Key Evaluation Points'}</span>
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {/* Expanded Answer Content */}
                  {isExpanded && (
                    <div style={{
                      paddingTop: '1.25rem',
                      borderTop: '1px solid var(--border-color)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1rem'
                    }}>
                      <div>
                        <h4 style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent-success)', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
                          Ideal Model Answer
                        </h4>
                        <div style={{
                          fontSize: '0.925rem',
                          lineHeight: '1.65',
                          color: 'var(--text-code, #f1f5f9)',
                          background: 'var(--bg-code)',
                          padding: '1.15rem',
                          borderRadius: 'var(--radius-md)',
                          whiteSpace: 'pre-line'
                        }}>
                          {q.idealAnswer}
                        </div>
                      </div>

                      {q.keyPoints && q.keyPoints.length > 0 && (
                        <div>
                          <h4 style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '0.5rem', letterSpacing: '0.05em' }}>
                            Must-Mention Key Points
                          </h4>
                          <ul style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.875rem', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                            {q.keyPoints.map((point, pIdx) => (
                              <li key={pIdx}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {q.expectedConcepts && q.expectedConcepts.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Core Keywords:</span>
                          {q.expectedConcepts.map((kw, kwIdx) => (
                            <span key={kwIdx} style={{
                              fontSize: '0.75rem',
                              padding: '0.15rem 0.55rem',
                              borderRadius: 'var(--radius-full)',
                              background: 'var(--accent-primary-light)',
                              color: 'var(--accent-primary)',
                              fontWeight: 600
                            }}>
                              {kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: PRACTICE MCQS */}
      {activeTab === 'mcqs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {subjectContent.mcqs.length === 0 ? (
            <EmptyState
              type="content"
              title="No MCQs for this subject yet"
              description={`MCQs for ${subjectContent.title} will be available shortly.`}
            />
          ) : subjectQuizActive ? (
            <QuizAssessmentRunner
              initialSubject={subjectContent.slug}
              mcqs={subjectContent.mcqs}
              subjects={publishedSubjects}
              onAssessmentComplete={() => progress.refresh()}
              onExit={() => setSubjectQuizActive(false)}
            />
          ) : (
            <>
              <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                    {subjectContent.shortTitle} Quiz Mode
                  </div>
                  <div style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                    Test yourself on {subjectContent.mcqs.length} {subjectContent.shortTitle} MCQs with timer, randomization, and server-verified scoring
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubjectQuizActive(true)}
                  className="btn-primary btn-sm"
                >
                  <Play size={15} fill="currentColor" />
                  <span>Start Subject Quiz</span>
                </button>
              </div>

              {subjectContent.mcqs.map((mcq, idx) => (
                <MCQCard
                  key={mcq.id || idx}
                  question={mcq}
                  savedAttempt={mcqProgress.attempted[mcq.id]}
                  onAttempt={handleMCQAttempt}
                />
              ))}
            </>
          )}
        </div>
      )}

      {/* TAB 4: FLASHCARDS */}
      {activeTab === 'flashcards' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {subjectContent.flashcards.length === 0 ? (
            <EmptyState
              type="content"
              title="No flashcards for this subject yet"
              description={`Flashcards for ${subjectContent.title} will be available shortly.`}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="surface-card surface-card-padded" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div className="card-title" style={{ marginBottom: '0.2rem' }}>
                    {subjectContent.shortTitle} Spaced-Repetition Deck ({subjectContent.flashcards.length} Cards)
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Practice active recall with SM-2 scheduling or quickly mark familiar cards below
                  </div>
                </div>
                <Link
                  to={`/flashcards?mode=review&subject=${encodeURIComponent(subjectContent.slug)}`}
                  className="btn-primary btn-sm"
                >
                  <Play size={15} fill="currentColor" />
                  <span>Start {subjectContent.shortTitle} Spaced Review</span>
                </Link>
              </div>

              <div className="safe-grid">
                {subjectContent.flashcards.map((card, idx) => (
                  <Flashcard
                    key={card.id || idx}
                    card={card}
                    isKnown={(flashcardProgress.known || []).includes(card.id)}
                    needsRevision={(flashcardProgress.needsRevision || []).includes(card.id)}
                    onStatusChange={handleFlashcardStatus}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CODING & SQL PROBLEMS */}
      {activeTab === 'problems' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {subjectContent.codingProblems.map((prob) => (
            <CodingProblemCard key={prob.id} problem={prob} />
          ))}
          {subjectContent.sqlProblems.map((prob) => (
            <SQLPracticeCard key={prob.id} problem={prob} />
          ))}
        </div>
      )}
    </div>
  );
}
