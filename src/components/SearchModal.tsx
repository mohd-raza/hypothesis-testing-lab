import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight } from './icons';
import { ALL_LESSONS } from '../data/curriculum';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onJump: (lessonId: string, stepIndex: number) => void;
}

export function SearchModal({ open, onClose, onJump }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: {
      lessonId: string;
      lessonTitle: string;
      moduleLabel: string;
      stepIndex: number;
      stepTitle: string;
      badge: string;
      snippet: string;
    }[] = [];

    for (const lesson of ALL_LESSONS) {
      lesson.steps.forEach((step, idx) => {
        const hay = `${lesson.title} ${lesson.moduleTitle} ${step.title} ${step.badge} ${step.paragraphs.join(' ')} ${step.formula?.label ?? ''}`.toLowerCase();
        if (!q || hay.includes(q)) {
          out.push({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            moduleLabel: `${lesson.moduleIndex}. ${lesson.moduleTitle}`,
            stepIndex: idx,
            stepTitle: step.title,
            badge: step.badge,
            snippet: step.paragraphs[0] ?? '',
          });
        }
      });
    }
    return out.slice(0, 14);
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 backdrop-blur-[2px] pt-[10vh] px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[600px] rounded-[16px] border-[1.5px] border-[var(--ink)] bg-[var(--sheet)] shadow-[3px_5px_0_var(--drop)] overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--line)]">
          <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ESE 5420 concepts (e.g. Case III, Type-II, CLT, noise, σ̂)…"
            className="flex-1 bg-transparent text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-[7px] border border-[var(--line-strong)] inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[var(--line-soft)]">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-[12.5px] text-[var(--muted)]">
              No matching steps found for "{query}".
            </div>
          ) : (
            results.map((r) => (
              <button
                key={`${r.lessonId}-${r.stepIndex}`}
                type="button"
                onClick={() => {
                  onJump(r.lessonId, r.stepIndex);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[var(--card-2)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[10.5px] font-bold text-[var(--muted)]">
                    <span>{r.moduleLabel}</span>
                    <span>·</span>
                    <span className="text-[var(--ink-2)]">{r.lessonTitle}</span>
                    <span className="px-1.5 py-0.2 rounded bg-[var(--green-tile)] text-[var(--green-deep)] text-[9.5px]">
                      Step {r.stepIndex + 1}
                    </span>
                  </div>
                  <div className="text-[13px] font-bold text-[var(--ink)] truncate mt-0.5">
                    {r.stepTitle}
                  </div>
                  <div className="text-[11.5px] font-prose text-[var(--muted)] truncate">
                    {r.snippet}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
