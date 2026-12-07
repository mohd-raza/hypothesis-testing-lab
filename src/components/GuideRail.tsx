import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Lightbulb,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  Check,
} from './icons';
import type { Lesson, LessonStep } from '../data/curriculum';
import { MathFormula } from './MathFormula';

interface GuideRailProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  hasNextLesson: boolean;
  nextLessonTitle?: string;
  onBack: () => void;
  onNext: () => void;
}

const BADGE_STYLE: Record<LessonStep['badge'], string> = {
  Problem: 'bg-[var(--rust-soft)] text-[var(--rust-deep)] border-[var(--rust)]',
  Intuition: 'bg-[var(--green-tile)] text-[var(--green-deep)] border-[var(--green-tile-line)]',
  Framework: 'bg-[var(--violet)] text-[var(--violet-deep)] border-[var(--violet-2)]',
  Formula: 'bg-[var(--blue-soft)] text-[var(--ink)] border-[var(--blue)]',
  'Trade-off': 'bg-[var(--orange)] text-[var(--orange-deep)] border-[var(--orange-2)]',
  'Case I': 'bg-[var(--rust-soft)] text-[var(--rust-deep)] border-[var(--rust)]',
  'Case II': 'bg-[var(--orange)] text-[var(--orange-deep)] border-[var(--orange-2)]',
  'Case III': 'bg-[var(--violet)] text-[var(--violet-deep)] border-[var(--violet-2)]',
  CLT: 'bg-[var(--teal-soft)] text-[var(--teal-deep)] border-[var(--teal)]',
  Interactive: 'bg-[var(--green)] text-[var(--ink)] border-[var(--ink)]',
  Recap: 'bg-[var(--green-tile)] text-[var(--green-deep)] border-[var(--green-3)]',
};

export function GuideRail({
  lesson,
  step,
  stepIndex,
  hasNextLesson,
  nextLessonTitle,
  onBack,
  onNext,
}: GuideRailProps) {
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === lesson.steps.length - 1;
  const nextStepLabel = !isLast
    ? `Next: ${lesson.steps[stepIndex + 1].shortLabel}`
    : hasNextLesson
      ? nextLessonTitle ?? 'Next Lesson'
      : 'Open Graph Lab';

  const calloutStyle = (kind: NonNullable<LessonStep['callout']>['kind']) => {
    switch (kind) {
      case 'watch':
        return {
          wrap: 'bg-[var(--orange)]/55 border-[var(--orange-2)] text-[var(--orange-deep)]',
          icon: <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />,
        };
      case 'idea':
        return {
          wrap: 'bg-[var(--green-tile)]/80 border-[var(--green-tile-line)] text-[var(--green-deep)]',
          icon: <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />,
        };
      case 'try':
        return {
          wrap: 'bg-[var(--violet)]/65 border-[var(--violet-2)] text-[var(--violet-deep)]',
          icon: <SlidersHorizontal className="w-4 h-4 shrink-0 mt-0.5" />,
        };
      case 'next':
        return {
          wrap: 'bg-[var(--teal-soft)]/70 border-[var(--teal)] text-[var(--teal-deep)]',
          icon: <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />,
        };
    }
  };

  return (
    <aside className="w-full xl:w-[372px] shrink-0 flex flex-col gap-3.5 h-full">
      {/* Top Active Step Card */}
      <div className="flex-1 flex flex-col rounded-[16px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] overflow-hidden">
        {/* Step Header */}
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5 border-b border-[var(--line-soft)]">
          <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--muted)] tabular-nums">
            Step {stepIndex + 1} / {lesson.steps.length}
          </span>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-[0.06em] border ${
              BADGE_STYLE[step.badge]
            }`}
          >
            {step.badge}
          </span>
        </div>

        {/* Scrollable Step Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="space-y-3.5"
          >
              <h2 className="text-[19px] font-extrabold leading-snug tracking-[-0.02em] text-[var(--ink)]">
                {step.title}
              </h2>

              <div className="space-y-2.5 font-prose text-[13.8px] leading-[1.6] text-[var(--ink-2)]">
                {step.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              {/* KaTeX Formula Card */}
              {step.formula && (
                <div className="rounded-[12px] border border-[var(--line-strong)] bg-[var(--paper-2)] px-3.5 py-2.5">
                  <div className="text-[9.5px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)] mb-1">
                    {step.formula.label}
                  </div>
                  <MathFormula tex={step.formula.tex} display className="text-[13px]" />
                  {step.formula.note && (
                    <p className="mt-1.5 text-[11px] text-[var(--muted)] font-prose leading-snug">
                      {step.formula.note}
                    </p>
                  )}
                </div>
              )}

              {/* Recap Checkmarks */}
              {step.recapItems && (
                <ul className="space-y-2 pt-0.5">
                  {step.recapItems.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 font-prose text-[13px] leading-snug text-[var(--ink-2)]"
                    >
                      <span className="mt-0.5 w-4 h-4 rounded-full bg-[var(--green)] border border-[var(--ink)] flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[var(--ink)] stroke-[3]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Callout Box */}
              {step.callout && (() => {
                const st = calloutStyle(step.callout.kind);
                return (
                  <div className={`rounded-[12px] border px-3.5 py-2.5 flex items-start gap-2.5 ${st.wrap}`}>
                    {st.icon}
                    <div>
                      <div className="text-[10.5px] font-extrabold uppercase tracking-[0.07em]">
                        {step.callout.label}
                      </div>
                      <p className="mt-0.5 font-prose text-[12.5px] leading-snug text-[var(--ink-2)]">
                        {step.callout.text}
                      </p>
                    </div>
                  </div>
                );
              })()}
          </motion.div>
        </div>

        {/* Navigation Footer */}
        <div className="px-4 py-3 border-t border-[var(--line)] bg-[var(--card)] space-y-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              disabled={isFirst}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-[var(--sheet)] text-[12px] font-bold text-[var(--ink)] pop-btn cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={onNext}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-[var(--green)] text-[12px] font-extrabold text-[var(--ink)] pop-btn cursor-pointer truncate"
            >
              <span className="truncate">{nextStepLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
          <div className="text-center text-[10px] text-[var(--muted)]">
            <kbd className="px-1 py-0.5 rounded border border-[var(--line-strong)] bg-[var(--sheet)] text-[9.5px]">
              ←
            </kbd>{' '}
            <kbd className="px-1 py-0.5 rounded border border-[var(--line-strong)] bg-[var(--sheet)] text-[9.5px]">
              →
            </kbd>{' '}
            step ·{' '}
            <kbd className="px-1 py-0.5 rounded border border-[var(--line-strong)] bg-[var(--sheet)] text-[9.5px]">
              R
            </kbd>{' '}
            replay ·{' '}
            <kbd className="px-1 py-0.5 rounded border border-[var(--line-strong)] bg-[var(--sheet)] text-[9.5px]">
              Space
            </kbd>{' '}
            pause
          </div>
        </div>
      </div>

      {/* Bottom "You'll Learn" Card */}
      <div className="rounded-[15px] border border-[var(--line-strong)] bg-[var(--card)] px-4 py-3">
        <div className="text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)] mb-2">
          You’ll learn
        </div>
        <ul className="space-y-1.5">
          {lesson.youWillLearn.map((item, idx) => {
            const reached = stepIndex >= Math.floor((idx / lesson.youWillLearn.length) * lesson.steps.length);
            return (
              <li
                key={item}
                className="flex items-start gap-2 font-prose text-[12.2px] leading-snug text-[var(--ink-2)]"
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 transition-colors ${
                    reached ? 'text-[var(--green-3)]' : 'text-[var(--line-strong)]'
                  }`}
                />
                <span>{item}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
