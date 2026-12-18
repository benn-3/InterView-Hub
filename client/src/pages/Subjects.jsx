import React, { useState, useMemo } from 'react';
import { Search, Filter } from 'lucide-react';
import { matchesSubject } from '../contentRegistry';
import { interviewQuestionsData } from '../data/interviewQuestions';
import { usePublishedContent } from '../hooks/usePublishedContent';
import { getCompletedTopics } from '../utils/storage';
import { useProgress } from '../hooks/useProgress';
import SubjectCard from '../components/common/SubjectCard';
import EmptyState from '../components/common/EmptyState';

export default function Subjects() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const {
    items: rawSubjects,
    loading: loadingSubjects,
    error: subjectsError,
    reload: reloadSubjects,
  } = usePublishedContent('subjects', { limit: 100 });
  const { items: publishedMaterials, loading: loadingMaterials } = usePublishedContent('materials', {
    limit: 500,
  });
  const { items: publishedMcqs } = usePublishedContent('mcqs', { limit: 500 });

  const subjects = useMemo(() => {
    return rawSubjects.map((s) => {
      const slug = s.slug || s.id || s.itemId;
      const topics = publishedMaterials.filter((m) =>
        matchesSubject(m.subjectId || m.subject, slug)
      );
      const mcqsCount = publishedMcqs.filter((q) => matchesSubject(q.subject, slug)).length;
      const questionsCount = interviewQuestionsData.filter((q) =>
        matchesSubject(q.subject, slug)
      ).length;
      return {
        ...s,
        slug,
        shortTitle: s.shortTitle || s.title,
        topics,
        counts: {
          topics: topics.length,
          questions: questionsCount,
          mcqs: mcqsCount,
        },
      };
    });
  }, [rawSubjects, publishedMaterials, publishedMcqs]);

  const progress = useProgress();
  const completedIds = getCompletedTopics();

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set(['All']);
    subjects.forEach(s => {
      if (s.category) set.add(s.category);
    });
    return Array.from(set);
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    return subjects.filter(subj => {
      const matchesSearch =
        subj.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        subj.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        subj.shortTitle.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCat = selectedCategory === 'All' || subj.category === selectedCategory;

      return matchesSearch && matchesCat;
    });
  }, [subjects, searchTerm, selectedCategory]);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div className="page-header-meta">
          <span className="ot-eyebrow">
            <span className="ot-eyebrow-dot" aria-hidden="true" />
            <span>Curriculum Library</span>
          </span>
          <h1 className="page-title">Technical Subjects</h1>
          <p className="page-subtitle">
            Complete structured syllabus across software engineering, core CS, data, cloud, and AI tracks.
          </p>
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search
            size={17}
            color="var(--text-muted)"
            aria-hidden="true"
            style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <label htmlFor="subjects-search-input" className="sr-only">Search subjects</label>
          <input
            id="subjects-search-input"
            type="text"
            className="form-input"
            placeholder="Search subjects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.5rem', borderRadius: 'var(--radius-pill)' }}
          />
        </div>
      </header>

      {/* Category Pills Filter */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }} role="group" aria-label="Filter by subject category">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 600, marginRight: '0.35rem' }}>
          <Filter size={14} aria-hidden="true" />
          <span>Category:</span>
        </div>
        {categories.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`lh-filter-pill ${selectedCategory === cat ? 'active' : ''}`}
            aria-pressed={selectedCategory === cat}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of Subject Cards */}
      {(loadingSubjects || loadingMaterials) && subjects.length === 0 ? (
        <div className="surface-card" aria-busy="true" aria-label="Loading published subjects">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="route-loader-bar" style={{ width: '35%', height: '22px' }} />
            <div className="route-loader-card" style={{ height: '180px' }} />
            <div className="route-loader-card" style={{ height: '180px' }} />
          </div>
        </div>
      ) : subjectsError && subjects.length === 0 ? (
        <EmptyState
          type="content"
          title="Unable to load subjects"
          description={subjectsError}
          actionText="Retry"
          onAction={reloadSubjects}
        />
      ) : filteredSubjects.length === 0 ? (
        <EmptyState
          type="content"
          title="No matching subjects found"
          description={`No subjects matched your filter query "${searchTerm}".`}
          actionText="Clear Filters"
          onAction={() => {
            setSearchTerm('');
            setSelectedCategory('All');
          }}
        />
      ) : (
        <div className="safe-grid">
          {filteredSubjects.map(subj => {
            const completedCount = subj.topics.filter(t => completedIds.includes(t.id)).length;
            const percent = subj.topics.length > 0
              ? Math.round((completedCount / subj.topics.length) * 100)
              : 0;

            return (
              <SubjectCard
                key={subj.slug}
                subject={subj}
                progress={percent}
                completedCount={completedCount}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
