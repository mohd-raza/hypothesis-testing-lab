import type { LessonStep } from '../data/curriculum';

interface StepTimelineProps {
  steps: LessonStep[];
  currentIndex: number;
  onSelectStep: (idx: number) => void;
}

export function StepTimeline({ steps, currentIndex, onSelectStep }: StepTimelineProps) {
  return (
    <div className="rounded-[13px] border border-[var(--line)] bg-[var(--card)] px-4 py-3">
      <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--muted)] mb-2.5">
        <span>In this lesson</span>
        <span className="tabular-nums text-[var(--ink-2)]">
          Step {currentIndex + 1} of {steps.length}
        </span>
      </div>

      <div className="relative flex items-center justify-between gap-1 overflow-x-auto pb-0.5">
        {/* Track baseline */}
        <div
          className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-[2px] bg-[var(--line-strong)] pointer-events-none"
          aria-hidden="true"
        />

        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isPast = idx < currentIndex;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`relative z-10 inline-flex items-center gap-1.5 rounded-full transition-all cursor-pointer shrink-0 ${
                isCurrent
                  ? 'bg-[var(--green)] text-[var(--ink)] px-3 py-1 pop-chip font-extrabold text-[11.5px]'
                  : isPast
                    ? 'bg-[var(--green-tile)] border border-[var(--green-tile-line)] text-[var(--green-deep)] w-7 h-7 justify-center font-bold text-[11px] hover:border-[var(--ink)]'
                    : 'bg-[var(--sheet)] border border-[var(--line-strong)] text-[var(--muted)] w-7 h-7 justify-center font-bold text-[11px] hover:border-[var(--ink)] hover:text-[var(--ink)]'
              }`}
              title={`Step ${idx + 1}: ${step.title}`}
            >
              <span className="tabular-nums">{idx + 1}</span>
              {isCurrent && <span className="whitespace-nowrap">{step.shortLabel}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
