import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Brain, Code2, Database, Layers, MessageSquareCode } from 'lucide-react';

export default function QuickPracticeGrid({
  mcqsCount,
  flashcardsCount,
  codingCount,
  sqlCount,
}) {
  const drills = [
    {
      title: 'Mock Interviews',
      desc: 'Adaptive AI & 5-dimension rubric rounds',
      to: '/mock-interview',
      icon: MessageSquareCode,
      featured: true,
    },
    {
      title: 'MCQ Practice',
      desc: `${mcqsCount} topic & timed quizzes`,
      to: '/practice/mcqs',
      icon: Brain,
    },
    {
      title: 'Flashcards',
      desc: `${flashcardsCount} SM-2 active recall cards`,
      to: '/flashcards',
      icon: Layers,
    },
    {
      title: 'Coding Workspace',
      desc: `${codingCount} multi-language challenges`,
      to: '/coding',
      icon: Code2,
    },
    {
      title: 'SQL Practice',
      desc: `${sqlCount} relational query drills`,
      to: '/sql',
      icon: Database,
    },
  ];

  return (
    <section aria-labelledby="dash-practice-heading">
      <div className="dash-section-header">
        <div>
          <h2 id="dash-practice-heading" className="dash-section-title">
            Interactive Practice Arena
          </h2>
          <p className="dash-section-sub">
            Launch mock interviews, timed quizzes, or multi-language coding rounds
          </p>
        </div>

        <Link to="/practice" className="dash-section-link">
          <span>All practice modes</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="dash-practice-bento">
        {drills.map((drill) => {
          const Icon = drill.icon;
          return (
            <Link
              key={drill.to}
              to={drill.to}
              className={`dash-practice-card ${drill.featured ? 'dash-practice-card--featured' : ''}`}
            >
              <div className="dash-practice-top">
                <span className="dash-practice-icon" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <ArrowRight
                  size={15}
                  color={drill.featured ? '#EFEEE3' : 'var(--text-muted)'}
                  aria-hidden="true"
                />
              </div>
              <div>
                <div className="dash-practice-title">{drill.title}</div>
                <div className="dash-practice-desc">{drill.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
