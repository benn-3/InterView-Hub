import React, { useRef, useState } from 'react';
import { RotateCcw, Copy, Check, Type } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../../../shared/data/codingBank.js';
import { useTheme } from '../../context/ThemeContext';

const FONT_SIZE_OPTIONS = [
  { id: 'sm', label: '13px', className: 'cd-font-sm' },
  { id: 'md', label: '14px', className: 'cd-font-md' },
  { id: 'lg', label: '16px', className: 'cd-font-lg' }
];

export default function CodeEditorPane({
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onResetTemplate,
  onRunShortcut,
  readOnly = false,
  supportedLanguages = SUPPORTED_LANGUAGES
}) {
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);
  const [fontSizeIdx, setFontSizeIdx] = useState(1); // default 14px (md)
  const gutterRef = useRef(null);
  const textareaRef = useRef(null);

  const lines = String(code || '').split('\n');
  const lineCount = Math.max(12, lines.length);
  const charCount = String(code || '').length;
  const activeFont = FONT_SIZE_OPTIONS[fontSizeIdx] || FONT_SIZE_OPTIONS[1];
  const languageChoices =
    Array.isArray(supportedLanguages) && supportedLanguages.length > 0
      ? SUPPORTED_LANGUAGES.filter((l) =>
          typeof supportedLanguages[0] === 'string'
            ? supportedLanguages.includes(l.id)
            : true
        )
      : SUPPORTED_LANGUAGES;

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

    if (readOnly) return;

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = textareaRef.current;
      if (!el) return;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const indent =
        language === 'python' || language === 'java' || language === 'cpp' ? '    ' : '  ';
      const next = code.slice(0, start) + indent + code.slice(end);
      onCodeChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = start + indent.length;
        el.selectionEnd = start + indent.length;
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
      if (leading || currentLine.trimEnd().endsWith('{') || currentLine.trimEnd().endsWith(':')) {
        e.preventDefault();
        const extra =
          currentLine.trimEnd().endsWith('{') || currentLine.trimEnd().endsWith(':') ? '  ' : '';
        const next = code.slice(0, start) + '\n' + leading + extra + code.slice(el.selectionEnd);
        onCodeChange(next);
        requestAnimationFrame(() => {
          const cursorPos = start + 1 + leading.length + extra.length;
          el.selectionStart = cursorPos;
          el.selectionEnd = cursorPos;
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
      // Ignore clipboard failures in restricted contexts
    }
  };

  const cycleFontSize = () => {
    setFontSizeIdx((prev) => (prev + 1) % FONT_SIZE_OPTIONS.length);
  };

  return (
    <div className={`cd-editor-wrapper ${activeFont.className}`}>
      <div className="cd-editor-toolbar">
        <div className="cd-editor-group">
          <label htmlFor="coding-lang-select" className="cd-editor-label">
            Language:
          </label>
          <select
            id="coding-lang-select"
            className="cd-editor-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            disabled={readOnly}
          >
            {languageChoices.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <div className="cd-editor-group">
          <button
            type="button"
            className="cd-editor-toolbtn"
            onClick={cycleFontSize}
            title="Cycle editor font size"
            aria-label={`Change editor font size (current ${activeFont.label})`}
          >
            <Type size={13} aria-hidden="true" />
            <span>{activeFont.label}</span>
          </button>

          <button
            type="button"
            className="cd-editor-toolbtn"
            onClick={handleCopy}
            title="Copy source code"
            aria-label={copied ? 'Source code copied to clipboard' : 'Copy source code'}
          >
            {copied ? (
              <Check size={13} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
            ) : (
              <Copy size={13} aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          {onResetTemplate && (
            <button
              type="button"
              className="cd-editor-toolbtn"
              onClick={onResetTemplate}
              disabled={readOnly}
              title="Reset code to starter template"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="cd-editor-body">
        <div ref={gutterRef} className="cd-gutter" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx + 1}>{idx + 1}</div>
          ))}
        </div>

        <textarea
          ref={textareaRef}
          className="cd-textarea"
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          placeholder="// Write your solution here..."
          aria-label="Source code editor"
        />
      </div>

      <div className="cd-editor-statusbar">
        <span>
          {lines.length} line{lines.length === 1 ? '' : 's'} · {charCount} chars
        </span>
        <span>
          Theme: {theme === 'light' ? 'Light' : 'Dark'} · Tab indents · Ctrl+Enter runs
        </span>
      </div>
    </div>
  );
}
