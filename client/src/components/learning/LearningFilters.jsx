import React from 'react';
import { Search, X } from 'lucide-react';

const STATUS_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'Strong', label: 'Strong' },
  { id: 'Improving', label: 'In Progress' },
  { id: 'Needs Improvement', label: 'Needs Improvement' },
  { id: 'Not Started', label: 'Not Started' },
];

export default function LearningFilters({
  searchTerm,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories = [],
  statusFilter,
  onStatusChange,
  sortBy,
  onSortChange,
  totalMatched,
  totalSubjects,
  onClearFilters,
}) {
  const hasActiveFilter =
    Boolean(searchTerm.trim()) || selectedCategory !== 'All' || statusFilter !== 'all';

  return (
    <div className="surface-card lh-filters-bar" role="region" aria-label="Filter and search subjects">
      <div className="lh-filters-top">
        <div className="form-field">
          <label htmlFor="lh-subject-search">Search subjects or topics</label>
          <div className="lh-search-box">
            <Search size={15} className="lh-search-icon" aria-hidden="true" />
            <input
              id="lh-subject-search"
              type="text"
              className="form-input lh-search-input"
              placeholder="Search OOP, Kubernetes, SQL, ML..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="lh-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear subject search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="lh-category-select">Category</label>
          <select
            id="lh-category-select"
            className="form-select"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="All">All Categories ({totalSubjects})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="lh-sort-select">Sort by</label>
          <select
            id="lh-sort-select"
            className="form-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="default">Curriculum Order</option>
            <option value="progress_desc">Highest Completion</option>
            <option value="progress_asc">Lowest Completion</option>
            <option value="priority">Needs Improvement First</option>
            <option value="name">Alphabetical (A–Z)</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          {hasActiveFilter && (
            <button type="button" className="btn-secondary" onClick={onClearFilters}>
              Reset Filters
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
        <div className="lh-filter-pills" role="group" aria-label="Filter by learning status">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`lh-filter-pill ${statusFilter === opt.id ? 'active' : ''}`}
              onClick={() => onStatusChange(opt.id)}
              aria-pressed={statusFilter === opt.id}
            >
              {opt.id === 'all' ? `All (${totalSubjects})` : opt.label}
            </button>
          ))}
        </div>

        <span style={{ fontSize: 'var(--text-meta)', color: 'var(--text-muted)' }}>
          Showing {totalMatched} of {totalSubjects} subjects
        </span>
      </div>
    </div>
  );
}
