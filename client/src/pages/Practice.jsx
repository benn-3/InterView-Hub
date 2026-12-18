import React from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  Code2,
  Database,
  Layers,
  MessageSquareCode,
  ArrowRight,
  CheckCircle2,
  Award,
  HelpCircle
} from 'lucide-react';
import { interviewQuestionsData } from '../data/interviewQuestions';
import { sqlProblemsData } from '../data/sqlProblems';
import { usePublishedContent } from '../hooks/usePublishedContent';
import { useProgress } from '../hooks/useProgress';
import ProgressBar from '../components/common/ProgressBar';

export default function PracticeHub() {
  const progress = useProgress();
  const { items: subjectsData } = usePublishedContent('subjects', { limit: 100 });
  const { total: mcqsTotal } = usePublishedContent('mcqs', { limit: 1 });
  const { total: codingTotal } = usePublishedContent('coding', { limit: 1 });
  const { total: flashcardsTotal } = usePublishedContent('flashcards', { limit: 1 });

  const subjectsCount = subjectsData.length;
  const mcqsData = { length: mcqsTotal };
  const codingProblemsData = { length: codingTotal };
  const flashcardsData = { length: flashcardsTotal };

  const practiceSections = [
    {
      title: 'Technical Interview Q&A Library',
      desc: 'Master real MNC interview questions with detailed model answers, rubric points, and conceptual deep-dives.',
      icon: HelpCircle,
      color: 'var(--accent-primary)',
      link: '/questions',
      stats: [
        { label: 'Available', value: interviewQuestionsData.length },
        { label: 'Domains', value: `${subjectsCount} Subjects` },
        { label: 'Model Answers', value: 'Full Rubric' }
      ],
      progressPercent: 100,
      featured: false
    },
    {
      title: 'Multiple Choice Questions (MCQs)',
      desc: 'Test your conceptual fundamentals across all interview subjects with instant answers and explanations.',
      icon: Brain,
      color: 'var(--accent-primary)',
      link: '/practice/mcqs',
      stats: [
        { label: 'Available', value: mcqsData.length },
        { label: 'Attempted', value: progress.practice.totalMCQsAttempted },
        { label: 'Accuracy', value: `${progress.practice.mcqAccuracy}%` }
      ],
      progressPercent: mcqsData.length > 0 ? (progress.practice.totalMCQsAttempted / mcqsData.length) * 100 : 0,
      featured: false
    },
    {
      title: 'Coding Practice Problems',
      desc: 'Classic Data Structure & Algorithm interview questions with Java implementations and complexity notes.',
      icon: Code2,
      color: 'var(--accent-secondary)',
      link: '/coding',
      stats: [
        { label: 'Available', value: codingProblemsData.length },
        { label: 'Solved', value: progress.practice.codingSolvedCount },
        { label: 'In Review', value: progress.practice.codingReviewCount }
      ],
      progressPercent: codingProblemsData.length > 0 ? (progress.practice.codingSolvedCount / codingProblemsData.length) * 100 : 0,
      featured: false
    },
    {
      title: 'SQL Query Playground',
      desc: 'Real schema-based query questions with expected queries, scratchpads and explanations.',
      icon: Database,
      color: 'var(--accent-primary)',
      link: '/sql',
      stats: [
        { label: 'Available', value: sqlProblemsData.length },
        { label: 'Solved', value: progress.practice.sqlSolvedCount }
      ],
      progressPercent: sqlProblemsData.length > 0 ? (progress.practice.sqlSolvedCount / sqlProblemsData.length) * 100 : 0,
      featured: false
    },
    {
      title: 'Interview Flashcards',
      desc: 'Active recall cards with reveal answers to cement definitions and key architectural concepts.',
      icon: Layers,
      color: 'var(--ot-olive-deep)',
      link: '/flashcards',
      stats: [
        { label: 'Available', value: flashcardsData.length },
        { label: 'Reviewed', value: progress.practice.flashcardsReviewedCount }
      ],
      progressPercent: flashcardsData.length > 0 ? (progress.practice.flashcardsReviewedCount / flashcardsData.length) * 100 : 0,
      featured: false
    },
    {
      title: 'Mock Interview Simulator',
      desc: 'Simulated 1-on-1 interview questions with technical rubric self-assessments.',
      icon: MessageSquareCode,
      color: 'var(--ot-terracotta)',
      link: '/mock-interview',
      stats: [
        { label: 'Completed', value: progress.practice.mockSessionsCount }
      ],
      progressPercent: Math.min(100, progress.practice.mockSessionsCount * 25),
      featured: true
    }
  ];

  return (
    <div className="page-stack">
      <div className="ot-hero-band" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ maxWidth: '640px' }}>
          <span className="ot-eyebrow" style={{ color: 'var(--ot-olive)' }}>Active Arena</span>
          <h1 className="page-title" style={{ color: 'var(--ot-cream)', marginTop: '0.35rem' }}>
            Practice Hub
          </h1>
          <p style={{ color: '#D0D7EA', fontSize: '0.96rem', margin: '0.5rem 0 0', lineHeight: 1.6 }}>
            Interactive self-assessment tools, coding problems, SQL drills, and spaced-repetition flashcards built for realistic engineering interviews.
          </p>
        </div>
        <Link to="/learning" className="btn-cream">
          <span>View Readiness Plan</span>
          <ArrowRight size={16} />
        </Link>
      </div>

      <div className="safe-grid-lg">
        {practiceSections.map((sec, idx) => {
          const Icon = sec.icon;
          return (
            <div
              key={idx}
              className="surface-card surface-card-padded interactive-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.25rem',
                borderColor: sec.featured ? 'var(--accent-primary)' : undefined
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '0.85rem' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: 'var(--radius-md)',
                      background: sec.featured ? 'var(--surface-navy)' : 'var(--bg-tertiary)',
                      border: '1px solid var(--border-color)',
                      color: sec.featured ? 'var(--ot-cream)' : sec.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <h2 className="card-title" style={{ margin: 0 }}>
                    {sec.title}
                  </h2>
                </div>

                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                  {sec.desc}
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '1.25rem',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-light)',
                    marginBottom: '1.15rem'
                  }}
                >
                  {sec.stats.map((st, i) => (
                    <div key={i}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {st.label}
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontVariantNumeric: 'tabular-nums' }}>
                        {st.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <ProgressBar progress={sec.progressPercent} color={sec.color} />
                </div>
              </div>

              <Link
                to={sec.link}
                className={sec.featured ? 'btn-primary' : 'btn-secondary'}
                style={{ width: '100%' }}
              >
                <span>Start Practice</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
