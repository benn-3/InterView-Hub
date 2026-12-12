import React, { useRef } from 'react';
import { RotateCcw, Copy, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../../../shared/data/codingBank';

export default function CodeEditorPane({
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onResetTemplate,
  onRunShortcut,
  readOnly = false,
}) {
  const [copied, setCopied] = React.useState(false);
  const gutterRef = useRef(null);
  const textareaRef = useRef(null);

  const lineCount = Math.max(12, String(code || '').split('\n').length);

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (onRunShortcut) onRunShortcut();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent = language === 'python' || language === 'java' || language === 'cpp' ? '    ' : '  ';
      const next = code.slice(0, start) + indent + code.slice(end);
      onCodeChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + indent.length;
      });
      return;
    }

    if (e.key === 'Enter') {
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const leading = currentLine.match(/^(\s*)/)?.[1] || '';
      if (leading) {
        e.preventDefault();
        const extra = currentLine.trimEnd().endsWith('{') || currentLine.trimEnd().endsWith(':') ? '  ' : '';
        const next = code.slice(0, start) + '\n' + leading + extra + code.slice(el.selectionEnd);
        onCodeChange(next);
        requestAnimationFrame(() => {
          el.selectionStart = el.selectionEnd = start + 1 + leading.length + extra.length;
        });
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="coding-editor-wrapper">
      <div className="coding-editor-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label htmlFor="coding-lang-select" style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Language:
          </label>
          <select
            id="coding-lang-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            disabled={readOnly}
            style={{
              padding: '0.35rem 0.65rem',
              borderRadius: '8px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy source code"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.32rem 0.65rem',
              borderRadius: '8px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              fontSize: '0.78rem',
              fontWeight: 600,
            }}
          >
            {copied ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          {onResetTemplate && (
            <button
              type="button"
              onClick={onResetTemplate}
              disabled={readOnly}
              title="Reset to starter template"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.32rem 0.65rem',
                borderRadius: '8px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="coding-editor-body">
        <div ref={gutterRef} className="coding-gutter" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          className="coding-textarea"
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          spellCheck={false}
          aria-label="Source code editor"
        />
      </div>
    </div>
  );
}
