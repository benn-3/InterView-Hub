import React from 'react';

export default function ProgressBar({
  progress = 0,
  height = 8,
  color = 'var(--accent-primary)',
  showLabel = false,
  ariaLabel = 'Progress'
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div style={{ width: '100%' }}>
      {showLabel && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            marginBottom: '0.4rem',
            fontWeight: 600
          }}
        >
          <span>Progress</span>
          <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-heading)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {clamped}%
          </span>
        </div>
      )}
      <div
        style={{
          width: '100%',
          height: `${height}px`,
          backgroundColor: 'var(--progress-track, var(--bg-tertiary))',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
          position: 'relative'
        }}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          style={{
            width: `${clamped}%`,
            height: '100%',
            background: color,
            borderRadius: 'var(--radius-full)',
            transition: 'width 0.32s cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        />
      </div>
    </div>
  );
}
