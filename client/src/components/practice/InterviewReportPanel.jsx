import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Code2,
  Database,
  Layers,
  RotateCcw,
  Sparkles,
  Bot,
  ChevronRight,
  Compass,
} from 'lucide-react';
import ProgressBar from '../common/ProgressBar';
import DifficultyBadge from '../common/DifficultyBadge';
import { RUBRIC_DIMENSIONS } from '../../../../shared/utils/interviewSimulationEngine';
import { normalizeSubjectSlug } from '../../../../shared/data/curriculumCatalog';

export default function InterviewReportPanel({
  session,
  onStartNew,
  onBackToHistory,
}) {
  if (!session) return null;

  const questions = session.questions || [];
  const answers = session.answers || [];
  const answerByQId = new Map(answers.map((a) => [a.questionId, a]));

  const aiCount = answers.filter(
    (a) => a.evaluation?.evaluationSource === 'ai_provider'
  ).length;
  const fallbackCount = answers.filter(
    (a) => a.evaluation?.evaluationSource !== 'ai_provider'
  ).length;
  const skippedCount = answers.filter((a) => a.skipped).length;
  const answeredCount = answers.length - skippedCount;

  const strongAnswers = answers.filter(
    (a) => !a.skipped && Number(a.evaluation?.overallScore || 0) >= 7
  );
  const needsWorkAnswers = answers.filter(
    (a) => a.skipped || Number(a.evaluation?.overallScore || 0) < 7
  );

  // Deduplicated related topic links & subject practice links
  const weakSubjectsSet = new Set();
  const relatedTopicLinks = [];
  const seenTopics = new Set();

  for (const q of questions) {
    const ans = answerByQId.get(q.questionId);
    const score = Number(ans?.evaluation?.overallScore || 0);
    if (!ans || ans.skipped || score < 7) {
      const slug = normalizeSubjectSlug(q.subject);
      if (slug) weakSubjectsSet.add(slug);
      if (q.relatedTopicId && !seenTopics.has(q.relatedTopicId)) {
        seenTopics.add(q.relatedTopicId);
        relatedTopicLinks.push({
          topicId: q.relatedTopicId,
          subject: q.subject,
        });
      }
    }
  }

  const weakSubjects = Array.from(weakSubjectsSet);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Score Header */}
      <div className="interview-panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '1rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <span className="interview-badge neutral" style={{ background: 'rgba(99, 102, 241, 0.14)', color: '#a5b4fc' }}>
                <Award size={14} /> Session Report
              </span>
              {aiCount > 0 ? (
                <span className="interview-badge ai">
                  <Sparkles size={14} /> AI Provider ({aiCount} evaluated)
                </span>
              ) : (
                <span className="interview-badge fallback">
                  <Bot size={14} /> Rule-Based Rubric Evaluation ({fallbackCount})
                </span>
              )}
              {session.offlineOnly && (
                <span className="interview-badge offline">
                  Offline Preview (Not Server-Verified)
                </span>
              )}
            </div>
            <h2 style={{ fontSize: '1.35rem', marginBottom: '0.25rem' }}>
              {session.config?.interviewType?.replace('_', ' ').toUpperCase() || 'TECHNICAL'} Interview Summary
            </h2>
            <p style={{ fontSize: '0.88rem' }}>
              Role: <strong>{session.targetRoleId?.toUpperCase()}</strong>
              {session.companyName ? ` • Company: ${session.companyName}` : ''} •{' '}
              {answeredCount} answered, {skippedCount} skipped
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--accent-primary)', lineHeight: 1 }}>
              {(session.finalScore ?? 0).toFixed(1)}
              <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>/10</span>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Overall Interview Score
            </span>
          </div>
        </div>

        {/* 5-Dimension Rubric Breakdown */}
        <div className="interview-rubric-grid">
          {RUBRIC_DIMENSIONS.map((dim) => {
            const val = Number(session.rubricAverages?.[dim.key] || 0);
            return (
              <div key={dim.key} className="interview-rubric-cell">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{dim.label}</span>
                  <strong>{val.toFixed(1)}/10</strong>
                </div>
                <ProgressBar progress={(val / 10) * 100} height={6} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Strong vs Weak Summary & Missing Concepts */}
      <div className="interview-two-col">
        <div className="interview-panel">
          <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
            <CheckCircle2 size={18} color="#34d399" /> Strong Responses ({strongAnswers.length})
          </h3>
          {strongAnswers.length === 0 ? (
            <p style={{ fontSize: '0.88rem' }}>
              No responses scored ≥ 7.0/10 in this session. Focus on structured explanations and real-world trade-offs below.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {strongAnswers.map((a) => {
                const q = questions.find((item) => item.questionId === a.questionId);
                return (
                  <li key={a.questionId} style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {q?.subject || 'Topic'} ({a.evaluation?.overallScore}/10):
                    </strong>{' '}
                    {q?.interviewerPrompt?.slice(0, 90)}...
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="interview-panel">
          <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
            <AlertTriangle size={18} color="#fbbf24" /> Areas Requiring Improvement ({needsWorkAnswers.length})
          </h3>
          {(session.identifiedGaps || []).length === 0 ? (
            <p style={{ fontSize: '0.88rem' }}>
              No major concept gaps flagged across your responses.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                Missing or under-explained concepts detected:
              </div>
              <div className="interview-concept-chips">
                {session.identifiedGaps.slice(0, 12).map((gap) => (
                  <span key={gap} className="interview-chip missing">
                    {gap}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Personalized Next Steps & Study Hub Links */}
      <div className="interview-panel">
        <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.75rem' }}>
          <Compass size={18} color="var(--accent-primary)" /> Personalized Next Steps & Connected Resources
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          {relatedTopicLinks.map((t) => (
            <Link
              key={t.topicId}
              to={`/topic/${t.topicId}`}
              className="interview-btn-secondary"
            >
              <BookOpen size={15} /> Read {t.subject} Guide <ChevronRight size={14} />
            </Link>
          ))}
          {weakSubjects.slice(0, 3).map((slug) => (
            <Link
              key={slug}
              to={`/subjects/${slug}`}
              className="interview-btn-secondary"
            >
              <BookOpen size={15} /> Subject Hub: {slug.toUpperCase()}
            </Link>
          ))}
          <Link to="/practice/mcqs" className="interview-btn-secondary">
            <Layers size={15} /> Practice MCQs
          </Link>
          <Link to="/coding" className="interview-btn-secondary">
            <Code2 size={15} /> Coding Practice
          </Link>
          <Link to="/sql" className="interview-btn-secondary">
            <Database size={15} /> SQL Practice
          </Link>
          <Link to="/flashcards" className="interview-btn-secondary">
            <RotateCcw size={15} /> Flashcards
          </Link>
          <Link to="/revision" className="interview-btn-secondary">
            <RotateCcw size={15} /> Spaced-Repetition Revision
          </Link>
          <Link to="/learning" className="interview-btn-primary">
            View Updated Readiness Score <ChevronRight size={15} />
          </Link>
        </div>
      </div>

      {/* Question-by-Question Detailed Review */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <h3 style={{ fontSize: '1.05rem' }}>Question-by-Question Evaluation</h3>
        {answers.map((ans, idx) => {
          const q = questions.find((item) => item.questionId === ans.questionId);
          const ev = ans.evaluation || {};
          return (
            <div key={ans.questionId} className="interview-panel">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  marginBottom: '0.65rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>Q{idx + 1}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{q?.subject || 'General'}</span>
                  {q?.difficulty && <DifficultyBadge difficulty={q.difficulty} />}
                  <span className={`interview-badge ${ev.evaluationSource === 'ai_provider' ? 'ai' : 'fallback'}`}>
                    {ev.evaluationSource === 'ai_provider' ? 'AI Evaluated' : 'Rule-Based Rubric'}
                  </span>
                </div>
                <strong>Score: {(ev.overallScore ?? 0).toFixed(1)}/10</strong>
              </div>

              <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.65rem' }}>
                {q?.interviewerPrompt}
              </p>

              <div
                style={{
                  background: 'var(--bg-primary)',
                  padding: '0.75rem',
                  borderRadius: '10px',
                  marginBottom: '0.75rem',
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  Your Answer {ans.skipped ? '(Skipped)' : ''}
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {ans.answerText || 'No response submitted.'}
                </div>
              </div>

              {ans.followUpAnswer && (
                <div
                  style={{
                    background: 'var(--bg-primary)',
                    padding: '0.75rem',
                    borderRadius: '10px',
                    marginBottom: '0.75rem',
                    borderLeft: '3px solid var(--accent-primary)',
                    fontSize: '0.86rem',
                  }}
                >
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    Follow-Up: {ans.followUpPrompt}
                  </div>
                  <div style={{ marginTop: '0.25rem' }}>{ans.followUpAnswer}</div>
                  {ans.followUpFeedback?.feedbackSummary && (
                    <div style={{ marginTop: '0.35rem', color: '#34d399', fontSize: '0.82rem' }}>
                      Feedback: {ans.followUpFeedback.feedbackSummary}
                    </div>
                  )}
                </div>
              )}

              <p style={{ fontSize: '0.88rem', marginBottom: '0.65rem' }}>
                <strong>Evaluation:</strong> {ev.feedbackSummary}
              </p>

              {(ev.correctConcepts?.length > 0 || ev.missingConcepts?.length > 0) && (
                <div className="interview-concept-chips" style={{ marginBottom: '0.75rem' }}>
                  {(ev.correctConcepts || []).map((c) => (
                    <span key={`c_${c}`} className="interview-chip good">✓ {c}</span>
                  ))}
                  {(ev.missingConcepts || []).map((m) => (
                    <span key={`m_${m}`} className="interview-chip missing">Missing: {m}</span>
                  ))}
                </div>
              )}

              {ev.suggestedAnswer && (
                <details style={{ marginTop: '0.5rem' }}>
                  <summary style={{ cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                    View Model / Suggested Answer
                  </summary>
                  <div
                    style={{
                      marginTop: '0.5rem',
                      padding: '0.75rem',
                      borderRadius: '10px',
                      background: 'var(--bg-primary)',
                      fontSize: '0.86rem',
                      whiteSpace: 'pre-wrap',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {ev.suggestedAnswer}
                  </div>
                </details>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Actions */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button type="button" className="interview-btn-primary" onClick={onStartNew}>
          Start Another Mock Interview
        </button>
        {onBackToHistory && (
          <button type="button" className="interview-btn-secondary" onClick={onBackToHistory}>
            View Session History
          </button>
        )}
      </div>
    </div>
  );
}
