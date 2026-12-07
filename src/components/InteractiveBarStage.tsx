import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { scaleLinear } from 'd3-scale';
import {
  RotateCcw,
  Pause,
  Play,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Activity,
  BarChart3,
  Target,
  TrendingUp,
  Shuffle,
} from './icons';
import type { LessonStep, VizConfig } from '../data/curriculum';
import {
  type BarBin,
  type PopulationShape,
  type TestCase,
  buildEmpiricalBins,
  buildNormalBins,
  buildStudentTBins,
  createRng,
  evaluateHypothesisTest,
  fmtNum,
  fmtPct,
  normalCdf,
  normalPdf,
  populationPdf,
  sampleNormal,
  simulateSampleMeanStats,
  studentTCdf,
  tCritical,
  zCritical,
} from '../lib/stats';

interface InteractiveBarStageProps {
  step: LessonStep;
  replayNonce: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onReplay: () => void;
}

interface HoveredBarInfo {
  x: number;
  y: number;
  title: string;
  range: string;
  metric: string;
  region: string;
  accent: string;
}

interface KpiChip {
  label: string;
  value: string;
  tone?: 'neutral' | 'green' | 'rust' | 'violet' | 'amber';
  icon: 'activity' | 'target' | 'chart' | 'check' | 'alert' | 'trend';
}

const SVG_W = 820;
const SVG_H = 330;
const PAD = { top: 28, right: 26, bottom: 44, left: 46 };
const PLOT_W = SVG_W - PAD.left - PAD.right;
const PLOT_H = SVG_H - PAD.top - PAD.bottom;

const ALPHA_PRESETS = [0.1, 0.05, 0.01, 0.001];

const CASE_LABELS: Record<TestCase, { short: string; formula: string }> = {
  case1: { short: 'Case I', formula: 'μ > μ₀' },
  case2: { short: 'Case II', formula: 'μ < μ₀' },
  case3: { short: 'Case III', formula: 'μ ≠ μ₀' },
};

const POP_LABELS: Record<PopulationShape, string> = {
  exponential: 'Exponential (Skewed)',
  bimodal: 'Bimodal (2 Peaks)',
  uniform: 'Uniform (Flat)',
  gaussian: 'Gaussian (Bell)',
};

export function InteractiveBarStage({
  step,
  replayNonce,
  isPaused,
  onTogglePause,
  onReplay,
}: InteractiveBarStageProps) {
  const cfg: VizConfig = step.viz;

  // Interactive overrides reset automatically whenever step changes
  const [testCase, setTestCase] = useState<TestCase>(cfg.testCase ?? 'case1');
  const [alpha, setAlpha] = useState<number>(cfg.alpha ?? 0.05);
  const [observedT, setObservedT] = useState<number | null>(cfg.observedT ?? null);
  const [customCutoff, setCustomCutoff] = useState<number>(cfg.customCutoff ?? 1.645);
  const [haShiftT, setHaShiftT] = useState<number>(cfg.haShiftT ?? 2.5);
  const [sampleN, setSampleN] = useState<number>(cfg.n ?? 30);
  const [popShape, setPopShape] = useState<PopulationShape>(cfg.populationShape ?? 'exponential');
  const [noiseDrift, setNoiseDrift] = useState<number>(cfg.noiseDrift ?? 0);
  const [simSeed, setSimSeed] = useState<number>(42);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hovered, setHovered] = useState<HoveredBarInfo | null>(null);

  // Animation states
  const [streamProgress, setStreamProgress] = useState<number>(cfg.animateStream ? 0.12 : 1);
  const [sweepPhase, setSweepPhase] = useState<number>(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingCutoff, setDraggingCutoff] = useState(false);

  // Sync local interactive state on step change
  useEffect(() => {
    setTestCase(cfg.testCase ?? 'case1');
    setAlpha(cfg.alpha ?? 0.05);
    setObservedT(cfg.observedT ?? null);
    setCustomCutoff(cfg.customCutoff ?? 1.645);
    setHaShiftT(cfg.haShiftT ?? 2.5);
    setSampleN(cfg.n ?? 30);
    setPopShape(cfg.populationShape ?? 'exponential');
    setNoiseDrift(cfg.noiseDrift ?? 0);
    setHovered(null);
    setStreamProgress(cfg.animateStream ? 0.1 : 1);
    setSweepPhase(0);
  }, [step.id, replayNonce]);

  // Animate streaming noise bars when animateStream is active
  useEffect(() => {
    if (!cfg.animateStream || isPaused) return;
    if (streamProgress >= 1) return;
    const timer = window.setInterval(() => {
      setStreamProgress((prev) => {
        const next = prev + 0.08;
        return next >= 1 ? 1 : next;
      });
    }, 110);
    return () => window.clearInterval(timer);
  }, [cfg.animateStream, isPaused, streamProgress]);

  // Animate threshold sweep on Step 5 of Type-I vs Type-II lesson
  useEffect(() => {
    if (!cfg.sweepThreshold || isPaused) return;
    const timer = window.setInterval(() => {
      setSweepPhase((prev) => (prev + 0.055) % (Math.PI * 2));
    }, 65);
    return () => window.clearInterval(timer);
  }, [cfg.sweepThreshold, isPaused]);

  // Effective threshold for dual-errors mode
  const activeCutoff = useMemo(() => {
    if (cfg.sweepThreshold) {
      // Smooth oscillation between c = 0.25 (low beta, high alpha) and c = 2.85 (low alpha, high beta)
      return 1.55 + Math.sin(sweepPhase) * 1.25;
    }
    return customCutoff;
  }, [cfg.sweepThreshold, sweepPhase, customCutoff]);

  // Domain & bin computation for each visualization mode
  const vizData = useMemo(() => {
    // 1. NOISE HISTOGRAM
    if (cfg.mode === 'noise-histogram') {
      const totalSamples = cfg.n ?? 240;
      const visibleCount = Math.max(18, Math.round(totalSamples * streamProgress));
      const rng = createRng(1007 + simSeed);
      const samples: number[] = [];
      for (let i = 0; i < visibleCount; i++) {
        samples.push(sampleNormal(rng, noiseDrift, 1));
      }
      const xMin = -3.8;
      const xMax = 4.4;
      const bins = buildEmpiricalBins(samples, xMin, xMax, 34);
      const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
      const zStat = mean * Math.sqrt(samples.length);
      const pVal = 1 - normalCdf(zStat);
      const zCrit = zCritical(0.05);
      const reject = zStat > zCrit;
      const maxY = Math.max(0.48, ...bins.map((b) => b.density)) * 1.12;
      return {
        kind: 'noise-histogram' as const,
        xMin,
        xMax,
        maxY,
        bins,
        visibleCount,
        mean,
        zStat,
        pVal,
        zCrit,
        reject,
      };
    }

    // 2. STANDARDIZE BARS (Raw X-bar vs Standardized T)
    if (cfg.mode === 'standardize-bars') {
      const mu0 = cfg.mu0 ?? 50;
      const sigma = cfg.sigma ?? 12;
      const se = sigma / Math.sqrt(sampleN);
      const isStd = Boolean(cfg.showStandardized);
      const xMin = isStd ? -4 : mu0 - 12;
      const xMax = isStd ? 4 : mu0 + 12;
      const mean = isStd ? 0 : mu0;
      const sd = isStd ? 1 : se;
      const bins = buildNormalBins(xMin, xMax, 38, mean, sd);
      const maxY = Math.max(normalPdf(mean, mean, sd) * 1.16, 0.45);
      const zCrit = zCritical(0.05);
      const critX = isStd ? zCrit : mu0 + zCrit * se;
      const obsT = observedT ?? 1.9;
      const obsX = isStd ? obsT : mu0 + obsT * se;
      const reject = obsT > zCrit;
      return {
        kind: 'standardize-bars' as const,
        xMin,
        xMax,
        maxY,
        bins,
        se,
        mu0,
        sigma,
        isStd,
        critX,
        obsT,
        obsX,
        zCrit,
        reject,
      };
    }

    // 3. DUAL ERRORS (H0 vs Ha animated bar histograms)
    if (cfg.mode === 'dual-errors') {
      const xMin = -3.5;
      const xMax = Math.max(5.8, haShiftT + 3.4);
      const binCount = 42;
      const h0Bins = buildNormalBins(xMin, xMax, binCount, 0, 1);
      const haBins = buildNormalBins(xMin, xMax, binCount, haShiftT, 1);
      const evalRes = evaluateHypothesisTest({
        testCase: 'case1',
        alpha: 0.05,
        observedT: activeCutoff,
        haShiftT,
        customCutoff: activeCutoff,
      });
      const maxY = 0.46;
      return { kind: 'dual-errors' as const, xMin, xMax, maxY, h0Bins, haBins, evalRes };
    }

    // 4. Z-TEST BARS (Significance level, Case I, II, III)
    if (cfg.mode === 'z-test-bars') {
      const xMin = -4.2;
      const xMax = 4.2;
      const bins = buildNormalBins(xMin, xMax, 44, 0, 1);
      const evalRes = evaluateHypothesisTest({
        testCase,
        alpha,
        observedT: observedT ?? 0,
      });
      return { kind: 'z-test-bars' as const, xMin, xMax, maxY: 0.46, bins, evalRes };
    }

    // 5. CLT SAMPLING BARS
    if (cfg.mode === 'clt-sampling') {
      const trials = 650;
      const stats = simulateSampleMeanStats(popShape, sampleN, trials, 314 + simSeed, 0);
      const xMin = -4.2;
      const xMax = 4.5;
      const bins = buildEmpiricalBins(stats, xMin, xMax, 38);
      const evalRes = evaluateHypothesisTest({
        testCase,
        alpha,
        observedT: 0,
      });
      // Empirical Type-I rejection rate from simulated trials
      let empiricalRej = 0;
      for (const s of stats) {
        if (testCase === 'case1' && evalRes.upperCrit !== null && s > evalRes.upperCrit) {
          empiricalRej++;
        } else if (testCase === 'case2' && evalRes.lowerCrit !== null && s < evalRes.lowerCrit) {
          empiricalRej++;
        } else if (
          testCase === 'case3' &&
          evalRes.lowerCrit !== null &&
          evalRes.upperCrit !== null &&
          (s < evalRes.lowerCrit || s > evalRes.upperCrit)
        ) {
          empiricalRej++;
        }
      }
      const empAlpha = empiricalRej / trials;
      const maxY = Math.max(0.48, ...bins.map((b) => b.density)) * 1.12;
      // Source population preview bins
      const srcBins: BarBin[] = [];
      const srcCount = 24;
      const sMin = -3;
      const sMax = 3.6;
      const sw = (sMax - sMin) / srcCount;
      for (let i = 0; i < srcCount; i++) {
        const x0 = sMin + i * sw;
        const x1 = x0 + sw;
        const mid = (x0 + x1) / 2;
        const d = populationPdf(mid, popShape);
        srcBins.push({ index: i, x0, x1, mid, density: d, prob: d * sw });
      }
      return { kind: 'clt-sampling' as const, xMin, xMax, maxY, bins, evalRes, empAlpha, trials, srcBins };
    }

    // 6. T vs Z BARS (Unknown variance)
    const df = Math.max(2, sampleN - 1);
    const xMin = -4.6;
    const xMax = 4.6;
    const tBins = buildStudentTBins(xMin, xMax, 44, df);
    const zBins = buildNormalBins(xMin, xMax, 44, 0, 1);
    const tailAlpha = testCase === 'case3' ? alpha / 2 : alpha;
    const zCritVal = zCritical(tailAlpha);
    const tCritVal = tCritical(tailAlpha, df);
    // True Type-I error if someone mistakenly uses Z-cutoff on a Student-t distribution
    const naiveType1 =
      testCase === 'case3'
        ? 2 * (1 - studentTCdf(zCritVal, df))
        : 1 - studentTCdf(zCritVal, df);
    return { kind: 't-vs-z-bars' as const, xMin, xMax, maxY: 0.46, tBins, zBins, df, zCritVal, tCritVal, naiveType1 };
  }, [
    cfg.mode,
    cfg.n,
    cfg.mu0,
    cfg.sigma,
    cfg.showStandardized,
    streamProgress,
    simSeed,
    noiseDrift,
    sampleN,
    observedT,
    haShiftT,
    activeCutoff,
    testCase,
    alpha,
    popShape,
  ]);

  const xScale = useMemo(
    () => scaleLinear().domain([vizData.xMin, vizData.xMax]).range([0, PLOT_W]),
    [vizData.xMin, vizData.xMax]
  );

  const yScale = useMemo(
    () => scaleLinear().domain([0, vizData.maxY]).range([PLOT_H, 0]),
    [vizData.maxY]
  );

  const xTicks = useMemo(() => xScale.ticks(8), [xScale]);

  // Smooth SVG density curve path helper
  const normalCurvePath = useMemo(() => {
    const pts: string[] = [];
    const steps = 120;
    const mean =
      cfg.mode === 'standardize-bars' && !cfg.showStandardized ? (cfg.mu0 ?? 50) : 0;
    const sd =
      cfg.mode === 'standardize-bars' && !cfg.showStandardized
        ? (cfg.sigma ?? 12) / Math.sqrt(sampleN)
        : 1;
    for (let i = 0; i <= steps; i++) {
      const x = vizData.xMin + ((vizData.xMax - vizData.xMin) * i) / steps;
      const y = normalPdf(x, mean, sd);
      pts.push(`${i === 0 ? 'M' : 'L'} ${xScale(x).toFixed(1)} ${yScale(y).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [cfg.mode, cfg.showStandardized, cfg.mu0, cfg.sigma, sampleN, vizData.xMin, vizData.xMax, xScale, yScale]);

  // Handle pointer drag directly on the threshold line in dual-errors mode
  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingCutoff || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * SVG_W - PAD.left;
    const val = xScale.invert(Math.max(0, Math.min(PLOT_W, relX)));
    setCustomCutoff(Math.max(-0.5, Math.min(4.0, Number(val.toFixed(2)))));
  };

  // Dynamic KPI Chips per mode (matches designed-to-scale top HUD!)
  const kpis: KpiChip[] = useMemo(() => {
    if (vizData.kind === 'noise-histogram') {
      return [
        { label: 'Samples drawn', value: `${vizData.visibleCount}`, icon: 'chart', tone: 'neutral' },
        { label: 'Sample mean X̄', value: `${vizData.mean >= 0 ? '+' : ''}${fmtNum(vizData.mean, 2)}σ`, icon: 'activity', tone: Math.abs(vizData.mean) > 0.25 ? 'rust' : 'green' },
        { label: 'Test stat T', value: `${vizData.zStat >= 0 ? '+' : ''}${fmtNum(vizData.zStat, 2)}`, icon: 'target', tone: vizData.reject ? 'rust' : 'neutral' },
        {
          label: 'Verdict (α = 0.05)',
          value: cfg.showRejection ? (vizData.reject ? 'Reject H₀' : 'Fail to reject') : 'Observing…',
          icon: vizData.reject ? 'alert' : 'check',
          tone: !cfg.showRejection ? 'neutral' : vizData.reject ? 'rust' : 'green',
        },
      ];
    }
    if (vizData.kind === 'standardize-bars') {
      return [
        { label: 'Sample size n', value: `n = ${sampleN}`, icon: 'chart', tone: 'neutral' },
        { label: 'Std error σ/√n', value: fmtNum(vizData.se, 2), icon: 'trend', tone: 'violet' },
        {
          label: vizData.isStd ? 'Standardized T' : 'Raw sample X̄',
          value: vizData.isStd
            ? `T = ${vizData.obsT >= 0 ? '+' : ''}${fmtNum(vizData.obsT, 2)}`
            : `X̄ = ${fmtNum(vizData.obsX, 2)}`,
          icon: 'target',
          tone: 'neutral',
        },
        {
          label: cfg.showRejection ? 'Decision' : 'Null dist.',
          value: cfg.showRejection
            ? vizData.reject
              ? 'Reject H₀'
              : 'Accept H₀'
            : vizData.isStd
              ? 'N(0, 1)'
              : `N(${vizData.mu0}, ${fmtNum(vizData.se * vizData.se, 1)})`,
          icon: cfg.showRejection ? (vizData.reject ? 'alert' : 'check') : 'activity',
          tone: !cfg.showRejection ? 'green' : vizData.reject ? 'rust' : 'green',
        },
      ];
    }
    if (vizData.kind === 'dual-errors') {
      return [
        { label: 'Threshold c', value: fmtNum(activeCutoff, 2), icon: 'target', tone: 'neutral' },
        { label: 'Type-I Error (α)', value: fmtPct(vizData.evalRes.alpha, 1), icon: 'alert', tone: 'rust' },
        { label: 'Type-II Error (β)', value: cfg.showBeta || cfg.showHa ? fmtPct(vizData.evalRes.beta, 1) : '—', icon: 'activity', tone: 'amber' },
        { label: 'Power (1 − β)', value: cfg.showPower || cfg.showHa ? fmtPct(vizData.evalRes.power, 1) : '—', icon: 'trend', tone: 'violet' },
      ];
    }
    if (vizData.kind === 'z-test-bars') {
      const critLabel =
        testCase === 'case1'
          ? `+${fmtNum(vizData.evalRes.upperCrit ?? 0, 3)}`
          : testCase === 'case2'
            ? `${fmtNum(vizData.evalRes.lowerCrit ?? 0, 3)}`
            : `±${fmtNum(vizData.evalRes.upperCrit ?? 0, 3)}`;
      return [
        { label: 'Significance α₀', value: `${(alpha * 100).toFixed(alpha < 0.01 ? 1 : 0)}% (${alpha})`, icon: 'activity', tone: 'neutral' },
        { label: 'Critical cutoff', value: critLabel, icon: 'target', tone: 'rust' },
        {
          label: 'Observed T',
          value: observedT !== null ? `${observedT >= 0 ? '+' : ''}${fmtNum(observedT, 2)}` : 'Set below',
          icon: 'chart',
          tone: 'violet',
        },
        {
          label: observedT !== null ? `p = ${fmtPct(vizData.evalRes.pValue, 2)}` : 'Hypothesis',
          value:
            observedT !== null
              ? vizData.evalRes.reject
                ? 'Reject H₀'
                : 'Fail to reject'
              : CASE_LABELS[testCase].formula,
          icon: observedT !== null ? (vizData.evalRes.reject ? 'alert' : 'check') : 'check',
          tone: observedT === null ? 'green' : vizData.evalRes.reject ? 'rust' : 'green',
        },
      ];
    }
    if (vizData.kind === 'clt-sampling') {
      return [
        { label: 'Source shape', value: popShape.charAt(0).toUpperCase() + popShape.slice(1), icon: 'chart', tone: 'neutral' },
        { label: 'Sample size n', value: `n = ${sampleN}`, icon: 'activity', tone: sampleN >= 30 ? 'green' : 'amber' },
        { label: 'Target α₀', value: fmtPct(alpha, 1), icon: 'target', tone: 'neutral' },
        {
          label: 'Empirical tail rate',
          value: fmtPct(vizData.empAlpha, 1),
          icon: Math.abs(vizData.empAlpha - alpha) < 0.015 ? 'check' : 'alert',
          tone: Math.abs(vizData.empAlpha - alpha) < 0.015 ? 'green' : 'rust',
        },
      ];
    }
    if (vizData.kind === 't-vs-z-bars') {
      const sym = testCase === 'case3' ? '±' : testCase === 'case2' ? '−' : '+';
      return [
        { label: 'Degrees of freedom', value: `df = ${vizData.df}`, icon: 'chart', tone: 'neutral' },
        { label: 'Z cutoff (known σ)', value: `${sym}${fmtNum(vizData.zCritVal, 2)}`, icon: 'target', tone: 'neutral' },
        { label: 't cutoff (est. σ̂)', value: `${sym}${fmtNum(vizData.tCritVal, 2)}`, icon: 'trend', tone: 'violet' },
        {
          label: 'If Z used naively',
          value: `α = ${fmtPct(vizData.naiveType1, 1)}`,
          icon: vizData.naiveType1 > alpha * 1.25 ? 'alert' : 'check',
          tone: vizData.naiveType1 > alpha * 1.25 ? 'rust' : 'green',
        },
      ];
    }
    return [];
  }, [cfg, vizData, sampleN, activeCutoff, testCase, alpha, observedT, popShape]);

  const renderIcon = (name: KpiChip['icon']) => {
    const cls = 'w-3.5 h-3.5 shrink-0';
    switch (name) {
      case 'activity':
        return <Activity className={cls} />;
      case 'target':
        return <Target className={cls} />;
      case 'chart':
        return <BarChart3 className={cls} />;
      case 'check':
        return <CheckCircle2 className={cls} />;
      case 'alert':
        return <AlertTriangle className={cls} />;
      case 'trend':
        return <TrendingUp className={cls} />;
    }
  };

  const toneChipStyle = (tone: KpiChip['tone']) => {
    switch (tone) {
      case 'green':
        return 'bg-[var(--green-tile)] border-[var(--green-tile-line)] text-[var(--green-deep)]';
      case 'rust':
        return 'bg-[var(--rust-soft)] border-[var(--rust)] text-[var(--rust-deep)]';
      case 'violet':
        return 'bg-[var(--violet)] border-[var(--violet-2)] text-[var(--violet-deep)]';
      case 'amber':
        return 'bg-[var(--orange)] border-[var(--orange-2)] text-[var(--orange-deep)]';
      default:
        return 'bg-[var(--sheet)] border-[var(--line-strong)] text-[var(--ink)]';
    }
  };

  const hasControls = Boolean(
    cfg.allowCaseSwitch ||
      cfg.allowAlphaControls ||
      cfg.allowObservedSlider ||
      cfg.allowThresholdSlider ||
      cfg.allowSampleSizeSlider ||
      cfg.allowShiftSlider ||
      cfg.allowPopulationSwitch ||
      cfg.allowNoiseDriftSlider ||
      cfg.mode === 'clt-sampling'
  );

  // Legend entries tailored to the active bar-graph mode
  const legendItems = useMemo(() => {
    if (cfg.mode === 'dual-errors') {
      return [
        { color: 'var(--green)', border: 'var(--ink)', label: 'H₀ accept (1 − α)' },
        { color: 'var(--rust)', border: 'var(--ink)', label: 'Type-I α (false alarm)' },
        ...(cfg.showHa
          ? [
              { color: 'var(--orange)', border: 'var(--ink)', label: 'Type-II β (missed)' },
              { color: 'var(--violet-3)', border: 'var(--ink)', label: 'Power (1 − β)' },
            ]
          : []),
      ];
    }
    if (cfg.mode === 't-vs-z-bars') {
      return [
        { color: 'var(--green)', border: 'var(--ink)', label: 'Student-t accept' },
        { color: 'var(--violet-3)', border: 'var(--ink)', label: 'Student-t rejection tail' },
        { color: 'var(--rust-soft)', border: 'var(--rust)', label: 'Extra tail risk if Z used' },
        { color: 'transparent', border: 'var(--muted)', dashed: true, label: 'N(0, 1) outline' },
      ];
    }
    if (cfg.mode === 'clt-sampling') {
      return [
        { color: 'var(--green)', border: 'var(--ink)', label: 'Empirical X̄ bars (accept)' },
        ...(cfg.showRejection ? [{ color: 'var(--rust)', border: 'var(--ink)', label: 'Rejection tail bars' }] : []),
        { color: 'transparent', border: 'var(--ink)', dashed: true, label: 'Theoretical N(0, 1)' },
      ];
    }
    if (cfg.mode === 'noise-histogram') {
      return [
        { color: 'var(--green)', border: 'var(--ink)', label: 'Observed noise bars' },
        ...(cfg.showRejection ? [{ color: 'var(--rust)', border: 'var(--ink)', label: 'Extreme tail (> 1.645σ)' }] : []),
        ...(cfg.showNormalOverlay ? [{ color: 'transparent', border: 'var(--ink)', dashed: true, label: 'H₀: N(0, 1) curve' }] : []),
      ];
    }
    return [
      { color: 'var(--green)', border: 'var(--ink)', label: 'Acceptance region' },
      ...(cfg.showRejection ? [{ color: 'var(--rust)', border: 'var(--ink)', label: 'Rejection region (α₀)' }] : []),
      ...(cfg.showPValue ? [{ color: 'var(--violet-3)', border: 'var(--ink)', label: 'p-value tail' }] : []),
    ];
  }, [cfg]);

  const stageContent = (
    <div
      className={`relative flex flex-col rounded-[14px] border-[1.5px] border-[var(--line-strong)] graph-paper-bg overflow-hidden ${
        isFullscreen ? 'w-full h-full max-w-[1200px] max-h-[88vh] shadow-2xl' : 'flex-1 min-h-[380px]'
      }`}
    >
      {/* Top HUD Bar: KPI Chips + Stage Controls */}
      <div className="flex flex-wrap items-start justify-between gap-2 px-3.5 pt-3 pb-1.5 z-10">
        <div className="flex flex-wrap items-center gap-2">
          {kpis.map((kpi, idx) => (
            <div
              key={`${kpi.label}-${idx}`}
              className={`rounded-[10px] border px-2.5 py-1.5 shadow-[0_1px_0_rgba(29,27,24,0.08)] transition-colors ${toneChipStyle(
                kpi.tone
              )}`}
            >
              <div className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.06em] opacity-80">
                {renderIcon(kpi.icon)}
                <span>{kpi.label}</span>
              </div>
              <div className="mt-0.5 text-[14px] font-extrabold tabular-nums leading-tight">
                {kpi.value}
              </div>
            </div>
          ))}
        </div>

        {/* Stage Tool Buttons (Replay, Pause, Fullscreen) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {(cfg.mode === 'clt-sampling' || cfg.mode === 'noise-histogram') && (
            <button
              type="button"
              onClick={() => setSimSeed((s) => s + 1)}
              title="Draw fresh random samples"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[9px] border border-[var(--line-strong)] bg-[var(--sheet)] text-[11px] font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Resample</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReplay}
            title="Replay this step (R)"
            className="inline-flex items-center justify-center w-8 h-8 rounded-[9px] border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {(cfg.animateStream || cfg.sweepThreshold) && (
            <button
              type="button"
              onClick={onTogglePause}
              title={isPaused ? 'Resume animation (Space)' : 'Pause animation (Space)'}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-[9px] border cursor-pointer transition-colors ${
                isPaused
                  ? 'border-[var(--ink)] bg-[var(--orange)] text-[var(--orange-deep)]'
                  : 'border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            title={isFullscreen ? 'Exit fullscreen' : 'Expand graph fullscreen'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-[9px] border border-[var(--line-strong)] bg-[var(--sheet)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main SVG Interactive Animated Bar Graph */}
      <div className="relative flex-1 flex items-center justify-center px-2 py-1 min-h-[250px]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-full max-h-[410px] select-none overflow-visible"
          onPointerMove={handleSvgPointerMove}
          onPointerUp={() => setDraggingCutoff(false)}
          onPointerLeave={() => {
            setDraggingCutoff(false);
            setHovered(null);
          }}
        >
          <defs>
            <pattern id="hatch-rust" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--rust-deep)" strokeWidth="1.5" strokeOpacity="0.35" />
            </pattern>
            <pattern id="hatch-violet" width="6" height="6" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--violet-deep)" strokeWidth="1.5" strokeOpacity="0.4" />
            </pattern>
          </defs>

          <g transform={`translate(${PAD.left}, ${PAD.top})`}>
            {/* Subtle horizontal reference lines */}
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const y = PLOT_H * (1 - frac);
              return (
                <line
                  key={frac}
                  x1={0}
                  x2={PLOT_W}
                  y1={y}
                  y2={y}
                  stroke="var(--line)"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                />
              );
            })}

            {/* Zero / Null reference center vertical line */}
            {vizData.xMin < 0 && vizData.xMax > 0 && (
              <line
                x1={xScale(0)}
                x2={xScale(0)}
                y1={0}
                y2={PLOT_H}
                stroke="var(--line-strong)"
                strokeWidth={1.2}
                strokeDasharray="4 4"
              />
            )}

            {/* === MODE 1: NOISE HISTOGRAM === */}
            {vizData.kind === 'noise-histogram' && (
              <>
                {vizData.bins.map((b) => {
                  const bx = xScale(b.x0) + 1;
                  const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                  const bh = Math.max(0, PLOT_H - yScale(b.density));
                  const isTail = Boolean(cfg.showRejection && b.mid > 1.645);
                  return (
                    <motion.rect
                      key={`noise-${b.index}`}
                      x={bx}
                      width={bw}
                      rx={3}
                      initial={{ y: PLOT_H, height: 0 }}
                      animate={{ y: PLOT_H - bh, height: bh }}
                      transition={{ type: 'spring', stiffness: 210, damping: 22, delay: b.index * 0.008 }}
                      fill={isTail ? 'var(--rust)' : 'var(--green)'}
                      stroke="var(--ink)"
                      strokeWidth={1.15}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onMouseEnter={() =>
                        setHovered({
                          x: bx + bw / 2,
                          y: PLOT_H - bh,
                          title: `Noise bin [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`,
                          range: `${b.count ?? 0} readings`,
                          metric: `${fmtPct(b.prob, 1)} of samples`,
                          region: isTail ? 'Upper tail (> 1.645σ)' : 'Core residual mass',
                          accent: isTail ? 'var(--rust)' : 'var(--green-3)',
                        })
                      }
                    />
                  );
                })}

                {cfg.showNormalOverlay && (
                  <motion.path
                    d={normalCurvePath}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth={2.2}
                    strokeDasharray="6 4"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.9 }}
                    transition={{ duration: 0.7 }}
                  />
                )}

                {/* Observed sample mean marker */}
                <motion.g
                  animate={{ x: xScale(vizData.mean) }}
                  transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                >
                  <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--violet-3)" strokeWidth={2.2} />
                  <rect
                    x={-48}
                    y={-22}
                    width={96}
                    height={20}
                    rx={6}
                    fill="var(--violet)"
                    stroke="var(--ink)"
                    strokeWidth={1.3}
                  />
                  <text
                    x={0}
                    y={-8}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={700}
                    fill="var(--violet-deep)"
                  >
                    X̄ = {vizData.mean >= 0 ? '+' : ''}
                    {fmtNum(vizData.mean, 2)}σ
                  </text>
                </motion.g>
              </>
            )}

            {/* === MODE 2: STANDARDIZE BARS === */}
            {vizData.kind === 'standardize-bars' && (
              <>
                {vizData.bins.map((b) => {
                  const bx = xScale(b.x0) + 1;
                  const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                  const bh = Math.max(0, PLOT_H - yScale(b.density));
                  const isRej = Boolean(cfg.showRejection && b.mid > vizData.critX);
                  return (
                    <motion.rect
                      key={`std-${b.index}`}
                      x={bx}
                      width={bw}
                      rx={3}
                      animate={{ y: PLOT_H - bh, height: bh }}
                      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                      fill={isRej ? 'var(--rust)' : 'var(--green)'}
                      stroke="var(--ink)"
                      strokeWidth={1.1}
                      className="cursor-pointer hover:opacity-85"
                      onMouseEnter={() =>
                        setHovered({
                          x: bx + bw / 2,
                          y: PLOT_H - bh,
                          title: vizData.isStd
                            ? `Z bin [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`
                            : `X̄ bin [${fmtNum(b.x0, 1)}, ${fmtNum(b.x1, 1)}]`,
                          range: `Density: ${fmtNum(b.density, 3)}`,
                          metric: `Bin prob: ${fmtPct(b.prob, 2)}`,
                          region: isRej ? 'Rejection Region' : 'Acceptance Region',
                          accent: isRej ? 'var(--rust)' : 'var(--green-3)',
                        })
                      }
                    />
                  );
                })}

                {cfg.showRejection && (
                  <g transform={`translate(${xScale(vizData.critX)}, 0)`}>
                    <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--rust-deep)" strokeWidth={2.2} strokeDasharray="5 3" />
                    <rect x={-36} y={-22} width={72} height={20} rx={6} fill="var(--rust-soft)" stroke="var(--ink)" strokeWidth={1.3} />
                    <text x={0} y={-8} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--rust-deep)">
                      z₀.₀₅ = 1.65
                    </text>
                  </g>
                )}

                {/* Observed sample marker */}
                <motion.g
                  animate={{ x: xScale(vizData.obsX) }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                >
                  <line x1={0} x2={0} y1={18} y2={PLOT_H} stroke="var(--violet-3)" strokeWidth={2.4} />
                  <circle cx={0} cy={18} r={5.5} fill="var(--violet-3)" stroke="var(--ink)" strokeWidth={1.5} />
                  <rect x={-44} y={28} width={88} height={20} rx={6} fill="var(--violet)" stroke="var(--ink)" strokeWidth={1.3} />
                  <text x={0} y={41.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--violet-deep)">
                    {vizData.isStd ? `T = ${fmtNum(vizData.obsT, 2)}` : `X̄ = ${fmtNum(vizData.obsX, 1)}`}
                  </text>
                </motion.g>
              </>
            )}

            {/* === MODE 3: DUAL ERRORS (Type-I α vs Type-II β vs Power 1-β) === */}
            {vizData.kind === 'dual-errors' && (
              <>
                {/* Ha distribution bars (background/offset) */}
                {cfg.showHa &&
                  vizData.haBins.map((b) => {
                    const bx = xScale(b.x0) + 1.5;
                    const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                    const bh = Math.max(0, PLOT_H - yScale(b.density));
                    const isLeftOfCut = b.mid < activeCutoff;
                    const fill = isLeftOfCut
                      ? cfg.showBeta
                        ? 'var(--orange)'
                        : 'var(--violet)'
                      : cfg.showPower
                        ? 'var(--violet-3)'
                        : 'var(--violet)';
                    const opacity = isLeftOfCut
                      ? cfg.showBeta
                        ? 0.88
                        : 0.45
                      : cfg.showPower
                        ? 0.86
                        : 0.45;
                    return (
                      <motion.rect
                        key={`ha-${b.index}`}
                        x={bx}
                        width={bw}
                        rx={3}
                        animate={{ y: PLOT_H - bh, height: bh, fill, opacity }}
                        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                        stroke="var(--ink)"
                        strokeWidth={1}
                        className="cursor-pointer"
                        onMouseEnter={() =>
                          setHovered({
                            x: bx + bw / 2,
                            y: PLOT_H - bh,
                            title: `Hₐ bin [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`,
                            range: `Bin prob under Hₐ: ${fmtPct(b.prob, 2)}`,
                            metric: isLeftOfCut ? `Total β = ${fmtPct(vizData.evalRes.beta, 1)}` : `Total Power = ${fmtPct(vizData.evalRes.power, 1)}`,
                            region: isLeftOfCut ? 'Type-II Error (β · Missed)' : 'Power (1 − β · Caught)',
                            accent: isLeftOfCut ? 'var(--orange-deep)' : 'var(--violet-3)',
                          })
                        }
                      />
                    );
                  })}

                {/* H0 distribution bars */}
                {vizData.h0Bins.map((b) => {
                  const bx = xScale(b.x0) + 0.5;
                  const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2.5);
                  const bh = Math.max(0, PLOT_H - yScale(b.density));
                  const isRightOfCut = b.mid >= activeCutoff;
                  const fill = isRightOfCut && cfg.showAlpha ? 'var(--rust)' : 'var(--green)';
                  return (
                    <motion.rect
                      key={`h0-${b.index}`}
                      x={bx}
                      width={bw}
                      rx={3}
                      animate={{
                        y: PLOT_H - bh,
                        height: bh,
                        fill,
                        opacity: isRightOfCut && cfg.showAlpha ? 0.94 : 0.72,
                      }}
                      transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                      stroke="var(--ink)"
                      strokeWidth={1.1}
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        setHovered({
                          x: bx + bw / 2,
                          y: PLOT_H - bh,
                          title: `H₀ bin [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`,
                          range: `Bin prob under H₀: ${fmtPct(b.prob, 2)}`,
                          metric: isRightOfCut ? `Total α = ${fmtPct(vizData.evalRes.alpha, 1)}` : `Accept H₀ = ${fmtPct(1 - vizData.evalRes.alpha, 1)}`,
                          region: isRightOfCut ? 'Type-I Error (α · False Alarm)' : 'Correct Acceptance (1 − α)',
                          accent: isRightOfCut ? 'var(--rust)' : 'var(--green-3)',
                        })
                      }
                    />
                  );
                })}

                {/* Distribution Peak Labels */}
                <text x={xScale(0)} y={12} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--green-deep)">
                  H₀ (Null)
                </text>
                {cfg.showHa && (
                  <text
                    x={xScale(haShiftT)}
                    y={12}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={800}
                    fill="var(--violet-deep)"
                  >
                    Hₐ (Shift Δ = {fmtNum(haShiftT, 1)})
                  </text>
                )}

                {/* Interactive Draggable Threshold Bar */}
                {cfg.showThreshold && (
                  <g
                    transform={`translate(${xScale(activeCutoff)}, 0)`}
                    className={cfg.allowThresholdSlider ? 'cursor-ew-resize' : ''}
                    onPointerDown={() => {
                      if (cfg.allowThresholdSlider) setDraggingCutoff(true);
                    }}
                  >
                    <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--ink)" strokeWidth={2.6} />
                    <rect
                      x={-40}
                      y={-22}
                      width={80}
                      height={21}
                      rx={7}
                      fill="var(--ink)"
                      stroke="var(--ink)"
                      strokeWidth={1}
                    />
                    <text x={0} y={-8} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--sheet)">
                      c = {fmtNum(activeCutoff, 2)}
                    </text>
                    {cfg.allowThresholdSlider && (
                      <circle cx={0} cy={PLOT_H * 0.5} r={7} fill="var(--sheet)" stroke="var(--ink)" strokeWidth={2} />
                    )}
                  </g>
                )}
              </>
            )}

            {/* === MODE 4: Z-TEST BARS (Significance Level, Cases I, II, III) === */}
            {vizData.kind === 'z-test-bars' && (
              <>
                {vizData.bins.map((b) => {
                  const bx = xScale(b.x0) + 1;
                  const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                  const bh = Math.max(0, PLOT_H - yScale(b.density));
                  const { lowerCrit, upperCrit } = vizData.evalRes;
                  const inReject =
                    Boolean(cfg.showRejection) &&
                    ((upperCrit !== null && b.mid >= upperCrit) ||
                      (lowerCrit !== null && b.mid <= lowerCrit));

                  const inPVal =
                    Boolean(cfg.showPValue && observedT !== null) &&
                    ((testCase === 'case1' && b.mid >= (observedT ?? 99)) ||
                      (testCase === 'case2' && b.mid <= (observedT ?? -99)) ||
                      (testCase === 'case3' && Math.abs(b.mid) >= Math.abs(observedT ?? 99)));

                  let fill = 'var(--green)';
                  if (inReject) fill = 'var(--rust)';
                  if (inPVal && !inReject) fill = 'var(--violet-2)';
                  if (inPVal && inReject) fill = 'var(--violet-3)';

                  return (
                    <g key={`z-${b.index}`}>
                      <motion.rect
                        x={bx}
                        width={bw}
                        rx={3}
                        animate={{ y: PLOT_H - bh, height: bh, fill }}
                        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                        stroke="var(--ink)"
                        strokeWidth={1.1}
                        className="cursor-pointer hover:opacity-85"
                        onMouseEnter={() =>
                          setHovered({
                            x: bx + bw / 2,
                            y: PLOT_H - bh,
                            title: `Z bin [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`,
                            range: `Bin prob: ${fmtPct(b.prob, 2)}`,
                            metric: `Density: ${fmtNum(b.density, 3)}`,
                            region: inPVal
                              ? inReject
                                ? 'p-value inside Rejection (α₀)'
                                : 'p-value tail (inside Accept)'
                              : inReject
                                ? 'Rejection Region'
                                : 'Acceptance Region',
                            accent: inPVal ? 'var(--violet-3)' : inReject ? 'var(--rust)' : 'var(--green-3)',
                          })
                        }
                      />
                      {inPVal && (
                        <motion.rect
                          x={bx}
                          width={bw}
                          rx={3}
                          animate={{ y: PLOT_H - bh, height: bh }}
                          fill="url(#hatch-violet)"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}

                {/* Upper & Lower Critical Lines */}
                {cfg.showThreshold && vizData.evalRes.upperCrit !== null && (
                  <motion.g
                    animate={{ x: xScale(vizData.evalRes.upperCrit) }}
                    transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                  >
                    <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--rust-deep)" strokeWidth={2.2} strokeDasharray="5 3" />
                    <rect x={-44} y={-22} width={88} height={20} rx={6} fill="var(--rust-soft)" stroke="var(--ink)" strokeWidth={1.3} />
                    <text x={0} y={-8} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--rust-deep)">
                      {testCase === 'case3' ? `+z = +${fmtNum(vizData.evalRes.upperCrit, 2)}` : `z = +${fmtNum(vizData.evalRes.upperCrit, 2)}`}
                    </text>
                  </motion.g>
                )}

                {cfg.showThreshold && vizData.evalRes.lowerCrit !== null && (
                  <motion.g
                    animate={{ x: xScale(vizData.evalRes.lowerCrit) }}
                    transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                  >
                    <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--rust-deep)" strokeWidth={2.2} strokeDasharray="5 3" />
                    <rect x={-44} y={-22} width={88} height={20} rx={6} fill="var(--rust-soft)" stroke="var(--ink)" strokeWidth={1.3} />
                    <text x={0} y={-8} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--rust-deep)">
                      −z = {fmtNum(vizData.evalRes.lowerCrit, 2)}
                    </text>
                  </motion.g>
                )}

                {/* Observed T Pin */}
                {observedT !== null && (
                  <motion.g
                    animate={{ x: xScale(Math.max(vizData.xMin + 0.15, Math.min(vizData.xMax - 0.15, observedT))) }}
                    transition={{ type: 'spring', stiffness: 240, damping: 22 }}
                  >
                    <line x1={0} x2={0} y1={24} y2={PLOT_H} stroke="var(--violet-3)" strokeWidth={2.6} />
                    <circle cx={0} cy={24} r={6} fill="var(--violet-3)" stroke="var(--ink)" strokeWidth={1.6} />
                    <rect
                      x={-54}
                      y={34}
                      width={108}
                      height={22}
                      rx={7}
                      fill={vizData.evalRes.reject ? 'var(--rust)' : 'var(--violet)'}
                      stroke="var(--ink)"
                      strokeWidth={1.4}
                    />
                    <text
                      x={0}
                      y={49}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={800}
                      fill={vizData.evalRes.reject ? '#fff' : 'var(--violet-deep)'}
                    >
                      T = {observedT >= 0 ? '+' : ''}
                      {fmtNum(observedT, 2)} · {vizData.evalRes.reject ? 'REJECT' : 'ACCEPT'}
                    </text>
                  </motion.g>
                )}
              </>
            )}

            {/* === MODE 5: CLT SAMPLING BARS === */}
            {vizData.kind === 'clt-sampling' && (
              <>
                {vizData.bins.map((b) => {
                  const bx = xScale(b.x0) + 1;
                  const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                  const bh = Math.max(0, PLOT_H - yScale(b.density));
                  const { lowerCrit, upperCrit } = vizData.evalRes;
                  const inRej =
                    Boolean(cfg.showRejection) &&
                    ((upperCrit !== null && b.mid >= upperCrit) ||
                      (lowerCrit !== null && b.mid <= lowerCrit));
                  return (
                    <motion.rect
                      key={`clt-${b.index}`}
                      x={bx}
                      width={bw}
                      rx={3}
                      animate={{ y: PLOT_H - bh, height: bh, fill: inRej ? 'var(--rust)' : 'var(--green)' }}
                      transition={{ type: 'spring', stiffness: 190, damping: 23 }}
                      stroke="var(--ink)"
                      strokeWidth={1.1}
                      className="cursor-pointer hover:opacity-85"
                      onMouseEnter={() =>
                        setHovered({
                          x: bx + bw / 2,
                          y: PLOT_H - bh,
                          title: `Sample-mean T ∈ [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`,
                          range: `${b.count ?? 0} / ${vizData.trials} simulated trials`,
                          metric: `Empirical share: ${fmtPct(b.prob, 1)}`,
                          region: inRej ? 'Rejection tail' : 'Acceptance zone',
                          accent: inRej ? 'var(--rust)' : 'var(--green-3)',
                        })
                      }
                    />
                  );
                })}

                {/* Theoretical N(0,1) bell overlay */}
                {cfg.showNormalOverlay && (
                  <path
                    d={normalCurvePath}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth={2.2}
                    strokeDasharray="6 4"
                    opacity={0.9}
                  />
                )}

                {/* Critical threshold markers when rejection shown */}
                {cfg.showRejection && vizData.evalRes.upperCrit !== null && (
                  <line
                    x1={xScale(vizData.evalRes.upperCrit)}
                    x2={xScale(vizData.evalRes.upperCrit)}
                    y1={0}
                    y2={PLOT_H}
                    stroke="var(--rust-deep)"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}
                {cfg.showRejection && vizData.evalRes.lowerCrit !== null && (
                  <line
                    x1={xScale(vizData.evalRes.lowerCrit)}
                    x2={xScale(vizData.evalRes.lowerCrit)}
                    y1={0}
                    y2={PLOT_H}
                    stroke="var(--rust-deep)"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}

                {/* Inset Mini Card: Source Population Shape (n = 1) */}
                <g transform="translate(8, 4)">
                  <rect
                    x={0}
                    y={0}
                    width={162}
                    height={76}
                    rx={9}
                    fill="var(--sheet)"
                    stroke="var(--ink)"
                    strokeWidth={1.3}
                    opacity={0.95}
                  />
                  <text x={10} y={16} fontSize={9} fontWeight={800} fill="var(--muted)">
                    SOURCE POP (n = 1)
                  </text>
                  <g transform="translate(10, 22)">
                    {vizData.srcBins.map((sb) => {
                      const w = 142 / vizData.srcBins.length;
                      const maxSrc = Math.max(0.8, ...vizData.srcBins.map((s) => s.density));
                      const h = (sb.density / maxSrc) * 44;
                      return (
                        <rect
                          key={sb.index}
                          x={sb.index * w}
                          y={44 - h}
                          width={Math.max(1.5, w - 1)}
                          height={h}
                          rx={1}
                          fill="var(--orange)"
                          stroke="var(--ink)"
                          strokeWidth={0.6}
                        />
                      );
                    })}
                  </g>
                </g>
              </>
            )}

            {/* === MODE 6: T vs Z BARS (Unknown Variance) === */}
            {vizData.kind === 't-vs-z-bars' && (
              <>
                {vizData.tBins.map((b, i) => {
                  const zb = vizData.zBins[i];
                  const bx = xScale(b.x0) + 1;
                  const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                  const bhT = Math.max(0, PLOT_H - yScale(b.density));
                  const bhZ = Math.max(0, PLOT_H - yScale(zb.density));
                  const absMid = Math.abs(b.mid);

                  const inTReject =
                    Boolean(cfg.showRejection) &&
                    ((testCase === 'case1' && b.mid >= vizData.tCritVal) ||
                      (testCase === 'case2' && b.mid <= -vizData.tCritVal) ||
                      (testCase === 'case3' && absMid >= vizData.tCritVal));

                  const inGapZone =
                    Boolean(cfg.showRejection) &&
                    !inTReject &&
                    ((testCase === 'case1' && b.mid >= vizData.zCritVal) ||
                      (testCase === 'case2' && b.mid <= -vizData.zCritVal) ||
                      (testCase === 'case3' && absMid >= vizData.zCritVal));

                  const fill = inTReject
                    ? 'var(--violet-3)'
                    : inGapZone
                      ? 'var(--rust-soft)'
                      : 'var(--green)';

                  return (
                    <g key={`tz-${b.index}`}>
                      {/* Student-t bar */}
                      <motion.rect
                        x={bx}
                        width={bw}
                        rx={3}
                        animate={{ y: PLOT_H - bhT, height: bhT, fill }}
                        transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                        stroke={inGapZone ? 'var(--rust)' : 'var(--ink)'}
                        strokeWidth={inGapZone ? 1.4 : 1.1}
                        className="cursor-pointer hover:opacity-85"
                        onMouseEnter={() =>
                          setHovered({
                            x: bx + bw / 2,
                            y: PLOT_H - bhT,
                            title: `Bin [${fmtNum(b.x0, 2)}, ${fmtNum(b.x1, 2)}]`,
                            range: `t(df=${vizData.df}): ${fmtPct(b.prob, 2)} vs Z: ${fmtPct(zb.prob, 2)}`,
                            metric: `Tail excess: ${b.prob >= zb.prob ? '+' : ''}${fmtPct(b.prob - zb.prob, 2)}`,
                            region: inTReject
                              ? 'Student-t Rejection Tail'
                              : inGapZone
                                ? 'Danger Gap (Z rejects, t accepts!)'
                                : 'Acceptance Region',
                            accent: inTReject ? 'var(--violet-3)' : inGapZone ? 'var(--rust)' : 'var(--green-3)',
                          })
                        }
                      />
                      {/* Ghost Z bar top cap for direct visual comparison */}
                      <line
                        x1={bx}
                        x2={bx + bw}
                        y1={PLOT_H - bhZ}
                        y2={PLOT_H - bhZ}
                        stroke="var(--muted)"
                        strokeWidth={1.6}
                        strokeDasharray="2 2"
                        pointerEvents="none"
                      />
                    </g>
                  );
                })}

                {/* Smooth dashed N(0,1) reference curve */}
                <path
                  d={normalCurvePath}
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth={1.8}
                  strokeDasharray="5 4"
                  pointerEvents="none"
                />

                {/* Compare Z vs t Cutoffs */}
                {cfg.showRejection && (
                  <>
                    {(testCase === 'case1' || testCase === 'case3') && (
                      <>
                        <line
                          x1={xScale(vizData.zCritVal)}
                          x2={xScale(vizData.zCritVal)}
                          y1={14}
                          y2={PLOT_H}
                          stroke="var(--rust)"
                          strokeWidth={1.8}
                          strokeDasharray="4 3"
                        />
                        <motion.g animate={{ x: xScale(vizData.tCritVal) }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}>
                          <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--violet-3)" strokeWidth={2.5} />
                          <rect x={-38} y={-22} width={76} height={20} rx={6} fill="var(--violet)" stroke="var(--ink)" strokeWidth={1.3} />
                          <text x={0} y={-8} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--violet-deep)">
                            t = +{fmtNum(vizData.tCritVal, 2)}
                          </text>
                        </motion.g>
                      </>
                    )}
                    {(testCase === 'case2' || testCase === 'case3') && (
                      <>
                        <line
                          x1={xScale(-vizData.zCritVal)}
                          x2={xScale(-vizData.zCritVal)}
                          y1={14}
                          y2={PLOT_H}
                          stroke="var(--rust)"
                          strokeWidth={1.8}
                          strokeDasharray="4 3"
                        />
                        <motion.g animate={{ x: xScale(-vizData.tCritVal) }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}>
                          <line x1={0} x2={0} y1={-4} y2={PLOT_H} stroke="var(--violet-3)" strokeWidth={2.5} />
                          <rect x={-38} y={-22} width={76} height={20} rx={6} fill="var(--violet)" stroke="var(--ink)" strokeWidth={1.3} />
                          <text x={0} y={-8} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--violet-deep)">
                            t = −{fmtNum(vizData.tCritVal, 2)}
                          </text>
                        </motion.g>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {/* Horizontal Baseline Axis + Ticks */}
            <line x1={0} x2={PLOT_W} y1={PLOT_H} y2={PLOT_H} stroke="var(--ink)" strokeWidth={1.8} />
            {xTicks.map((t) => (
              <g key={t} transform={`translate(${xScale(t)}, ${PLOT_H})`}>
                <line y1={0} y2={6} stroke="var(--ink)" strokeWidth={1.4} />
                <text y={21} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="var(--muted)">
                  {t}
                </text>
              </g>
            ))}

            {/* Axis caption */}
            <text
              x={PLOT_W / 2}
              y={PLOT_H + 38}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={700}
              fill="var(--muted)"
            >
              {cfg.mode === 'standardize-bars' && !cfg.showStandardized
                ? 'Sample Mean X̄ (raw units)'
                : cfg.mode === 'noise-histogram'
                  ? 'Residual Noise Value N(t) (in σ units)'
                  : 'Standardized Test Statistic T(X₁, …, Xₙ)'}
            </text>

            {/* Interactive SVG Hover Tooltip */}
            <AnimatePresence>
              {hovered && (
                <motion.g
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  pointerEvents="none"
                  transform={`translate(${Math.min(PLOT_W - 196, Math.max(6, hovered.x - 95))}, ${Math.max(
                    4,
                    hovered.y - 78
                  )})`}
                >
                  <rect
                    x={0}
                    y={0}
                    width={194}
                    height={68}
                    rx={9}
                    fill="var(--sheet)"
                    stroke="var(--ink)"
                    strokeWidth={1.5}
                  />
                  <rect x={0} y={0} width={6} height={68} rx={3} fill={hovered.accent} />
                  <text x={14} y={17} fontSize={10} fontWeight={800} fill="var(--ink)">
                    {hovered.title}
                  </text>
                  <text x={14} y={32} fontSize={9.5} fontWeight={600} fill="var(--ink-2)">
                    {hovered.range}
                  </text>
                  <text x={14} y={46} fontSize={9.5} fontWeight={600} fill="var(--muted)">
                    {hovered.metric}
                  </text>
                  <text x={14} y={60} fontSize={9} fontWeight={800} fill={hovered.accent}>
                    {hovered.region}
                  </text>
                </motion.g>
              )}
            </AnimatePresence>
          </g>
        </svg>
      </div>

      {/* Inline Interactive Controls Bar (only on interactive steps) */}
      {hasControls && (
        <div className="mx-3 mb-2 rounded-[11px] border border-[var(--line-strong)] bg-[var(--sheet)]/95 px-3.5 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Controls</span>
          </div>

          {cfg.allowCaseSwitch && (
            <div className="flex items-center gap-1">
              {(['case1', 'case2', 'case3'] as TestCase[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTestCase(c)}
                  className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold cursor-pointer transition-all ${
                    testCase === c
                      ? 'bg-[var(--green)] text-[var(--ink)] pop-chip'
                      : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)]'
                  }`}
                >
                  {CASE_LABELS[c].short} ({CASE_LABELS[c].formula})
                </button>
              ))}
            </div>
          )}

          {cfg.allowAlphaControls && (
            <div className="flex items-center gap-1">
              <span className="text-[10.5px] font-semibold text-[var(--muted)] mr-1">α₀:</span>
              {ALPHA_PRESETS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAlpha(a)}
                  className={`px-2 py-1 rounded-[7px] text-[11px] font-bold cursor-pointer transition-all ${
                    alpha === a
                      ? 'bg-[var(--rust-soft)] text-[var(--rust-deep)] pop-chip'
                      : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)]'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          )}

          {cfg.allowPopulationSwitch && (
            <div className="flex items-center gap-1 flex-wrap">
              {(['exponential', 'bimodal', 'uniform', 'gaussian'] as PopulationShape[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPopShape(p)}
                  className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold cursor-pointer transition-all ${
                    popShape === p
                      ? 'bg-[var(--orange)] text-[var(--orange-deep)] pop-chip'
                      : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)]'
                  }`}
                >
                  {POP_LABELS[p].split(' ')[0]}
                </button>
              ))}
            </div>
          )}

          {cfg.allowNoiseDriftSlider && (
            <label className="flex items-center gap-2.5 min-w-[200px] flex-1 max-w-[270px]">
              <span className="text-[11px] font-bold text-[var(--ink-2)] whitespace-nowrap">
                Noise Bias: {noiseDrift >= 0 ? '+' : ''}
                {fmtNum(noiseDrift, 2)}σ
              </span>
              <input
                type="range"
                min={-0.6}
                max={1.4}
                step={0.05}
                value={noiseDrift}
                onChange={(e) => setNoiseDrift(parseFloat(e.target.value))}
                className="paper-slider"
              />
            </label>
          )}

          {cfg.allowObservedSlider && (
            <label className="flex items-center gap-2.5 min-w-[210px] flex-1 max-w-[280px]">
              <span className="text-[11px] font-bold text-[var(--violet-deep)] whitespace-nowrap">
                Observed T: {(observedT ?? 0) >= 0 ? '+' : ''}
                {fmtNum(observedT ?? 0, 2)}
              </span>
              <input
                type="range"
                min={-3.5}
                max={3.5}
                step={0.05}
                value={observedT ?? 0}
                onChange={(e) => setObservedT(parseFloat(e.target.value))}
                className="paper-slider"
              />
            </label>
          )}

          {cfg.allowThresholdSlider && (
            <label className="flex items-center gap-2.5 min-w-[195px] flex-1 max-w-[250px]">
              <span className="text-[11px] font-bold text-[var(--ink)] whitespace-nowrap">
                Cutoff c: {fmtNum(customCutoff, 2)}
              </span>
              <input
                type="range"
                min={-0.2}
                max={3.4}
                step={0.05}
                value={customCutoff}
                onChange={(e) => setCustomCutoff(parseFloat(e.target.value))}
                className="paper-slider"
              />
            </label>
          )}

          {cfg.allowShiftSlider && (
            <label className="flex items-center gap-2.5 min-w-[205px] flex-1 max-w-[260px]">
              <span className="text-[11px] font-bold text-[var(--violet-deep)] whitespace-nowrap">
                Separation Δ: {fmtNum(haShiftT, 2)}
              </span>
              <input
                type="range"
                min={0.8}
                max={4.0}
                step={0.1}
                value={haShiftT}
                onChange={(e) => setHaShiftT(parseFloat(e.target.value))}
                className="paper-slider"
              />
            </label>
          )}

          {cfg.allowSampleSizeSlider && (
            <label className="flex items-center gap-2.5 min-w-[195px] flex-1 max-w-[260px]">
              <span className="text-[11px] font-bold text-[var(--ink)] whitespace-nowrap">
                Sample Size n: {sampleN}
              </span>
              <input
                type="range"
                min={cfg.mode === 't-vs-z-bars' ? 3 : cfg.mode === 'clt-sampling' ? 1 : 4}
                max={cfg.mode === 'clt-sampling' ? 60 : 100}
                step={1}
                value={sampleN}
                onChange={(e) => setSampleN(parseInt(e.target.value, 10))}
                className="paper-slider"
              />
            </label>
          )}
        </div>
      )}

      {/* Bottom Legend + Annotation Strip (matching designed-to-scale) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-t border-[var(--line)] bg-[var(--sheet)]/80 text-[11px]">
        <div className="flex flex-wrap items-center gap-3.5">
          {legendItems.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-2)]">
              <span
                className="inline-block w-3 h-3 rounded-[3px]"
                style={{
                  backgroundColor: item.color,
                  border: `1.5px ${item.dashed ? 'dashed' : 'solid'} ${item.border}`,
                }}
              />
              {item.label}
            </span>
          ))}
        </div>
        {cfg.annotation && (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--muted)]">
            <Sparkles className="w-3 h-3 text-[var(--rust)]" />
            {cfg.annotation}
          </span>
        )}
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 sm:p-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) setIsFullscreen(false);
        }}
      >
        {stageContent}
      </div>
    );
  }

  return stageContent;
}
