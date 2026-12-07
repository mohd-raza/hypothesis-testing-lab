import { Printer } from './icons';
import { MathFormula } from './MathFormula';
import { buildNormalBins, zCritical, fmtNum } from '../lib/stats';

function MiniTailBars({ mode }: { mode: 'case1' | 'case2' | 'case3' }) {
  const bins = buildNormalBins(-3.6, 3.6, 22, 0, 1);
  const maxD = 0.42;
  const w = 180;
  const h = 58;
  const bw = w / bins.length;
  const crit = mode === 'case3' ? 1.96 : 1.645;
  return (
    <svg viewBox={`0 0 ${w} ${h + 6}`} className="w-full max-w-[200px] h-auto">
      {bins.map((b) => {
        const bh = (b.density / maxD) * h;
        const isRej =
          (mode === 'case1' && b.mid >= crit) ||
          (mode === 'case2' && b.mid <= -crit) ||
          (mode === 'case3' && Math.abs(b.mid) >= crit);
        return (
          <rect
            key={b.index}
            x={b.index * bw + 0.8}
            y={h - bh}
            width={Math.max(2, bw - 1.6)}
            height={bh}
            rx={1.5}
            fill={isRej ? 'var(--rust)' : 'var(--green)'}
            stroke="var(--ink)"
            strokeWidth={0.8}
          />
        );
      })}
      <line x1={0} x2={w} y1={h} y2={h} stroke="var(--ink)" strokeWidth={1.3} />
    </svg>
  );
}

const Z_TABLE = [0.1, 0.05, 0.025, 0.01, 0.005, 0.001];

export function CheatsheetView() {
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
      <div className="max-w-[1140px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)]">
              ESE 5420: Statistics for Data Science · Prof. Hamed Hassani
            </div>
            <h1 className="text-[26px] font-extrabold tracking-[-0.03em] text-[var(--ink)] mt-0.5">
              Week 6 Hypothesis Testing Cheatsheet
            </h1>
            <p className="font-prose text-[14px] text-[var(--muted)] mt-0.5">
              Complete formula &amp; decision-region reference covering all 25 lecture slides.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 h-9 px-3.5 rounded-[10px] bg-[var(--green)] text-[var(--ink)] text-[12px] font-extrabold pop-btn cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>

        {/* Row 1: Neyman-Pearson + Confusion Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
              01. The Neyman–Pearson Two-Step Recipe (Slides 7–13)
            </div>
            <div className="space-y-2.5">
              <div className="rounded-[11px] border border-[var(--line)] bg-[var(--paper-2)] p-3">
                <div className="text-[12px] font-extrabold text-[var(--ink)]">
                  Step 1 · Design the Test Statistic
                </div>
                <MathFormula
                  display
                  tex="T(X_1,\dots,X_n) = \frac{\bar{X} - \mu_0}{\sigma / \sqrt{n}} \;\stackrel{H_0}{\sim}\; \mathcal{N}(0, 1)"
                  className="text-[13px]"
                />
              </div>
              <div className="rounded-[11px] border border-[var(--line)] bg-[var(--paper-2)] p-3">
                <div className="text-[12px] font-extrabold text-[var(--ink)]">
                  Step 2 · Pin Regions at Significance Level α₀
                </div>
                <p className="font-prose text-[12.5px] text-[var(--ink-2)] mt-1">
                  Fix maximum tolerable false-alarm rate <MathFormula tex="\alpha \le \alpha_0" /> (e.g.{' '}
                  <code>0.05</code>), then minimize Type-II error <MathFormula tex="\beta" /> by placing the
                  rejection region in the extreme tail(s) aligned with <MathFormula tex="H_a" />.
                </p>
              </div>
            </div>
          </div>

          {/* 2x2 Error Matrix */}
          <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
              02. Decision Outcomes &amp; Errors (Slides 10–11)
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11.5px]">
              <div />
              <div className="text-center font-extrabold text-[var(--ink)] py-1">H₀ is True</div>
              <div className="text-center font-extrabold text-[var(--ink)] py-1">H₀ is False (Hₐ)</div>

              <div className="font-extrabold text-[var(--ink)] flex items-center">Fail to Reject H₀</div>
              <div className="rounded-[10px] border border-[var(--green-tile-line)] bg-[var(--green-tile)] p-2.5 text-center">
                <div className="font-extrabold text-[var(--green-deep)]">Correct</div>
                <div className="text-[11px] text-[var(--ink-2)] mt-0.5">Prob = 1 − α</div>
              </div>
              <div className="rounded-[10px] border border-[var(--orange-2)] bg-[var(--orange)] p-2.5 text-center">
                <div className="font-extrabold text-[var(--orange-deep)]">Type-II Error (β)</div>
                <div className="text-[11px] text-[var(--ink-2)] mt-0.5">Missed effect</div>
              </div>

              <div className="font-extrabold text-[var(--ink)] flex items-center">Reject H₀</div>
              <div className="rounded-[10px] border border-[var(--rust)] bg-[var(--rust-soft)] p-2.5 text-center">
                <div className="font-extrabold text-[var(--rust-deep)]">Type-I Error (α)</div>
                <div className="text-[11px] text-[var(--ink-2)] mt-0.5">False alarm</div>
              </div>
              <div className="rounded-[10px] border border-[var(--violet-2)] bg-[var(--violet)] p-2.5 text-center">
                <div className="font-extrabold text-[var(--violet-deep)]">Power (1 − β)</div>
                <div className="text-[11px] text-[var(--ink-2)] mt-0.5">True discovery</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: The 3 Cases with Visual Mini Bar Graphs */}
        <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-3">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
            03. Testing for the Population Mean: Cases I, II &amp; III (Slides 15–21, 24)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {(
              [
                {
                  mode: 'case1' as const,
                  title: 'Case I · Right-Tailed',
                  hyp: 'H_0: \\mu = \\mu_0 \\quad\\text{vs.}\\quad H_a: \\mu > \\mu_0',
                  rule: '\\text{Reject } H_0 \\text{ if } T > z_{\\alpha_0}',
                  ex: 'At α₀ = 0.05 → reject if T > +1.645',
                },
                {
                  mode: 'case2' as const,
                  title: 'Case II · Left-Tailed',
                  hyp: 'H_0: \\mu = \\mu_0 \\quad\\text{vs.}\\quad H_a: \\mu < \\mu_0',
                  rule: '\\text{Reject } H_0 \\text{ if } T < -z_{\\alpha_0}',
                  ex: 'At α₀ = 0.05 → reject if T < −1.645',
                },
                {
                  mode: 'case3' as const,
                  title: 'Case III · Two-Sided',
                  hyp: 'H_0: \\mu = \\mu_0 \\quad\\text{vs.}\\quad H_a: \\mu \\neq \\mu_0',
                  rule: '\\text{Accept } H_0 \\text{ if } T \\in [-z_{\\alpha_0/2},\\, +z_{\\alpha_0/2}]',
                  ex: 'At α₀ = 0.05 → reject if |T| > 1.960',
                },
              ]
            ).map((c) => (
              <div
                key={c.mode}
                className="rounded-[12px] border border-[var(--line-strong)] bg-[var(--paper-2)] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="text-[13px] font-extrabold text-[var(--ink)]">{c.title}</div>
                  <MathFormula display tex={c.hyp} className="text-[12px] mt-1" />
                </div>
                <div className="flex justify-center py-1">
                  <MiniTailBars mode={c.mode} />
                </div>
                <div>
                  <MathFormula display tex={c.rule} className="text-[12px]" />
                  <div className="text-[11px] text-[var(--muted)] text-center mt-1 font-semibold">
                    {c.ex}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Row 3: Non-Gaussian / Unknown Variance + Z-Quantile Lookup */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
              04. Which Distribution Applies? (Slides 22–25)
            </div>
            <div className="space-y-2 font-prose text-[13px]">
              <div className="rounded-[10px] border border-[var(--line)] bg-[var(--paper-2)] p-2.5">
                <strong className="font-mono-ui text-[12px] text-[var(--green-deep)]">Gaussian + Known σ:</strong>{' '}
                Exact <MathFormula tex="T \sim \mathcal{N}(0, 1)" /> for any sample size <MathFormula tex="n" />.
              </div>
              <div className="rounded-[10px] border border-[var(--line)] bg-[var(--paper-2)] p-2.5">
                <strong className="font-mono-ui text-[12px] text-[var(--teal-deep)]">Non-Gaussian + Large n (CLT):</strong>{' '}
                By CLT, <MathFormula tex="\bar{X} \approx \mathcal{N}(\mu, \sigma^2/n)" /> so Cases I–III Z-thresholds still apply!
              </div>
              <div className="rounded-[10px] border border-[var(--line)] bg-[var(--paper-2)] p-2.5">
                <strong className="font-mono-ui text-[12px] text-[var(--violet-deep)]">Unknown Variance (Slide 25):</strong>{' '}
                Estimate <MathFormula tex="\hat{\sigma} = \sqrt{\frac{1}{n-1}\sum (X_i-\bar{X})^2}" /> and use{' '}
                <MathFormula tex="T = \frac{\bar{X}-\mu_0}{\hat{\sigma}/\sqrt{n}}" /> (Student-<MathFormula tex="t_{n-1}" /> for small <MathFormula tex="n" />; converges to <MathFormula tex="\mathcal{N}(0,1)" /> for large <MathFormula tex="n" />).
              </div>
            </div>
          </div>

          <div className="rounded-[15px] border-[1.5px] border-[var(--line-strong)] bg-[var(--sheet)] p-4 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
              05. Quick Critical Value Lookup (Standard Normal)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px] border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line-strong)] text-left text-[10.5px] uppercase text-[var(--muted)]">
                    <th className="py-1.5 pr-3">α₀</th>
                    <th className="py-1.5 pr-3">One-sided z_α₀</th>
                    <th className="py-1.5 pr-3">Two-sided ±z_α₀/2</th>
                    <th className="py-1.5">Strictness Bar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)] tabular-nums">
                  {Z_TABLE.map((a) => {
                    const one = zCritical(a);
                    const two = zCritical(a / 2);
                    return (
                      <tr key={a}>
                        <td className="py-1.5 pr-3 font-extrabold">{a}</td>
                        <td className="py-1.5 pr-3 font-semibold text-[var(--rust-deep)]">
                          {fmtNum(one, 3)}
                        </td>
                        <td className="py-1.5 pr-3 font-semibold text-[var(--violet-deep)]">
                          ±{fmtNum(two, 3)}
                        </td>
                        <td className="py-1.5 w-[130px]">
                          <div className="h-2.5 rounded-full bg-[var(--card-2)] overflow-hidden border border-[var(--line)]">
                            <div
                              className="h-full bg-[var(--rust)]"
                              style={{ width: `${Math.min(100, (two / 3.5) * 100)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
