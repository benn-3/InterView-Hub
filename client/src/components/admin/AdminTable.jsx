import React from 'react';

export default function AdminTable({
  columns = [],
  rows = [],
  rowKey = (row, idx) => row.id || row._id || idx,
  loading = false,
  emptyMessage = 'No records found.'
}) {
  if (loading && rows.length === 0) {
    return (
      <div className="surface-card" role="status" aria-live="polite">
        Loading records...
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="surface-card" style={{ color: 'var(--text-secondary)' }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={rowKey(row, idx)}>
              {columns.map((col) => (
                <td key={col.key}>
                  {typeof col.render === 'function' ? col.render(row, idx) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
