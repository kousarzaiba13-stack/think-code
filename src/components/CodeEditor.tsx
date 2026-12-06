import React, { useRef } from 'react';
import { FileCode2, Play, Loader2 } from 'lucide-react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  filename: string;
  variant?: 'home' | 'workspace';
  minRows?: number;
  onRun?: () => void;
  isRunning?: boolean;
  id?: string;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  filename,
  variant = 'home',
  minRows = 6,
  onRun,
  isRunning = false,
  id = 'code-editor-textarea',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lines = value.split('\n');
  const lineCount = Math.max(minRows, lines.length);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = value.slice(0, start) + '    ' + value.slice(end);
      onChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  return (
    <div
      className={`bg-editor-bg rounded-[20px] overflow-hidden border border-dark-outline ${
        variant === 'workspace'
          ? 'shadow-[0_4px_24px_rgba(124,58,237,0.12)]'
          : 'shadow-inner'
      }`}
    >
      <div
        className={`px-4 ${
          variant === 'workspace' ? 'py-3' : 'py-2.5'
        } border-b border-dark-outline flex items-center justify-between gap-3`}
      >
        {variant === 'home' ? (
          <>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
              <span className="font-[family-name:var(--font-code)] text-[12px] leading-[18px] text-editor-muted ml-2">
                {filename}
              </span>
            </div>
            <span className="font-[family-name:var(--font-code)] text-[12px] leading-[18px] text-editor-muted">
              UTF-8
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <FileCode2 className="w-4 h-4 text-pink-400 shrink-0" aria-hidden="true" />
              <span className="font-[family-name:var(--font-code)] text-[14px] leading-[22px] text-editor-text truncate">
                {filename}
              </span>
            </div>
            {onRun && (
              <button
                type="button"
                onClick={onRun}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[13px] leading-[18px] font-medium hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-60 disabled:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isRunning ? 'Running...' : 'Run'}</span>
              </button>
            )}
          </>
        )}
      </div>

      <div className="flex overflow-x-auto">
        <div
          aria-hidden="true"
          className={`py-4 pl-4 pr-3 select-none text-right font-[family-name:var(--font-code)] text-[14px] text-editor-muted border-r border-dark-outline/60 shrink-0 ${
            variant === 'workspace' ? 'leading-[24px]' : 'leading-[22px]'
          }`}
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          id={id}
          rows={lineCount}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          aria-label="Python code editor"
          className={`w-full bg-editor-bg text-editor-text font-[family-name:var(--font-code)] text-[14px] p-4 border-0 focus:ring-0 focus:outline-none resize-none selection:bg-light-primary/40 ${
            variant === 'workspace' ? 'leading-[24px]' : 'leading-[22px]'
          }`}
        />
      </div>
    </div>
  );
};
