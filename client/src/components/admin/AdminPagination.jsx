import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function AdminPagination({
  page = 1,
  limit = 20,
  total = 0,
  onPageChange
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit && page === 1) return null;

  return (
    <div className="adm-pagination">
      <span style={{ fontSize: 'var(--text-supporting)', color: 'var(--text-secondary)' }}>
        Page <strong>{page}</strong> of {totalPages} ({total} total)
      </span>
      <div className="adm-actions-row">
        <button
          type="button"
          className="btn-secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} /> Previous
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
