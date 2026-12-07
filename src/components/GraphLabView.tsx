import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { scaleLinear } from 'd3-scale';
import {
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from './icons';
import {
  type PopulationShape,
  type TestCase,
  buildEmpiricalBins,
  buildNormalBins,
  buildStudentTBins,
  evaluateHypothesisTest,
  fmtNum,
  fmtPct,
  simulateSampleMeanStats,
} from '../lib/stats';
import { MathFormula } from './MathFormula';

const W = 780;
const H = 300;
const P = { top: 26, right: 24, bottom: 40, left: 42 };
const PW = W - P.left - P.right;
const PH = H - P.top - P.bottom;

export function GraphLabView() {
  const [testCase, setTestCase] = useState<TestCase>('case1');
  const [alpha, setAlpha] = useState<number>(0.05);
  const [n, setN] = useState<number>(25);
  const [effectSigma, setEffectSigma] = useState<number>(0.5); // (mu1 - mu0) / sigma
  const [observedT, setObservedT] = useState<number>(1.85);
  const [useTDist, setUseTDist] = useState<boolean>(false);
  const [popShape, setPopShape] = useState<PopulationShape>('gaussian');
  const [trialSeed, setTrialSeed] = useState<number>(101);
  const [showEmpirical, setShowEmpirical] = useState<boolean>(false);

  const df = Math.max(2, n - 1);
  const haShiftT = effectSigma * Math.sqrt(n);

  const evalRes = useMemo(
    () =>
      evaluateHypothesisTest({
        testCase,
        alpha,
        observedT,
        haShiftT,
        useTDist,
        df,
      }),
    [testCase, alpha, observedT, haShiftT, useTDist, df]
  );

  const simData = useMemo(() => {
    const xMin = testCase === 'case2' ? Math.min(-4.4, -haShiftT - 3.2) : -4.2;
    const xMax = testCase === 'case2' ? 4.2 : Math.max(5.4, haShiftT + 3.2);
    const binCount = 44;

    const h0Bins = useTDist
      ? buildStudentTBins(xMin, xMax, binCount, df)
      : buildNormalBins(xMin, xMax, binCount, 0, 1);

    const haCenter = testCase === 'case2' ? -haShiftT : haShiftT;
    const haBins = buildNormalBins(xMin, xMax, binCount, haCenter, 1);

    // Optional live 500-trial Monte Carlo simulation
    const trials = 500;
    const h0Samples = simulateSampleMeanStats(popShape, n, trials, trialSeed, 0);
    const haSamples = simulateSampleMeanStats(
      popShape,
      n,
      trials,
      trialSeed + 999,
      testCase === 'case2' ? -effectSigma : effectSigma
    );

    const isRejected = (v: number) =>
      (evalRes.upperCrit !== null && v > evalRes.upperCrit) ||
      (evalRes.lowerCrit !== null && v < evalRes.lowerCrit);

    const empAlpha = h0Samples.filter(isRejected).length / trials;
    const empPower = haSamples.filter(isRejected).length / trials;
    const empBeta = 1 - empPower;

    const empH0Bins = buildEmpiricalBins(h0Samples, xMin, xMax, binCount);
    const empHaBins = buildEmpiricalBins(haSamples, xMin, xMax, binCount);

    const maxY = Math.max(
      0.46,
      ...(showEmpirical ? empH0Bins : h0Bins).map((b) => b.density),
      ...(showEmpirical ? empHaBins : haBins).map((b) => b.density)
    ) * 1.1;

    return {
      xMin,
      xMax,
      maxY,
      h0Bins: showEmpirical ? empH0Bins : h0Bins,
      haBins: showEmpirical ? empHaBins : haBins,
      empAlpha,
      empBeta,
      empPower,
      trials,
    };
  }, [testCase, useTDist, df, haShiftT, popShape, n, trialSeed, effectSigma, evalRes, showEmpirical]);

  const xScale = useMemo(
    () => scaleLinear().domain([simData.xMin, simData.xMax]).range([0, PW]),
    [simData.xMin, simData.xMax]
  );
  const yScale = useMemo(
    () => scaleLinear().domain([0, simData.maxY]).range([PH, 0]),
    [simData.maxY]
  );

  const metricBars = [
    {
      label: 'Type-I Error (α)',
      theory: evalRes.alpha,
      emp: simData.empAlpha,
      color: 'var(--rust)',
      bg: 'var(--rust-soft)',
    },
    {
      label: 'Type-II Error (β)',
      theory: evalRes.beta,
      emp: simData.empBeta,
      color: 'var(--orange-2)',
      bg: 'var(--orange)',
    },
    {
      label: 'Power (1 − β)',
      theory: evalRes.power,
      emp: simData.empPower,
      color: 'var(--violet-3)',
      bg: 'var(--violet)',
    },
  ];

  const handleReset = () => {
    setTestCase('case1');
    setAlpha(0.05);
    setN(25);
    setEffectSigma(0.5);
    setObservedT(1.85);
    setUseTDist(false);
    setPopShape('gaussian');
    setShowEmpirical(false);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
      <div className="max-w-[1260px] mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)]">
              Interactive Sandbox · ESE 5420 Week 6
            </div>
            <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[var(--ink)] mt-0.5">
              Hypothesis Testing Graph Lab
            </h1>
            <p className="font-prose text-[14px] text-[var(--muted)] mt-0.5">
              Combine Case I–III tests, sample size n, effect shift, known σ vs. Student-t, and live 500-trial Monte Carlo bar histograms.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowEmpirical(true);
                setTrialSeed((s) => s + 17);
              }}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[10px] bg-[var(--green)] text-[var(--ink)] text-[12px] font-extrabold pop-btn cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Simulate 500 Trials
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-[var(--sheet)] text-[var(--ink)] text-[12px] font-bold pop-btn cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Main 2-column Lab Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4">
          {/* Left: Animated Bar Graph + Error Comparison Bar Chart */}
          <div className="space-y-4">
            <div className="rounded-[16px] border-[1.5px] border-[var(--line-strong)] graph-paper-bg overflow-hidden">
              {/* Top Verdict Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--line)] bg-[var(--sheet)]/85">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[9px] text-[12px] font-extrabold pop-chip ${
                      evalRes.reject
                        ? 'bg-[var(--rust)] text-white'
                        : 'bg-[var(--green)] text-[var(--ink)]'
                    }`}
                  >
                    {evalRes.reject ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    {evalRes.reject ? 'REJECT H₀' : 'FAIL TO REJECT H₀'}
                  </span>
                  <span className="px-2.5 py-1 rounded-[8px] border border-[var(--line-strong)] bg-[var(--paper-2)] text-[11.5px] font-bold">
                    T = {observedT >= 0 ? '+' : ''}
                    {fmtNum(observedT, 2)}
                  </span>
                  <span className="px-2.5 py-1 rounded-[8px] border border-[var(--line-strong)] bg-[var(--paper-2)] text-[11.5px] font-bold">
                    p = {fmtPct(evalRes.pValue, 2)}
                  </span>
                  <span className="px-2.5 py-1 rounded-[8px] border border-[var(--violet-2)] bg-[var(--violet)] text-[var(--violet-deep)] text-[11.5px] font-bold">
                    Power = {fmtPct(evalRes.power, 1)}
                  </span>
                </div>

                {/* Toggle Theoretical vs Monte Carlo Empirical Bars */}
                <div className="flex items-center gap-1 p-0.5 rounded-[9px] border border-[var(--line-strong)] bg-[var(--card-2)]">
                  <button
                    type="button"
                    onClick={() => setShowEmpirical(false)}
                    className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold cursor-pointer ${
                      !showEmpirical ? 'bg-[var(--sheet)] text-[var(--ink)] shadow-sm' : 'text-[var(--muted)]'
                    }`}
                  >
                    Theoretical Bars
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmpirical(true)}
                    className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold cursor-pointer ${
                      showEmpirical ? 'bg-[var(--sheet)] text-[var(--ink)] shadow-sm' : 'text-[var(--muted)]'
                    }`}
                  >
                    Monte Carlo (500)
                  </button>
                </div>
              </div>

              {/* Dual Interactive Bar Chart SVG */}
              <div className="p-3">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
                  <g transform={`translate(${P.left}, ${P.top})`}>
                    {[0.25, 0.5, 0.75, 1].map((f) => (
                      <line
                        key={f}
                        x1={0}
                        x2={PW}
                        y1={PH * (1 - f)}
                        y2={PH * (1 - f)}
                        stroke="var(--line)"
                        strokeDasharray="3 4"
                      />
                    ))}

                    {/* Ha Bars */}
                    {simData.haBins.map((b) => {
                      const bx = xScale(b.x0) + 1.5;
                      const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2);
                      const bh = Math.max(0, PH - yScale(b.density));
                      const inRej =
                        (evalRes.upperCrit !== null && b.mid >= evalRes.upperCrit) ||
                        (evalRes.lowerCrit !== null && b.mid <= evalRes.lowerCrit);
                      return (
                        <motion.rect
                          key={`lab-ha-${b.index}`}
                          x={bx}
                          width={bw}
                          rx={2.5}
                          animate={{
                            y: PH - bh,
                            height: bh,
                            fill: inRej ? 'var(--violet-3)' : 'var(--orange)',
                          }}
                          transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                          opacity={inRej ? 0.85 : 0.72}
                          stroke="var(--ink)"
                          strokeWidth={0.9}
                        />
                      );
                    })}

                    {/* H0 Bars */}
                    {simData.h0Bins.map((b) => {
                      const bx = xScale(b.x0) + 0.5;
                      const bw = Math.max(2, xScale(b.x1) - xScale(b.x0) - 2.5);
                      const bh = Math.max(0, PH - yScale(b.density));
                      const inRej =
                        (evalRes.upperCrit !== null && b.mid >= evalRes.upperCrit) ||
                        (evalRes.lowerCrit !== null && b.mid <= evalRes.lowerCrit);
                      return (
                        <motion.rect
                          key={`lab-h0-${b.index}`}
                          x={bx}
                          width={bw}
                          rx={2.5}
                          animate={{
                            y: PH - bh,
                            height: bh,
                            fill: inRej ? 'var(--rust)' : 'var(--green)',
                          }}
                          transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                          opacity={inRej ? 0.92 : 0.72}
                          stroke="var(--ink)"
                          strokeWidth={1}
                        />
                      );
                    })}

                    {/* Critical Threshold Lines */}
                    {evalRes.upperCrit !== null && (
                      <motion.g animate={{ x: xScale(evalRes.upperCrit) }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
                        <line x1={0} x2={0} y1={-6} y2={PH} stroke="var(--rust-deep)" strokeWidth={2.2} strokeDasharray="5 3" />
                        <rect x={-36} y={-22} width={72} height={19} rx={6} fill="var(--rust-soft)" stroke="var(--ink)" strokeWidth={1.2} />
                        <text x={0} y={-9} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--rust-deep)">
                          +{fmtNum(evalRes.upperCrit, 2)}
                        </text>
                      </motion.g>
                    )}
                    {evalRes.lowerCrit !== null && (
                      <motion.g animate={{ x: xScale(evalRes.lowerCrit) }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
                        <line x1={0} x2={0} y1={-6} y2={PH} stroke="var(--rust-deep)" strokeWidth={2.2} strokeDasharray="5 3" />
                        <rect x={-36} y={-22} width={72} height={19} rx={6} fill="var(--rust-soft)" stroke="var(--ink)" strokeWidth={1.2} />
                        <text x={0} y={-9} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--rust-deep)">
                          {fmtNum(evalRes.lowerCrit, 2)}
                        </text>
                      </motion.g>
                    )}

                    {/* Observed T Pin */}
                    <motion.g
                      animate={{ x: xScale(Math.max(simData.xMin + 0.1, Math.min(simData.xMax - 0.1, observedT))) }}
                      transition={{ type: 'spring', stiffness: 230, damping: 22 }}
                    >
                      <line x1={0} x2={0} y1={16} y2={PH} stroke="var(--ink)" strokeWidth={2.5} />
                      <circle cx={0} cy={16} r={5.5} fill="var(--ink)" />
                      <rect x={-34} y={24} width={68} height={19} rx={6} fill="var(--ink)" />
                      <text x={0} y={37} textAnchor="middle" fontSize={10} fontWeight={800} fill="var(--sheet)">
                        T = {fmtNum(observedT, 2)}
                      </text>
                    </motion.g>

                    {/* X Axis */}
                    <line x1={0} x2={PW} y1={PH} y2={PH} stroke="var(--ink)" strokeWidth={1.8} />
                    {xScale.ticks(9).map((tk) => (
                      <g key={tk} transform={`translate(${xScale(tk)}, ${PH})`}>
                        <line y1={0} y2={5} stroke="var(--ink)" strokeWidth={1.3} />
                        <text y={19} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="var(--muted)">
                          {tk}
                        </text>
                      </g>
                    ))}
                    <text x={PW / 2} y={PH + 35} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--muted)">
                      Test Statistic T(X₁, …, Xₙ) · {showEmpirical ? `${simData.trials} Monte Carlo ${popShape} trials` : useTDist ? `Student-t (df=${df}) vs Hₐ` : 'Standard Normal N(0, 1) vs Hₐ'}
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Paired Theoretical vs Empirical Horizontal Bar Chart */}
            <div className="rounded-[16px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--rust)]" />
                  <span>Error &amp; Power Bar Comparison (Theoretical vs. 500 Simulated Trials)</span>
                </div>
                <span className="text-[11px] font-bold text-[var(--ink-2)]">
                  Δ = Δμ/(σ/√n) = {fmtNum(haShiftT, 2)}
                </span>
              </div>

              <div className="space-y-3">
                {metricBars.map((m) => (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-bold text-[var(--ink)]">{m.label}</span>
                      <span className="tabular-nums text-[var(--muted)] font-semibold">
                        Theory: <strong className="text-[var(--ink)]">{fmtPct(m.theory, 1)}</strong> · Sim:{' '}
                        <strong className="text-[var(--ink)]">{fmtPct(m.emp, 1)}</strong>
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      <div className="h-3.5 rounded-[5px] bg-[var(--card-2)] border border-[var(--line-strong)] overflow-hidden">
                        <motion.div
                          className="h-full rounded-[4px]"
                          style={{ backgroundColor: m.color }}
                          animate={{ width: `${Math.max(1.5, m.theory * 100)}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                        />
                      </div>
                      <div className="h-2 rounded-[4px] bg-[var(--card-2)]/70 overflow-hidden">
                        <motion.div
                          className="h-full opacity-70"
                          style={{ backgroundColor: m.color }}
                          animate={{ width: `${Math.max(1, m.emp * 100)}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Controls Sidebar */}
          <div className="rounded-[16px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-4 h-fit">
            <div className="flex items-center gap-2 text-[11.5px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)] border-b border-[var(--line-soft)] pb-2.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Experiment Parameters</span>
            </div>

            {/* Test Case Selector */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--ink)]">Alternative Hypothesis (Hₐ)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['case1', 'Case I', 'μ > μ₀'],
                    ['case2', 'Case II', 'μ < μ₀'],
                    ['case3', 'Case III', 'μ ≠ μ₀'],
                  ] as const
                ).map(([c, title, sub]) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTestCase(c)}
                    className={`py-2 px-1.5 rounded-[9px] text-center cursor-pointer transition-all ${
                      testCase === c
                        ? 'bg-[var(--green)] text-[var(--ink)] pop-chip'
                        : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold">{title}</div>
                    <div className="text-[10px] font-semibold opacity-80">{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Variance Mode */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--ink)]">Variance Assumption</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setUseTDist(false)}
                  className={`py-1.5 px-2 rounded-[9px] text-[11px] font-bold cursor-pointer ${
                    !useTDist ? 'bg-[var(--violet)] text-[var(--violet-deep)] pop-chip' : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)]'
                  }`}
                >
                  Known σ (Z)
                </button>
                <button
                  type="button"
                  onClick={() => setUseTDist(true)}
                  className={`py-1.5 px-2 rounded-[9px] text-[11px] font-bold cursor-pointer ${
                    useTDist ? 'bg-[var(--violet)] text-[var(--violet-deep)] pop-chip' : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)]'
                  }`}
                >
                  Unknown σ̂ (t)
                </button>
              </div>
            </div>

            {/* Population Shape for Monte Carlo */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--ink)]">Monte Carlo Source Population</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['gaussian', 'exponential', 'bimodal', 'uniform'] as PopulationShape[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPopShape(p)}
                    className={`py-1.5 px-2 rounded-[8px] text-[11px] font-bold capitalize cursor-pointer ${
                      popShape === p
                        ? 'bg-[var(--orange)] text-[var(--orange-deep)] pop-chip'
                        : 'bg-[var(--card-2)] text-[var(--muted)] border border-[var(--line)]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-3 pt-1">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11.5px] font-bold">
                  <span>Significance α₀</span>
                  <span className="text-[var(--rust-deep)] tabular-nums">{alpha.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.005}
                  max={0.2}
                  step={0.005}
                  value={alpha}
                  onChange={(e) => setAlpha(parseFloat(e.target.value))}
                  className="paper-slider"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11.5px] font-bold">
                  <span>Sample Size n</span>
                  <span className="tabular-nums">n = {n}</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={100}
                  step={1}
                  value={n}
                  onChange={(e) => setN(parseInt(e.target.value, 10))}
                  className="paper-slider"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11.5px] font-bold">
                  <span>True Shift (μ₁ − μ₀)/σ</span>
                  <span className="text-[var(--violet-deep)] tabular-nums">{fmtNum(effectSigma, 2)}σ</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1.2}
                  step={0.05}
                  value={effectSigma}
                  onChange={(e) => setEffectSigma(parseFloat(e.target.value))}
                  className="paper-slider"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11.5px] font-bold">
                  <span>Observed Test Stat T</span>
                  <span className="tabular-nums">
                    {observedT >= 0 ? '+' : ''}
                    {fmtNum(observedT, 2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-3.8}
                  max={3.8}
                  step={0.05}
                  value={observedT}
                  onChange={(e) => setObservedT(parseFloat(e.target.value))}
                  className="paper-slider"
                />
              </label>
            </div>

            {/* Live Active Formula Box */}
            <div className="rounded-[12px] border border-[var(--line-strong)] bg-[var(--paper-2)] px-3 py-2.5">
              <div className="text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)] mb-1">
                Active Test Statistic
              </div>
              <MathFormula
                display
                tex={
                  useTDist
                    ? `T = \\frac{\\bar{X} - \\mu_0}{\\hat{\\sigma} / \\sqrt{${n}}} \\sim t_{${df}}`
                    : `T = \\frac{\\bar{X} - \\mu_0}{\\sigma / \\sqrt{${n}}} \\sim \\mathcal{N}(0, 1)`
                }
                className="text-[12.5px]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
