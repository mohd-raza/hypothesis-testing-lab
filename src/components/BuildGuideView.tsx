import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Layers, Code2, Cpu, Wand2, Sparkles } from './icons';
import { buildNormalBins, zCritical, fmtNum } from '../lib/stats';

export function BuildGuideView() {
  const [demoBins, setDemoBins] = useState<number>(28);
  const [demoAlpha, setDemoAlpha] = useState<number>(0.05);
  const [demoTwoSided, setDemoTwoSided] = useState<boolean>(false);
  const [demoSpring, setDemoSpring] = useState<number>(220);

  const bins = useMemo(() => buildNormalBins(-3.8, 3.8, demoBins, 0, 1), [demoBins]);
  const crit = useMemo(
    () => (demoTwoSided ? zCritical(demoAlpha / 2) : zCritical(demoAlpha)),
    [demoAlpha, demoTwoSided]
  );

  const liveSnippet = `// Declarative step config — drives bars, colors & KPIs
const stepViz = {
  mode: "z-test-bars",
  bins: ${demoBins},
  testCase: "${demoTwoSided ? 'case3' : 'case1'}", // ${demoTwoSided ? 'two-sided ±z' : 'right-tailed +z'}
  alpha: ${demoAlpha},              // critical cutoff = ${demoTwoSided ? '±' : '+'}${fmtNum(crit, 3)}
  springStiffness: ${demoSpring},
};`;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
      <div className="max-w-[1160px] mx-auto space-y-5">
        {/* Header */}
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)]">
            Authoring &amp; Architecture Guide · For Faculty &amp; Course Designers
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[var(--ink)] mt-0.5">
            How These Interactive Bar Graphs Are Built with AI
          </h1>
          <p className="font-prose text-[14.5px] text-[var(--ink-2)] mt-1 max-w-[820px]">
            A transparent look under the hood of this ESE 5420 prototype — showing the modern component stack,
            how probability math maps cleanly into spring-animated SVG bar graphs, and how faculty can turn any lecture deck into interactive visual modules.
          </p>
        </div>

        {/* 4-Layer Architecture Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              step: '01',
              icon: Cpu,
              title: 'Pure Math Engine',
              lib: 'TypeScript + D3 Scales',
              desc: 'Exact Normal/Student-t PDFs, CDFs, inverse quantiles, and Monte Carlo samplers output clean bin arrays [{ x0, x1, prob, density }].',
              bg: 'var(--green-tile)',
              fg: 'var(--green-deep)',
            },
            {
              step: '02',
              icon: Layers,
              title: 'Declarative Step Spec',
              lib: 'Typed Curriculum JSON',
              desc: 'Each slide becomes a lightweight step object defining narrative prose, KaTeX math, KPI metrics, and bar-graph parameters.',
              bg: 'var(--violet)',
              fg: 'var(--violet-deep)',
            },
            {
              step: '03',
              icon: Sparkles,
              title: 'Spring-Animated SVG Bars',
              lib: 'React + Framer Motion',
              desc: 'Each bin renders as a <motion.rect> with physics-based springs. Changing α, n, or test case smoothly morphs heights and semantic colors.',
              bg: 'var(--orange)',
              fg: 'var(--orange-deep)',
            },
            {
              step: '04',
              icon: Wand2,
              title: 'AI-Assisted Authoring',
              lib: 'Slides → Interactive App',
              desc: 'Feed lecture slides + target intuition to AI, generate typed step configs, then iterate on interactive controls in minutes.',
              bg: 'var(--teal-soft)',
              fg: 'var(--teal-deep)',
            },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.step}
                className="rounded-[14px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-8 h-8 rounded-[9px] border border-[var(--ink)] flex items-center justify-center"
                    style={{ backgroundColor: c.bg, color: c.fg }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-extrabold text-[var(--muted)]">LAYER {c.step}</span>
                </div>
                <div className="text-[14px] font-extrabold text-[var(--ink)]">{c.title}</div>
                <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--rust-deep)]">
                  {c.lib}
                </div>
                <p className="font-prose text-[12.5px] leading-relaxed text-[var(--ink-2)]">{c.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Live Config → Live Animated Bar Graph Demo */}
        <div className="rounded-[16px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
                Live Anatomy Demo
              </div>
              <h2 className="text-[18px] font-extrabold text-[var(--ink)]">
                Change 4 Config Fields → Watch the Bar Graph Recompute &amp; Animate
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[var(--green-tile)] border border-[var(--green-tile-line)] text-[11px] font-bold text-[var(--green-deep)]">
              Zero hand-drawn keyframes
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
            {/* Live Code & Controls */}
            <div className="space-y-3">
              <pre className="rounded-[12px] border border-[var(--line-strong)] bg-[#1d1b18] text-[#efe6d6] p-3.5 text-[11.5px] leading-relaxed overflow-x-auto">
                <code>{liveSnippet}</code>
              </pre>

              <div className="grid grid-cols-2 gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--paper-2)] p-3">
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Bar Count</span>
                    <span>{demoBins}</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={48}
                    step={2}
                    value={demoBins}
                    onChange={(e) => setDemoBins(parseInt(e.target.value, 10))}
                    className="paper-slider"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Alpha (α₀)</span>
                    <span>{demoAlpha}</span>
                  </div>
                  <input
                    type="range"
                    min={0.01}
                    max={0.2}
                    step={0.01}
                    value={demoAlpha}
                    onChange={(e) => setDemoAlpha(parseFloat(e.target.value))}
                    className="paper-slider"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Spring Stiffness</span>
                    <span>{demoSpring}</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={420}
                    step={20}
                    value={demoSpring}
                    onChange={(e) => setDemoSpring(parseInt(e.target.value, 10))}
                    className="paper-slider"
                  />
                </label>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setDemoTwoSided((s) => !s)}
                    className="w-full h-8 rounded-[8px] bg-[var(--green)] text-[var(--ink)] text-[11px] font-extrabold pop-btn cursor-pointer"
                  >
                    Mode: {demoTwoSided ? 'Two-Sided (±z)' : 'One-Sided (+z)'}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Rendered Animated Bar Graph */}
            <div className="rounded-[13px] border border-[var(--line-strong)] graph-paper-bg p-3.5">
              <svg viewBox="0 0 460 210" className="w-full h-auto">
                <g transform="translate(18, 16)">
                  {bins.map((b) => {
                    const pw = 424;
                    const ph = 166;
                    const bw = pw / bins.length;
                    const bh = (b.density / 0.44) * ph;
                    const isRej = demoTwoSided ? Math.abs(b.mid) >= crit : b.mid >= crit;
                    return (
                      <motion.rect
                        key={`${demoBins}-${b.index}`}
                        x={b.index * bw + 1}
                        width={Math.max(2, bw - 2)}
                        rx={2.5}
                        animate={{
                          y: ph - bh,
                          height: bh,
                          fill: isRej ? 'var(--rust)' : 'var(--green)',
                        }}
                        transition={{ type: 'spring', stiffness: demoSpring, damping: 20 }}
                        stroke="var(--ink)"
                        strokeWidth={1}
                      />
                    );
                  })}
                  <line x1={0} x2={424} y1={166} y2={166} stroke="var(--ink)" strokeWidth={1.6} />
                  <text x={212} y={184} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="var(--muted)">
                    Cutoff = {demoTwoSided ? `±${fmtNum(crit, 2)}` : `+${fmtNum(crit, 2)}`} ·{' '}
                    {bins.filter((b) => (demoTwoSided ? Math.abs(b.mid) >= crit : b.mid >= crit)).length} rejection bars highlighted
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* Stack & AI Workflow Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
              <Code2 className="w-3.5 h-3.5" />
              <span>Why This Tech Stack (vs. Static HTML or Video)</span>
            </div>
            <ul className="space-y-2 font-prose text-[13px] text-[var(--ink-2)]">
              <li>
                <strong className="text-[var(--ink)]">React + TypeScript + Vite:</strong> Reusable lesson templates and
                strict typed schemas so adding Week 7 (e.g., Regression or Confidence Intervals) takes a single data file.
              </li>
              <li>
                <strong className="text-[var(--ink)]">D3 Scales + Declarative SVG:</strong> Pixel-sharp vector bars at
                any screen zoom, exact probability area binning, and effortless interactive hover tooltips.
              </li>
              <li>
                <strong className="text-[var(--ink)]">Framer Motion (Spring Physics):</strong> Bar heights, color
                transitions, and threshold lines glide organically when parameters change — guiding student eyes directly to what shifted.
              </li>
              <li>
                <strong className="text-[var(--ink)]">KaTeX Math Rendering:</strong> Crisp LaTeX equations aligned right
                beside the graph so notation and intuition stay permanently linked.
              </li>
            </ul>
          </div>

          <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
              <Wand2 className="w-3.5 h-3.5" />
              <span>4-Step AI Authoring Workflow for New Topics</span>
            </div>
            <ol className="space-y-2 font-prose text-[13px] text-[var(--ink-2)] list-decimal pl-4">
              <li>
                <strong className="text-[var(--ink)]">Extract the conceptual arc</strong> from lecture slides: identify
                the Problem, Core Mechanism, Visual Trade-off, Edge Cases, and Recap.
              </li>
              <li>
                <strong className="text-[var(--ink)]">Pick the bar-graph metaphor</strong> (empirical histogram, dual
                overlapping distributions, tail rejection bars, or sampling convergence).
              </li>
              <li>
                <strong className="text-[var(--ink)]">Bind 1–2 sliders per interactive step</strong> so students test
                "what if" questions themselves (e.g. raising n to escape the α–β trade-off).
              </li>
              <li>
                <strong className="text-[var(--ink)]">Verify math &amp; layout visually</strong> with exact probability
                functions and responsive desktop/mobile inspection.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
