import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Check,
  BookOpen,
  Layers,
  ShieldAlert,
  BarChart2,
  Sigma,
  X,
} from './icons';
import { ALL_LESSONS, MODULES, type CourseModule } from '../data/curriculum';

interface SidebarProps {
  activeLessonId: string;
  completedLessons: Set<string>;
  onSelectLesson: (lessonId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MODULE_ICONS: Record<CourseModule['accent'], { icon: typeof Layers; bg: string; color: string }> = {
  green: { icon: Layers, bg: 'var(--green-tile)', color: 'var(--green-deep)' },
  violet: { icon: ShieldAlert, bg: 'var(--violet)', color: 'var(--violet-deep)' },
  orange: { icon: BarChart2, bg: 'var(--orange)', color: 'var(--orange-deep)' },
  teal: { icon: Sigma, bg: 'var(--teal-soft)', color: 'var(--teal-deep)' },
};

export function Sidebar({
  activeLessonId,
  completedLessons,
  onSelectLesson,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({
    foundations: true,
    'neyman-pearson': true,
    'gaussian-mean': true,
    'non-gaussian': true,
  });
  const [progressOpen, setProgressOpen] = useState(false);

  const toggleModule = (id: string) => {
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const totalCount = ALL_LESSONS.length;
  const doneCount = completedLessons.size;

  const content = (
    <aside className="flex flex-col h-full bg-[var(--paper)] border-r border-[var(--line)] select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
        <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--ink)]">
          <BookOpen className="w-3.5 h-3.5 text-[var(--muted)]" />
          <span>ESE 5420 · Week 6</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-[var(--muted)]">
            {totalCount} lessons
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-[7px] border border-[var(--line-strong)] text-[var(--ink)]"
            aria-label="Close course menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Module List */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-2">
        {MODULES.map((mod) => {
          const isOpen = openModules[mod.id] ?? true;
          const modDone = mod.lessons.filter((l) => completedLessons.has(l.id)).length;
          const style = MODULE_ICONS[mod.accent];
          const IconComp = style.icon;

          return (
            <div key={mod.id} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[9px] text-left hover:bg-[var(--card-2)]/70 transition-colors cursor-pointer"
              >
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                )}
                <span
                  className="inline-flex items-center justify-center w-5 h-5 rounded-[6px] border border-[var(--line-strong)] shrink-0"
                  style={{ backgroundColor: style.bg, color: style.color }}
                >
                  <IconComp className="w-3 h-3" />
                </span>
                <span className="text-[12px] font-bold text-[var(--ink)] truncate flex-1">
                  {mod.index}. {mod.title}
                </span>
                <span className="text-[10.5px] font-semibold text-[var(--muted)] tabular-nums">
                  {modDone}/{mod.lessons.length}
                </span>
              </button>

              {isOpen && (
                <ul className="pl-3.5 space-y-1">
                  {mod.lessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId;
                    const isDone = completedLessons.has(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            onCloseMobile();
                          }}
                          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-[10px] text-left text-[12px] transition-all cursor-pointer ${
                            isActive
                              ? 'bg-[var(--green)] text-[var(--ink)] font-bold pop-chip'
                              : 'text-[var(--ink-2)] hover:bg-[var(--card-2)]/80 font-medium'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                              isDone
                                ? 'bg-[var(--green-3)] border-[var(--ink)] text-white'
                                : isActive
                                  ? 'border-[var(--ink)] bg-[var(--sheet)]'
                                  : 'border-[var(--line-strong)] bg-transparent'
                            }`}
                          >
                            {isDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className="truncate leading-snug">{lesson.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress Summary */}
      <div className="border-t border-[var(--line)] px-3.5 py-3 bg-[var(--paper-2)]/70">
        <button
          type="button"
          onClick={() => setProgressOpen((o) => !o)}
          className="w-full flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)] cursor-pointer hover:text-[var(--ink)]"
        >
          <span>Progress</span>
          <span className="flex items-center gap-1.5 text-[var(--ink)] tabular-nums">
            {doneCount} / {totalCount}
            {progressOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {/* Progress Bar */}
        <div className="mt-2 h-2 rounded-full bg-[var(--line)] overflow-hidden border border-[var(--line-strong)]">
          <div
            className="h-full bg-[var(--green-3)] transition-all duration-300"
            style={{ width: `${Math.round((doneCount / totalCount) * 100)}%` }}
          />
        </div>

        {progressOpen && (
          <div className="mt-2.5 space-y-1.5 text-[11px]">
            {MODULES.map((m) => {
              const md = m.lessons.filter((l) => completedLessons.has(l.id)).length;
              return (
                <div key={m.id} className="flex items-center justify-between text-[var(--ink-2)]">
                  <span className="truncate">{m.title}</span>
                  <span className="tabular-nums text-[var(--muted)] font-semibold">
                    {md}/{m.lessons.length}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block w-[262px] shrink-0 h-full">{content}</div>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[290px] max-w-[85vw] h-full shadow-2xl">{content}</div>
          <div
            className="flex-1 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
        </div>
      )}
    </>
  );
}
