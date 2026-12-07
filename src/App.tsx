import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Menu,
  Search,
  Sun,
  Moon,
  BookOpen,
  FlaskConical,
  FileSpreadsheet,
  Code2,
  Clock,
  Layers,
  Signal,
  BarChart3,
} from './components/icons';
import { ALL_LESSONS, getLessonById } from './data/curriculum';
import { Sidebar } from './components/Sidebar';
import { InteractiveBarStage } from './components/InteractiveBarStage';
import { StepTimeline } from './components/StepTimeline';
import { GuideRail } from './components/GuideRail';
import { SearchModal } from './components/SearchModal';
import { GraphLabView } from './components/GraphLabView';
import { CheatsheetView } from './components/CheatsheetView';
import { BuildGuideView } from './components/BuildGuideView';

type TopTab = 'learn' | 'lab' | 'cheatsheet' | 'build';

const STORAGE_PROGRESS_KEY = 'ese5420-ht-completed-v1';
const STORAGE_THEME_KEY = 'ese5420-ht-theme-v1';

function parseHash(): { lessonId: string; stepIndex: number; tab: TopTab } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (raw === 'lab') return { lessonId: ALL_LESSONS[0].id, stepIndex: 0, tab: 'lab' };
  if (raw === 'cheatsheet') return { lessonId: ALL_LESSONS[0].id, stepIndex: 0, tab: 'cheatsheet' };
  if (raw === 'build') return { lessonId: ALL_LESSONS[0].id, stepIndex: 0, tab: 'build' };
  const [lessonPart, stepPart] = raw.split('/');
  const lesson = ALL_LESSONS.find((l) => l.id === lessonPart) ?? ALL_LESSONS[0];
  const parsedStep = parseInt(stepPart ?? '1', 10);
  const stepIndex = Number.isFinite(parsedStep)
    ? Math.max(0, Math.min(lesson.steps.length - 1, parsedStep - 1))
    : 0;
  return { lessonId: lesson.id, stepIndex, tab: 'learn' };
}

export default function App() {
  const initial = useMemo(() => parseHash(), []);
  const [activeTab, setActiveTab] = useState<TopTab>(initial.tab);
  const [activeLessonId, setActiveLessonId] = useState<string>(initial.lessonId);
  const [stepIndex, setStepIndex] = useState<number>(initial.stepIndex);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [completedLessons, setCompletedLessons] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PROGRESS_KEY) ?? '[]');
      return new Set<string>(Array.isArray(saved) ? saved : []);
    } catch {
      return new Set<string>();
    }
  });

  const lesson = useMemo(() => getLessonById(activeLessonId), [activeLessonId]);
  const safeStepIndex = Math.max(0, Math.min(lesson.steps.length - 1, stepIndex));
  const currentStep = lesson.steps[safeStepIndex];
  const lessonOrderIndex = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
  const nextLesson =
    lessonOrderIndex >= 0 && lessonOrderIndex < ALL_LESSONS.length - 1
      ? ALL_LESSONS[lessonOrderIndex + 1]
      : null;

  // Apply light/dark theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }, [theme]);

  // Listen to direct URL hash navigation & browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash();
      setActiveTab(parsed.tab);
      setActiveLessonId(parsed.lessonId);
      setStepIndex(parsed.stepIndex);
      setIsPaused(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep URL hash synchronized
  useEffect(() => {
    if (activeTab === 'learn') {
      const target = `#/${lesson.id}/${safeStepIndex + 1}`;
      if (window.location.hash !== target) {
        window.history.replaceState(null, '', target);
      }
      document.title = `${lesson.title} · ESE 5420 Hypothesis Testing`;
    } else {
      const target = `#/${activeTab}`;
      if (window.location.hash !== target) {
        window.history.replaceState(null, '', target);
      }
      const names: Record<TopTab, string> = {
        learn: 'Learn',
        lab: 'Graph Lab',
        cheatsheet: 'Cheatsheet',
        build: 'Build Guide',
      };
      document.title = `${names[activeTab]} · ESE 5420 Hypothesis Testing`;
    }
  }, [activeTab, lesson.id, lesson.title, safeStepIndex]);

  // Mark lesson complete when reaching its Recap step
  useEffect(() => {
    if (activeTab === 'learn' && safeStepIndex === lesson.steps.length - 1) {
      setCompletedLessons((prev) => {
        if (prev.has(lesson.id)) return prev;
        const next = new Set(prev);
        next.add(lesson.id);
        localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify([...next]));
        return next;
      });
    }
  }, [activeTab, lesson.id, lesson.steps.length, safeStepIndex]);

  const handleSelectLesson = useCallback((id: string) => {
    setActiveTab('learn');
    setActiveLessonId(id);
    setStepIndex(0);
    setIsPaused(false);
  }, []);

  const handleBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
    setIsPaused(false);
  }, []);

  const handleNext = useCallback(() => {
    if (safeStepIndex < lesson.steps.length - 1) {
      setStepIndex(safeStepIndex + 1);
      setIsPaused(false);
    } else if (nextLesson) {
      setActiveLessonId(nextLesson.id);
      setStepIndex(0);
      setIsPaused(false);
    } else {
      setActiveTab('lab');
    }
  }, [safeStepIndex, lesson.steps.length, nextLesson]);

  const handleReplay = useCallback(() => {
    setIsPaused(false);
    setReplayNonce((n) => n + 1);
  }, []);

  // Keyboard shortcuts (← → step, R replay, Space pause, ⌘K search, Esc close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
        return;
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        return;
      }
      if (searchOpen || activeTab !== 'learn') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleBack();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleReplay();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, activeTab, handleNext, handleBack, handleReplay]);

  const navTabs: { id: TopTab; label: string; icon: typeof BookOpen }[] = [
    { id: 'learn', label: 'Learn', icon: BookOpen },
    { id: 'lab', label: 'Graph Lab', icon: FlaskConical },
    { id: 'cheatsheet', label: 'Cheatsheet', icon: FileSpreadsheet },
    { id: 'build', label: 'Build Guide', icon: Code2 },
  ];

  return (
    <div className="h-[100dvh] flex flex-col bg-[var(--paper)] text-[var(--ink)] overflow-hidden">
      {/* Top Navigation Bar (matching designed-to-scale editorial layout) */}
      <header className="no-print h-[56px] shrink-0 border-b border-[var(--line)] bg-[var(--paper)] px-3.5 sm:px-5 flex items-center justify-between gap-3 z-20">
        {/* Left: Hamburger + Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          {activeTab === 'learn' && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[9px] border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink)] cursor-pointer"
              aria-label="Open course menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('learn')}
            className="flex items-center gap-2.5 cursor-pointer group min-w-0"
          >
            <span className="w-8 h-8 rounded-[9px] bg-[var(--green)] border-[1.5px] border-[var(--ink)] shadow-[1.5px_2px_0_var(--drop)] inline-flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-[var(--ink)]" />
            </span>
            <span className="text-[14.5px] font-extrabold tracking-[-0.03em] truncate">
              Hypothesis{' '}
              <span className="px-1 rounded-[4px] bg-[var(--green)] text-[var(--ink)]">
                Testing
              </span>
            </span>
          </button>
        </div>

        {/* Center: 4 Mode Tabs */}
        <nav className="hidden md:flex items-center gap-1 p-1 rounded-[12px] border border-[var(--line-strong)] bg-[var(--sheet)]">
          {navTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[12px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--green)] text-[var(--ink)] pop-chip'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Search + Theme Toggle + Course Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-[10px] border border-[var(--line-strong)] bg-[var(--sheet)] text-[11.5px] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            title="Search lessons & concepts (⌘K)"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search concepts…</span>
            <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-[var(--card-2)] border border-[var(--line-strong)] text-[10px] font-bold text-[var(--ink-2)]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            title={theme === 'light' ? 'Switch to dark notebook theme' : 'Switch to light paper theme'}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <div className="hidden xl:flex flex-col items-end leading-tight pl-1">
            <span className="text-[9.5px] font-semibold text-[var(--muted)]">Penn Engineering</span>
            <span className="text-[11px] font-extrabold text-[var(--ink)]">ESE 5420 · Wk 6</span>
          </div>
        </div>
      </header>

      {/* Compact mobile mode bar */}
      <div className="no-print md:hidden flex items-center gap-1 px-3 py-1.5 border-b border-[var(--line)] bg-[var(--paper-2)] overflow-x-auto">
        {navTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11px] font-bold shrink-0 cursor-pointer ${
                active ? 'bg-[var(--green)] text-[var(--ink)] pop-chip' : 'text-[var(--muted)]'
              }`}
            >
              <Icon className="w-3 h-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Main Content Body */}
      {activeTab === 'learn' && (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <Sidebar
            activeLessonId={lesson.id}
            completedLessons={completedLessons}
            onSelectLesson={handleSelectLesson}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          {/* Center Sheet + Right Guide Rail */}
          <div className="flex-1 min-w-0 flex flex-col xl:flex-row gap-3.5 p-3 sm:p-4 overflow-y-auto xl:overflow-hidden">
            {/* Center Lesson Sheet */}
            <main className="flex-1 min-w-0 flex flex-col gap-3 rounded-[18px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 sm:p-5 xl:overflow-y-auto">
              {/* Lesson Header */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[var(--muted)]">
                  <span>
                    {lesson.moduleIndex}. {lesson.moduleTitle} / Lesson {lesson.lessonNumber} of{' '}
                    {lesson.totalInModule}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--card-2)] border border-[var(--line)] text-[10.5px] font-bold text-[var(--ink-2)]">
                    {lesson.slideRef}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.03em] leading-tight text-[var(--ink)]">
                    {lesson.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[var(--ink-2)]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--paper-2)] border border-[var(--line-strong)]">
                      <Clock className="w-3 h-3 text-[var(--muted)]" />
                      {lesson.duration}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--paper-2)] border border-[var(--line-strong)]">
                      <Signal className="w-3 h-3 text-[var(--muted)]" />
                      {lesson.level}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--paper-2)] border border-[var(--line-strong)]">
                      <Layers className="w-3 h-3 text-[var(--muted)]" />
                      {lesson.steps.length} steps
                    </span>
                  </div>
                </div>

                <p className="font-prose text-[13.8px] text-[var(--muted)] leading-snug">
                  {lesson.subtitle}
                </p>
              </div>

              {/* Animated Interactive Bar Graph Stage */}
              <InteractiveBarStage
                step={currentStep}
                replayNonce={replayNonce}
                isPaused={isPaused}
                onTogglePause={() => setIsPaused((p) => !p)}
                onReplay={handleReplay}
              />

              {/* Bottom Step Timeline */}
              <StepTimeline
                steps={lesson.steps}
                currentIndex={safeStepIndex}
                onSelectStep={(idx) => {
                  setStepIndex(idx);
                  setIsPaused(false);
                }}
              />
            </main>

            {/* Right Narrative Guide Rail */}
            <GuideRail
              lesson={lesson}
              step={currentStep}
              stepIndex={safeStepIndex}
              hasNextLesson={Boolean(nextLesson)}
              nextLessonTitle={nextLesson?.title}
              onBack={handleBack}
              onNext={handleNext}
            />
          </div>
        </div>
      )}

      {activeTab === 'lab' && <GraphLabView />}
      {activeTab === 'cheatsheet' && <CheatsheetView />}
      {activeTab === 'build' && <BuildGuideView />}

      {/* ⌘K Quick Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onJump={(lessonId, sIdx) => {
          setActiveTab('learn');
          setActiveLessonId(lessonId);
          setStepIndex(sIdx);
          setIsPaused(false);
        }}
      />
    </div>
  );
}
