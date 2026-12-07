export type TestCase = 'case1' | 'case2' | 'case3';
export type PopulationShape = 'gaussian' | 'exponential' | 'bimodal' | 'uniform';

export interface BarBin {
  index: number;
  x0: number;
  x1: number;
  mid: number;
  density: number;
  prob: number;
  count?: number;
}

const SQRT_2PI = Math.sqrt(2 * Math.PI);

/** Standard Normal PDF */
export function normalPdf(x: number, mean = 0, sd = 1): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * SQRT_2PI);
}

/** Error function approximation (Abramowitz & Stegun 7.1.26, max error 1.5e-7) */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

/** Normal CDF */
export function normalCdf(x: number, mean = 0, sd = 1): number {
  return 0.5 * (1 + erf((x - mean) / (sd * Math.SQRT2)));
}

/** Acklam inverse standard normal CDF (accurate to ~1e-9) */
export function normalInvCdf(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q: number;
  let r: number;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return (
    -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/** Upper-tail standard normal quantile z_alpha such that P(Z > z_alpha) = alpha */
export function zCritical(alpha: number): number {
  return normalInvCdf(1 - alpha);
}

/** Lanczos approximation of ln(Gamma(z)) */
function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  let x = p[0];
  const zm1 = z - 1;
  for (let i = 1; i < g + 2; i++) {
    x += p[i] / (zm1 + i);
  }
  const t = zm1 + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm1 + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Student's t PDF with df degrees of freedom */
export function studentTPdf(x: number, df: number): number {
  const safeDf = Math.max(1, df);
  const logConst =
    logGamma((safeDf + 1) / 2) -
    logGamma(safeDf / 2) -
    0.5 * Math.log(safeDf * Math.PI);
  return Math.exp(logConst - ((safeDf + 1) / 2) * Math.log(1 + (x * x) / safeDf));
}

/** Student's t CDF via composite Simpson integration from 0 to |x| */
export function studentTCdf(x: number, df: number): number {
  if (df > 200) return normalCdf(x);
  if (x === 0) return 0.5;
  const ax = Math.abs(x);
  const steps = Math.min(240, Math.max(60, Math.ceil(ax * 24) * 2));
  const h = ax / steps;
  let sum = studentTPdf(0, df) + studentTPdf(ax, df);
  for (let i = 1; i < steps; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * studentTPdf(i * h, df);
  }
  const area = (h / 3) * sum;
  const val = x > 0 ? 0.5 + area : 0.5 - area;
  return Math.max(0, Math.min(1, val));
}

/** Upper-tail Student's t critical value t_{alpha, df} such that P(T > t_crit) = alpha */
export function tCritical(alpha: number, df: number): number {
  if (df > 200) return zCritical(alpha);
  const target = 1 - alpha;
  let lo = 0;
  let hi = 25;
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (studentTCdf(mid, df) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Deterministic Mulberry32 PRNG */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller standard normal sample */
export function sampleNormal(rng: () => number, mean = 0, sd = 1): number {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * sd;
}

/** Draw one observation from a standardized (mean 0, sd 1) population shape */
export function samplePopulation(shape: PopulationShape, rng: () => number): number {
  switch (shape) {
    case 'gaussian':
      return sampleNormal(rng, 0, 1);
    case 'exponential': {
      // Exp(1) has mean=1, sd=1 => Exp(1) - 1 has mean=0, sd=1
      const u = Math.max(1e-9, 1 - rng());
      return -Math.log(u) - 1;
    }
    case 'bimodal': {
      // 50/50 mixture of N(-0.85, 0.527^2) and N(+0.85, 0.527^2) -> exact mean=0, var=1
      const sign = rng() < 0.5 ? -1 : 1;
      return sampleNormal(rng, sign * 0.85, Math.sqrt(1 - 0.85 * 0.85));
    }
    case 'uniform': {
      // Uniform[-sqrt(3), +sqrt(3)] has exact mean=0, var=1
      return (rng() * 2 - 1) * Math.sqrt(3);
    }
  }
}

/** Theoretical density of standardized (mean 0, sd 1) population shapes */
export function populationPdf(x: number, shape: PopulationShape): number {
  switch (shape) {
    case 'gaussian':
      return normalPdf(x, 0, 1);
    case 'exponential':
      return x >= -1 ? Math.exp(-(x + 1)) : 0;
    case 'bimodal': {
      const sd = Math.sqrt(1 - 0.85 * 0.85);
      return 0.5 * normalPdf(x, -0.85, sd) + 0.5 * normalPdf(x, 0.85, sd);
    }
    case 'uniform': {
      const limit = Math.sqrt(3);
      return Math.abs(x) <= limit ? 1 / (2 * limit) : 0;
    }
  }
}

/** Build discrete probability bar bins from a Normal distribution */
export function buildNormalBins(
  min: number,
  max: number,
  binCount: number,
  mean = 0,
  sd = 1
): BarBin[] {
  const width = (max - min) / binCount;
  const bins: BarBin[] = [];
  for (let i = 0; i < binCount; i++) {
    const x0 = min + i * width;
    const x1 = x0 + width;
    const mid = (x0 + x1) / 2;
    const prob = Math.max(0, normalCdf(x1, mean, sd) - normalCdf(x0, mean, sd));
    bins.push({
      index: i,
      x0,
      x1,
      mid,
      prob,
      density: prob / width,
    });
  }
  return bins;
}

/** Build discrete probability bar bins from a Student's t distribution */
export function buildStudentTBins(
  min: number,
  max: number,
  binCount: number,
  df: number
): BarBin[] {
  const width = (max - min) / binCount;
  const bins: BarBin[] = [];
  for (let i = 0; i < binCount; i++) {
    const x0 = min + i * width;
    const x1 = x0 + width;
    const mid = (x0 + x1) / 2;
    const prob = Math.max(0, studentTCdf(x1, df) - studentTCdf(x0, df));
    bins.push({
      index: i,
      x0,
      x1,
      mid,
      prob,
      density: prob / width,
    });
  }
  return bins;
}

/** Build empirical density bar bins from a set of observations */
export function buildEmpiricalBins(
  values: number[],
  min: number,
  max: number,
  binCount: number
): BarBin[] {
  const width = (max - min) / binCount;
  const counts = new Array<number>(binCount).fill(0);
  for (const v of values) {
    const idx = Math.floor((v - min) / width);
    if (idx >= 0 && idx < binCount) {
      counts[idx]++;
    }
  }
  const total = Math.max(1, values.length);
  return counts.map((count, i) => {
    const x0 = min + i * width;
    const x1 = x0 + width;
    const prob = count / total;
    return {
      index: i,
      x0,
      x1,
      mid: (x0 + x1) / 2,
      count,
      prob,
      density: prob / width,
    };
  });
}

/** Generate standardized sample-mean test statistics from a chosen population shape */
export function simulateSampleMeanStats(
  shape: PopulationShape,
  n: number,
  numTrials: number,
  seed: number,
  trueShiftSigma = 0
): number[] {
  const rng = createRng(seed);
  const stats: number[] = [];
  const sqrtN = Math.sqrt(n);
  for (let trial = 0; trial < numTrials; trial++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += samplePopulation(shape, rng) + trueShiftSigma;
    }
    const mean = sum / n;
    stats.push(mean * sqrtN);
  }
  return stats;
}

export interface TestEvaluation {
  lowerCrit: number | null;
  upperCrit: number | null;
  pValue: number;
  reject: boolean;
  alpha: number;
  beta: number;
  power: number;
}

/** Evaluate Case I / II / III test thresholds, p-value, Type-I, Type-II, and Power */
export function evaluateHypothesisTest(opts: {
  testCase: TestCase;
  alpha: number;
  observedT: number;
  /** Alternative mean of the test statistic T under Ha (delta_mu / (sigma / sqrt(n))) */
  haShiftT?: number;
  useTDist?: boolean;
  df?: number;
  /** Optional custom threshold override (used in Neyman-Pearson threshold sweep lesson) */
  customCutoff?: number;
}): TestEvaluation {
  const {
    testCase,
    alpha,
    observedT,
    haShiftT = 2.4,
    useTDist = false,
    df = 15,
    customCutoff,
  } = opts;

  const cdf = (x: number) => (useTDist ? studentTCdf(x, df) : normalCdf(x));
  const crit = (a: number) => (useTDist ? tCritical(a, df) : zCritical(a));

  let lowerCrit: number | null = null;
  let upperCrit: number | null = null;
  let actualAlpha = alpha;
  let pValue = 0;
  let reject = false;
  let beta = 0;

  if (testCase === 'case1') {
    upperCrit = customCutoff !== undefined ? customCutoff : crit(alpha);
    actualAlpha = 1 - cdf(upperCrit);
    pValue = 1 - cdf(observedT);
    reject = observedT > upperCrit;
    beta = normalCdf(upperCrit, haShiftT, 1);
  } else if (testCase === 'case2') {
    lowerCrit = customCutoff !== undefined ? -Math.abs(customCutoff) : -crit(alpha);
    actualAlpha = cdf(lowerCrit);
    pValue = cdf(observedT);
    reject = observedT < lowerCrit;
    beta = 1 - normalCdf(lowerCrit, -Math.abs(haShiftT), 1);
  } else {
    const c = customCutoff !== undefined ? Math.abs(customCutoff) : crit(alpha / 2);
    lowerCrit = -c;
    upperCrit = c;
    actualAlpha = 2 * (1 - cdf(c));
    pValue = 2 * (1 - cdf(Math.abs(observedT)));
    reject = observedT < lowerCrit || observedT > upperCrit;
    beta = normalCdf(upperCrit, haShiftT, 1) - normalCdf(lowerCrit, haShiftT, 1);
  }

  return {
    lowerCrit,
    upperCrit,
    pValue: Math.max(0, Math.min(1, pValue)),
    reject,
    alpha: Math.max(0, Math.min(1, actualAlpha)),
    beta: Math.max(0, Math.min(1, beta)),
    power: Math.max(0, Math.min(1, 1 - beta)),
  };
}

export function fmtNum(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(digits);
}

export function fmtPct(p: number, digits = 1): string {
  if (!Number.isFinite(p)) return '—';
  return `${(p * 100).toFixed(digits)}%`;
}
