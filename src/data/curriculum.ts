import type { PopulationShape, TestCase } from '../lib/stats';

export type VizMode =
  | 'noise-histogram'
  | 'standardize-bars'
  | 'dual-errors'
  | 'z-test-bars'
  | 'clt-sampling'
  | 't-vs-z-bars';

export type StepBadge =
  | 'Problem'
  | 'Intuition'
  | 'Framework'
  | 'Formula'
  | 'Trade-off'
  | 'Case I'
  | 'Case II'
  | 'Case III'
  | 'CLT'
  | 'Interactive'
  | 'Recap';

export interface VizConfig {
  mode: VizMode;
  testCase?: TestCase;
  alpha?: number;
  observedT?: number | null;
  haShiftT?: number;
  n?: number;
  sigma?: number;
  mu0?: number;
  noiseDrift?: number;
  customCutoff?: number;
  showHa?: boolean;
  showAlpha?: boolean;
  showBeta?: boolean;
  showPower?: boolean;
  showRejection?: boolean;
  showPValue?: boolean;
  showThreshold?: boolean;
  showStandardized?: boolean;
  showNormalOverlay?: boolean;
  sweepThreshold?: boolean;
  animateStream?: boolean;
  populationShape?: PopulationShape;
  allowCaseSwitch?: boolean;
  allowAlphaControls?: boolean;
  allowObservedSlider?: boolean;
  allowThresholdSlider?: boolean;
  allowSampleSizeSlider?: boolean;
  allowShiftSlider?: boolean;
  allowPopulationSwitch?: boolean;
  allowNoiseDriftSlider?: boolean;
  annotation?: string;
}

export interface LessonStep {
  id: string;
  shortLabel: string;
  badge: StepBadge;
  title: string;
  paragraphs: string[];
  formula?: {
    label: string;
    tex: string;
    note?: string;
  };
  callout?: {
    kind: 'watch' | 'idea' | 'try' | 'next';
    label: string;
    text: string;
  };
  recapItems?: string[];
  viz: VizConfig;
}

export interface Lesson {
  id: string;
  moduleId: string;
  moduleTitle: string;
  moduleIndex: string;
  lessonNumber: number;
  totalInModule: number;
  title: string;
  subtitle: string;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  slideRef: string;
  youWillLearn: string[];
  steps: LessonStep[];
}

export interface CourseModule {
  id: string;
  index: string;
  title: string;
  accent: 'green' | 'violet' | 'orange' | 'teal';
  lessons: Lesson[];
}

export const MODULES: CourseModule[] = [
  {
    id: 'foundations',
    index: '01',
    title: 'Foundations',
    accent: 'green',
    lessons: [
      {
        id: 'testing-hypotheses-noise',
        moduleId: 'foundations',
        moduleTitle: 'Foundations',
        moduleIndex: '01',
        lessonNumber: 1,
        totalInModule: 2,
        title: 'Testing Hypotheses & Noise',
        subtitle:
          'Verify whether an engineering claim matches observed data — before trusting your model.',
        duration: '8 min',
        level: 'Beginner',
        slideRef: 'ESE 5420 · Slides 1–6',
        youWillLearn: [
          'Why engineering assumptions must be tested with data',
          'Additive, zero-mean, Gaussian noise hypotheses',
          'Null (H₀) vs. Alternative (Hₐ) framing',
          'Why we "fail to reject H₀" instead of proving it',
          'The 3 shapes of parametric alternatives',
        ],
        steps: [
          {
            id: 'noise-1',
            shortLabel: 'Noise',
            badge: 'Problem',
            title: 'Every signal carries hidden noise',
            paragraphs: [
              'In engineering systems, we constantly make working guesses from physical laws or experience. A classic rule of thumb: sensor noise is modeled by adding a zero-mean Gaussian random variable to the clean signal.',
              'Watch 240 live noise readings stream into the histogram bars. Each bar counts how often residuals fall in that bin — our raw evidence before making any formal judgment.',
            ],
            formula: {
              label: 'SIGNAL + NOISE MODEL (SLIDE 3)',
              tex: '\\text{received\\_signal}(t) = \\text{original\\_signal}(t) + N(t)',
              note: 'Three testable claims: (1) additive, (2) zero-mean μ = 0, (3) Gaussian shape.',
            },
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'A single noisy measurement can look off-center by pure chance. You need the whole distribution of samples to test a claim.',
            },
            viz: {
              mode: 'noise-histogram',
              noiseDrift: 0,
              n: 240,
              showNormalOverlay: false,
              showRejection: false,
              animateStream: true,
              annotation: 'Empirical residual histogram · 240 sensor samples',
            },
          },
          {
            id: 'noise-2',
            shortLabel: 'Null H₀',
            badge: 'Framework',
            title: 'Start with a prior belief: H₀',
            paragraphs: [
              'Hypothesis testing formally distinguishes between probability distributions using random samples. We begin by pinning down the Null Hypothesis (H₀): the default status-quo claim assumed true until data contradicts it.',
              'For our sensor noise, H₀ claims the mean noise is exactly zero (μ = 0). The overlaid bell curve shows what unbiased Gaussian noise predicts across every bar.',
            ],
            formula: {
              label: 'NULL HYPOTHESIS (SLIDE 4)',
              tex: 'H_0 : \\mu = 0 \\quad (\\text{prior belief: zero-mean noise})',
            },
            callout: {
              kind: 'idea',
              label: 'Key idea',
              text: 'H₀ acts like the baseline benchmark. Every bar height on the graph is judged against what H₀ expects.',
            },
            viz: {
              mode: 'noise-histogram',
              noiseDrift: 0,
              n: 240,
              showNormalOverlay: true,
              showRejection: false,
              animateStream: false,
              annotation: 'Observed bars align tightly with H₀: N(0, 1)',
            },
          },
          {
            id: 'noise-3',
            shortLabel: 'Drift Hₐ',
            badge: 'Intuition',
            title: 'When reality contradicts H₀',
            paragraphs: [
              'Now suppose hardware drift injects a positive DC bias (+0.65σ) into the sensor. The entire bar distribution shifts right, pulling the sample mean away from zero.',
              'The Alternative Hypothesis (Hₐ) captures the contradicting claim — here, that the noise is no longer zero-mean (μ > 0). Notice how the observed bars separate from the dashed H₀ curve.',
            ],
            formula: {
              label: 'ALTERNATIVE HYPOTHESIS (SLIDE 4)',
              tex: 'H_a : \\mu > 0 \\quad (\\text{contradicts } H_0)',
            },
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Drag the Noise Bias slider below the chart to see how small drifts blur into noise while larger drifts pull the histogram clearly away from H₀.',
            },
            viz: {
              mode: 'noise-histogram',
              noiseDrift: 0.65,
              n: 240,
              showNormalOverlay: true,
              showRejection: true,
              allowNoiseDriftSlider: true,
              annotation: 'Shifted bars reveal systematic positive bias',
            },
          },
          {
            id: 'noise-4',
            shortLabel: 'Burden',
            badge: 'Framework',
            title: 'Two verdicts — never "H₀ is proven"',
            paragraphs: [
              'We reject H₀ in favor of Hₐ only when sample evidence strongly contradicts H₀. If the bars stay close enough to zero that chance could explain them, we continue treating H₀ as plausible.',
              'That is why hypothesis testing has exactly two conclusions: "Reject H₀" or "Fail to reject H₀." Absence of strong contradiction is not proof that H₀ is literally true.',
            ],
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'Think of a courtroom verdict: "Not guilty" means insufficient evidence to convict — not proof of innocence.',
            },
            viz: {
              mode: 'noise-histogram',
              noiseDrift: 0.12,
              n: 240,
              showNormalOverlay: true,
              showRejection: true,
              allowNoiseDriftSlider: true,
              annotation: 'Tiny 0.12σ shift: evidence too weak → Fail to reject H₀',
            },
          },
          {
            id: 'noise-5',
            shortLabel: '3 Shapes',
            badge: 'Formula',
            title: 'The parametric testing blueprint',
            paragraphs: [
              'Formally, we observe i.i.d. samples X₁, …, Xₙ drawn from a density f(x | θ) governed by an unknown parameter θ, and test a specific prior value H₀: θ = θ₀.',
              'Depending on the scientific question, the alternative Hₐ takes one of three forms: upper-tailed (θ > θ₀), lower-tailed (θ < θ₀), or two-sided (θ ≠ θ₀). Switch cases below to see which tail bars trigger rejection.',
            ],
            formula: {
              label: 'SIMPLEST FORM (SLIDE 6)',
              tex: 'X_1, \\dots, X_n \\stackrel{\\text{iid}}{\\sim} f(x \\mid \\theta), \\quad H_0: \\theta = \\theta_0',
              note: 'Case I: θ > θ₀   ·   Case II: θ < θ₀   ·   Case III: θ ≠ θ₀',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: null,
              showRejection: true,
              showThreshold: true,
              allowCaseSwitch: true,
              annotation: 'Switch Case I, II, III to inspect rejection tail bars',
            },
          },
          {
            id: 'noise-6',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'You now have the core vocabulary of statistical hypothesis testing from ESE 5420 Slides 1–6.',
            ],
            recapItems: [
              'A hypothesis is a testable claim about the data-generating distribution.',
              'H₀ is the prior belief assumed true until data strongly contradicts it.',
              'Hₐ is the competing assertion (one-sided > / < or two-sided ≠).',
              'Only two valid verdicts exist: "Reject H₀" or "Fail to reject H₀".',
              'Next: compressing n raw data points into one standardized test statistic T.',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Next lesson: The Test Statistic T(X₁,…,Xₙ) — how rescaling turns any mean test into N(0, 1).',
            },
            viz: {
              mode: 'noise-histogram',
              noiseDrift: 0.55,
              n: 240,
              showNormalOverlay: true,
              showRejection: true,
              annotation: 'From raw sensor noise bars to formal statistical decisions',
            },
          },
        ],
      },
      {
        id: 'test-statistic-standardization',
        moduleId: 'foundations',
        moduleTitle: 'Foundations',
        moduleIndex: '01',
        lessonNumber: 2,
        totalInModule: 2,
        title: 'The Test Statistic T(X₁,…,Xₙ)',
        subtitle:
          'Compress n noisy samples into one clean number on a universal standard normal ruler.',
        duration: '8 min',
        level: 'Beginner',
        slideRef: 'ESE 5420 · Slides 8–9, 16',
        youWillLearn: [
          'Why we reduce a dataset to a single scalar T(X₁,…,Xₙ)',
          'How sample size n narrows the bar distribution of X̄ by √n',
          'Standardizing X̄ into N(0, 1) under H₀',
          'Partitioning the T-axis into Acceptance and Rejection regions',
        ],
        steps: [
          {
            id: 'stat-1',
            shortLabel: 'Raw X̄',
            badge: 'Problem',
            title: 'Too many numbers — summarize with X̄',
            paragraphs: [
              'Suppose we draw n i.i.d. readings from N(μ, σ²) with known σ = 12 and want to test H₀: μ = 50. Looking at 100 individual points is noisy; the natural first summary is the sample mean T = X̄.',
              'Under H₀, X̄ itself varies from sample to sample, following N(μ₀, σ²/n). Here the bars show where X̄ lands across repeated experiments when n = 16.',
            ],
            formula: {
              label: 'STEP 1: INITIAL STATISTIC (SLIDE 16)',
              tex: '\\bar{X} = \\frac{1}{n}\\sum_{i=1}^n X_i \\;\\stackrel{H_0}{\\sim}\\; \\mathcal{N}\\!\\left(\\mu_0,\\, \\frac{\\sigma^2}{n}\\right)',
            },
            viz: {
              mode: 'standardize-bars',
              mu0: 50,
              sigma: 12,
              n: 16,
              showStandardized: false,
              showRejection: false,
              observedT: 1.9,
              annotation: 'Sampling distribution of raw X̄ when μ₀ = 50, σ = 12, n = 16',
            },
          },
          {
            id: 'stat-2',
            shortLabel: '√n Shrink',
            badge: 'Intuition',
            title: 'More samples make the bars taller and tighter',
            paragraphs: [
              'The spread of X̄ is σ / √n — called the standard error. Quadrupling n from 16 to 64 cuts the width of the bar distribution in half, concentrating probability mass tightly around μ₀ = 50.',
              'Drag the sample size slider below to watch the histogram bars squeeze inward around μ₀. A shift that looked invisible at n = 9 stands out unmistakably at n = 64.',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Slide n from 4 up to 100 and watch how rapidly σ/√n collapses around μ₀ = 50.',
            },
            viz: {
              mode: 'standardize-bars',
              mu0: 50,
              sigma: 12,
              n: 36,
              showStandardized: false,
              showRejection: false,
              allowSampleSizeSlider: true,
              observedT: 1.9,
              annotation: 'Slide n to watch standard error σ / √n shrink',
            },
          },
          {
            id: 'stat-3',
            shortLabel: 'Normalize',
            badge: 'Formula',
            title: 'Rescale onto one universal ruler: N(0, 1)',
            paragraphs: [
              'Every problem has different units — volts, milliseconds, dollars, and different n. Instead of rebuilding a new chart for every dataset, subtract μ₀ and divide by σ/√n.',
              'Watch the axis snap to zero with unit width! Under H₀, this normalized test statistic ALWAYS follows the exact same standard normal distribution N(0, 1).',
            ],
            formula: {
              label: 'NORMALIZED TEST STATISTIC (SLIDE 16)',
              tex: 'T(X_1,\\dots,X_n) = \\frac{\\bar{X} - \\mu_0}{\\sigma / \\sqrt{n}} \\;\\stackrel{H_0}{\\sim}\\; \\mathcal{N}(0, 1)',
              note: 'Measures how many standard errors X̄ sits away from the null claim μ₀.',
            },
            callout: {
              kind: 'idea',
              label: 'Key idea',
              text: 'T = +2.0 always means "our sample mean landed two standard errors above H₀" — regardless of units or sample size.',
            },
            viz: {
              mode: 'standardize-bars',
              mu0: 50,
              sigma: 12,
              n: 36,
              showStandardized: true,
              showRejection: false,
              allowSampleSizeSlider: true,
              observedT: 1.9,
              annotation: 'Standardized axis: centered at 0 with standard deviation 1',
            },
          },
          {
            id: 'stat-4',
            shortLabel: 'Regions',
            badge: 'Framework',
            title: 'Split the T-axis: Accept vs. Reject',
            paragraphs: [
              'Once we have T(X₁,…,Xₙ), Slide 8 partitions all possible outcomes of T into two disjoint zones: the Acceptance Region (where H₀ stays standing) and the Rejection Region (where evidence is extreme enough to reject H₀).',
              'Here, sage green bars form the acceptance zone and rust bars mark the rejection zone. Any observed T landing in the rust zone triggers Reject H₀.',
            ],
            formula: {
              label: 'NEYMAN–PEARSON TWO STEPS (SLIDE 9)',
              tex: '(1)\\;\\text{Design statistic } T(X_1,\\dots,X_n) \\qquad (2)\\;\\text{Pick acceptance / rejection regions}',
            },
            viz: {
              mode: 'standardize-bars',
              mu0: 50,
              sigma: 12,
              n: 36,
              showStandardized: true,
              showRejection: true,
              observedT: 2.1,
              allowObservedSlider: true,
              annotation: 'Drag Observed T across the cutoff to watch the decision flip',
            },
          },
          {
            id: 'stat-5',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'Standardizing X̄ turns every population-mean problem into one universal N(0, 1) bar graph.',
            ],
            recapItems: [
              'X̄ compresses n observations while shrinking variance by 1/n.',
              'Subtracting μ₀ and dividing by σ/√n yields T ~ N(0, 1) under H₀.',
              'The T-axis splits cleanly into an Acceptance Region and a Rejection Region.',
              'Next: what happens when our decision is wrong? Enter Type-I (α) and Type-II (β) errors.',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Module 02 · The Neyman–Pearson Paradigm: balancing Type-I and Type-II errors.',
            },
            viz: {
              mode: 'standardize-bars',
              mu0: 50,
              sigma: 12,
              n: 36,
              showStandardized: true,
              showRejection: true,
              observedT: 1.9,
              annotation: 'Universal N(0, 1) test statistic ready for Neyman–Pearson decisions',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'neyman-pearson',
    index: '02',
    title: 'Neyman–Pearson',
    accent: 'violet',
    lessons: [
      {
        id: 'type1-type2-errors',
        moduleId: 'neyman-pearson',
        moduleTitle: 'Neyman–Pearson',
        moduleIndex: '02',
        lessonNumber: 1,
        totalInModule: 2,
        title: 'Type-I (α) vs. Type-II (β) Errors',
        subtitle:
          'See why every decision threshold trades false alarms against missed detections.',
        duration: '10 min',
        level: 'Intermediate',
        slideRef: 'ESE 5420 · Slides 7–11',
        youWillLearn: [
          'The two ways a hypothesis test can make a mistake',
          'Exact probability definitions of α (Type-I) and β (Type-II)',
          'Statistical Power (1 − β) as the area caught past the threshold',
          'Why moving the threshold alone can never shrink both α and β',
          'How larger sample size n separates the H₀ and Hₐ bar distributions',
        ],
        steps: [
          {
            id: 'err-1',
            shortLabel: '2 Worlds',
            badge: 'Problem',
            title: 'Two possible realities, one noisy bar graph',
            paragraphs: [
              'When you collect data, you do not know which reality generated it: World H₀ (the sage bars centered at 0, no real effect) or World Hₐ (the violet bars shifted right, a real effect exists).',
              'Because the two bar histograms overlap in the middle, no single cutoff line can separate them with zero mistakes.',
            ],
            callout: {
              kind: 'idea',
              label: 'Key idea',
              text: 'Every hypothesis test operates inside this overlap zone between H₀ (null bars) and Hₐ (alternative bars).',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.5,
              showHa: true,
              showAlpha: false,
              showBeta: false,
              showPower: false,
              showThreshold: true,
              annotation: 'Overlapping distributions: H₀ (left) vs. Hₐ (right)',
            },
          },
          {
            id: 'err-2',
            shortLabel: 'Type-I α',
            badge: 'Framework',
            title: 'Type-I Error (α): the false alarm',
            paragraphs: [
              'A Type-I error happens when H₀ is actually true, yet random chance pushes T past the threshold into the rejection region — so we falsely reject H₀.',
              'The probability α is the exact sum of the rust-colored H₀ bars to the right of the cutoff line.',
            ],
            formula: {
              label: 'TYPE-I ERROR PROBABILITY (SLIDE 10)',
              tex: '\\alpha = \\Pr\\{\\text{reject } H_0 \\mid H_0 \\text{ is true}\\}',
            },
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'α is evaluated strictly under H₀ — it depends only on the null bars and where you place the threshold.',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.5,
              showHa: false,
              showAlpha: true,
              showBeta: false,
              showPower: false,
              showThreshold: true,
              annotation: 'Rust tail bars = α (5.0% false-alarm rate when c = 1.645)',
            },
          },
          {
            id: 'err-3',
            shortLabel: 'Type-II β',
            badge: 'Framework',
            title: 'Type-II Error (β): the missed detection',
            paragraphs: [
              'A Type-II error happens when H₀ is false (Hₐ is the real world), yet our sample lands to the left of the threshold — so we fail to reject H₀ and miss a genuine effect.',
              'On the bar graph, β is the exact sum of the warm-amber Hₐ bars sitting to the LEFT of the cutoff line.',
            ],
            formula: {
              label: 'TYPE-II ERROR PROBABILITY (SLIDE 10)',
              tex: '\\beta = \\Pr\\{\\text{fail to reject } H_0 \\mid H_0 \\text{ is false}\\}',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.5,
              showHa: true,
              showAlpha: true,
              showBeta: true,
              showPower: false,
              showThreshold: true,
              annotation: 'Amber Hₐ bars left of cutoff = β (missed detections)',
            },
          },
          {
            id: 'err-4',
            shortLabel: 'Power',
            badge: 'Intuition',
            title: 'Statistical Power (1 − β): catching real effects',
            paragraphs: [
              'Every Hₐ bar that clears the threshold is a true discovery — we reject H₀ when Hₐ really is true. That area is called Power = 1 − β.',
              'Now all four regions of the hypothesis testing decision matrix are visible simultaneously as colored bar areas.',
            ],
            formula: {
              label: 'STATISTICAL POWER',
              tex: '\\text{Power} = 1 - \\beta = \\Pr\\{\\text{reject } H_0 \\mid H_a \\text{ is true}\\}',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.5,
              showHa: true,
              showAlpha: true,
              showBeta: true,
              showPower: true,
              showThreshold: true,
              annotation: 'Violet Hₐ bars right of cutoff = Power (1 − β = 80.4%)',
            },
          },
          {
            id: 'err-5',
            shortLabel: 'Trade-off',
            badge: 'Trade-off',
            title: 'The α ↔ β seesaw: you cannot shrink both',
            paragraphs: [
              'Slide 11 highlights the fundamental tension: pushing the cutoff right shrinks α → 0, making false alarms vanish — but it immediately swells β → 1 because almost no Hₐ bars can clear the bar.',
              'Pushing the cutoff left shrinks β → 0, catching every true effect — but floods your test with false positives (α → 1). Watch the animated sweep oscillate between both extremes.',
            ],
            formula: {
              label: 'THE FUNDAMENTAL TRADE-OFF (SLIDE 11)',
              tex: '\\alpha \\downarrow 0 \\;\\Longrightarrow\\; \\beta \\uparrow 1 \\qquad\\text{and}\\qquad \\beta \\downarrow 0 \\;\\Longrightarrow\\; \\alpha \\uparrow 1',
            },
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'Press Space to pause the sweep at any threshold, or press R to replay the trade-off animation.',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.5,
              showHa: true,
              showAlpha: true,
              showBeta: true,
              showPower: true,
              showThreshold: true,
              sweepThreshold: true,
              annotation: 'Live threshold sweep: watch α (rust) and β (amber) trade off',
            },
          },
          {
            id: 'err-6',
            shortLabel: 'Escape',
            badge: 'Interactive',
            title: 'Experiment: the only way to beat the trade-off',
            paragraphs: [
              'If sliding the threshold c only trades α for β, how do data scientists improve BOTH? Increase the signal separation Δ = (μ₁ − μ₀) / (σ/√n) by collecting a larger sample size n.',
              'Use the live sliders below! First drag the Threshold c and watch α and β fight each other. Then raise the Separation slider (more data n) and watch the Hₐ bars pull cleanly away — slashing β without touching α!',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Lock Threshold c at 1.65 (α = 5%) and increase Separation from 1.5 to 3.5 — Power jumps from 44% to 97%!',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.5,
              showHa: true,
              showAlpha: true,
              showBeta: true,
              showPower: true,
              showThreshold: true,
              allowThresholdSlider: true,
              allowShiftSlider: true,
              annotation: 'Interactive: adjust Threshold c and Separation Δ = (μ₁−μ₀)/(σ/√n)',
            },
          },
          {
            id: 'err-7',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'Every hypothesis test balances two asymmetric error probabilities defined directly by areas of bar histograms.',
            ],
            recapItems: [
              'Type-I error α = Pr(reject H₀ | H₀ true) — rust tail of H₀.',
              'Type-II error β = Pr(fail to reject H₀ | H₀ false) — amber body of Hₐ.',
              'Power = 1 − β — violet tail of Hₐ correctly detected.',
              'For fixed sample size n, lowering α strictly raises β.',
              'Increasing n separates H₀ and Hₐ, reducing β at the same α.',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Next lesson: Significance Level (α₀) — how Neyman–Pearson locks α first to solve the trade-off.',
            },
            viz: {
              mode: 'dual-errors',
              customCutoff: 1.645,
              haShiftT: 2.8,
              showHa: true,
              showAlpha: true,
              showBeta: true,
              showPower: true,
              showThreshold: true,
              annotation: 'Balanced error budget: α = 5.0%, β = 12.4%, Power = 87.6%',
            },
          },
        ],
      },
      {
        id: 'significance-level',
        moduleId: 'neyman-pearson',
        moduleTitle: 'Neyman–Pearson',
        moduleIndex: '02',
        lessonNumber: 2,
        totalInModule: 2,
        title: 'Significance Level (α₀)',
        subtitle:
          'Cap your Type-I false-alarm budget first, then let the cutoff fall out automatically.',
        duration: '8 min',
        level: 'Intermediate',
        slideRef: 'ESE 5420 · Slides 12–13',
        youWillLearn: [
          'Why Neyman–Pearson fixes α ≤ α₀ instead of optimizing both at once',
          'How α₀ = 0.10, 0.05, 0.01 map directly to critical quantiles z_α₀',
          'How the p-value compares visually against the α₀ rejection bars',
          'Why α₀ must be chosen before peeking at the data',
        ],
        steps: [
          {
            id: 'sig-1',
            shortLabel: 'Cap α₀',
            badge: 'Framework',
            title: 'Break the deadlock: cap Type-I error at α₀',
            paragraphs: [
              'Because α and β cannot both be driven to zero at once, the Neyman–Pearson paradigm sets an explicit rule (Slides 12–13): pick the maximum false-alarm rate α₀ you can tolerate — typically α₀ = 0.05 — and among all tests with α ≤ α₀, minimize β.',
              'On the standard normal bar graph, that rule pins the rejection boundary to the exact quantile z_α₀ where the right-tail rust bars sum to α₀.',
            ],
            formula: {
              label: 'SIGNIFICANCE LEVEL CONSTRAINT (SLIDES 12–13)',
              tex: '\\alpha = \\Pr\\{\\text{Type-I error}\\} \\le \\alpha_0 \\quad\\Longrightarrow\\quad \\Pr\\{\\mathcal{N}(0,1) > z_{\\alpha_0}\\} = \\alpha_0',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: null,
              showRejection: true,
              showThreshold: true,
              annotation: 'At α₀ = 0.05 (right-tailed), rust bars sum to 5.0% → z₀.₀₅ = 1.645',
            },
          },
          {
            id: 'sig-2',
            shortLabel: 'Quantiles',
            badge: 'Interactive',
            title: 'Stricter α₀ pushes the bar threshold outward',
            paragraphs: [
              'Want fewer false alarms? Tightening α₀ from 0.10 to 0.01 trims away rust bars from the right tail, forcing the critical value z_α₀ further out from 1.28 to 2.33.',
              'Click the α₀ preset buttons below (0.10, 0.05, 0.01, 0.001) and watch the shaded tail bars retract and z_α₀ jump outward.',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Compare α₀ = 0.05 (z = 1.645) vs. α₀ = 0.01 (z = 2.326). At 0.01 you demand dramatically stronger sample evidence before rejecting H₀.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: null,
              showRejection: true,
              showThreshold: true,
              allowAlphaControls: true,
              annotation: 'Click α₀ presets to watch tail bars and z_α₀ update live',
            },
          },
          {
            id: 'sig-3',
            shortLabel: 'p-Value',
            badge: 'Intuition',
            title: 'Observed T & the p-value as a bar area',
            paragraphs: [
              'Suppose your sample produces an observed statistic T = 2.15. Its p-value is simply the sum of bars at least as extreme as your sample under H₀ — here Pr(Z ≥ 2.15) = 0.0158 (1.6%).',
              'Because the p-value tail bars fit completely INSIDE the 5% α₀ rejection bars (0.0158 < 0.05), T = 2.15 crosses z₀.₀₅ = 1.645 and rejects H₀!',
            ],
            formula: {
              label: 'EQUIVALENT REJECTION RULES',
              tex: 'T_{\\text{obs}} > z_{\\alpha_0} \\quad\\Longleftrightarrow\\quad p\\text{-value} < \\alpha_0',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: 2.15,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              allowObservedSlider: true,
              allowAlphaControls: true,
              annotation: 'Drag Observed T to see p-value bars shrink below α₀ when rejecting',
            },
          },
          {
            id: 'sig-4',
            shortLabel: 'Pitfall',
            badge: 'Problem',
            title: 'Never pick α₀ after seeing the data',
            paragraphs: [
              'Notice what happens if your sample lands at T = 1.45 (p = 0.0735). Under a pre-committed α₀ = 0.05, you fail to reject H₀. If someone opportunistically loosens α₀ to 0.10 after peeking, the true false-alarm guarantee collapses.',
              'Always lock Step 1 (statistic T) and Step 2 (α₀ and rejection region) BEFORE computing T on real data.',
            ],
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'Changing α₀ after computing T ("p-hacking") breaks the Neyman–Pearson Type-I guarantee.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: 1.45,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              allowAlphaControls: true,
              annotation: 'T = 1.45 (p = 7.4%): inside acceptance region at α₀ = 0.05',
            },
          },
          {
            id: 'sig-5',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'Fixing α₀ turns Neyman–Pearson into a crisp, repeatable decision algorithm.',
            ],
            recapItems: [
              'Step 1: Design an appropriate test statistic T(X₁,…,Xₙ).',
              'Step 2: Choose acceptance/rejection regions so Pr(Type-I error) ≤ α₀.',
              'Smaller α₀ → stricter threshold z_α₀ → fewer false alarms, higher β.',
              'Rejecting via T > z_α₀ is mathematically identical to p-value < α₀.',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Module 03 · Testing the Population Mean for Gaussian Data (Cases I, II, and III).',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: 1.95,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              annotation: 'Neyman–Pearson framework complete — ready for Cases I, II & III',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'gaussian-mean',
    index: '03',
    title: 'Gaussian Mean',
    accent: 'orange',
    lessons: [
      {
        id: 'gaussian-one-sided',
        moduleId: 'gaussian-mean',
        moduleTitle: 'Gaussian Mean',
        moduleIndex: '03',
        lessonNumber: 1,
        totalInModule: 2,
        title: 'One-Sided Tests: Case I & Case II',
        subtitle:
          'Exact acceptance and rejection bar regions for right-tailed (μ > μ₀) and left-tailed (μ < μ₀) Gaussian tests.',
        duration: '10 min',
        level: 'Intermediate',
        slideRef: 'ESE 5420 · Slides 14–19',
        youWillLearn: [
          'Exact Gaussian setup: X₁,…,Xₙ iid ~ N(μ, σ²) with μ unknown, σ known',
          'Case I right-tailed derivation: reject when T > z_α₀',
          'Case II left-tailed symmetry: reject when T < −z_α₀',
          'Why negative extreme values fail to reject a right-tailed test',
        ],
        steps: [
          {
            id: 'g1-1',
            shortLabel: 'Setup',
            badge: 'Framework',
            title: 'Gaussian data with known σ²',
            paragraphs: [
              'Slides 14–15 introduce the canonical test for a population mean: X₁, …, Xₙ are i.i.d. N(μ, σ²) where the mean μ is unknown, the variance σ² is known, and our null hypothesis is H₀: μ = μ₀.',
              'Under H₀, our normalized test statistic T = (X̄ − μ₀) / (σ/√n) has an EXACT N(0, 1) distribution — even for small n!',
            ],
            formula: {
              label: 'GAUSSIAN SETTING & TEST STATISTIC (SLIDES 15–16)',
              tex: 'X_1,\\dots,X_n \\stackrel{\\text{iid}}{\\sim} \\mathcal{N}(\\mu, \\sigma^2) \\;\\Longrightarrow\\; T = \\frac{\\bar{X} - \\mu_0}{\\sigma / \\sqrt{n}} \\stackrel{H_0}{\\sim} \\mathcal{N}(0, 1)',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: null,
              showRejection: false,
              showThreshold: false,
              annotation: 'Exact null distribution T ~ N(0, 1) for Gaussian samples',
            },
          },
          {
            id: 'g1-2',
            shortLabel: 'Case I',
            badge: 'Case I',
            title: 'Case I (Right-Tailed): Hₐ: μ > μ₀',
            paragraphs: [
              'When Hₐ claims the true mean is STRICTLY GREATER than μ₀, only unusually large positive values of X̄ (and therefore T) count as evidence against H₀.',
              'Setting Pr(N(0, 1) > threshold) = α₀ locks the boundary at +z_α₀ (Slides 17–18). For α₀ = 0.05, reject H₀ whenever T > 1.645.',
            ],
            formula: {
              label: 'CASE I DECISION RULE (SLIDE 18)',
              tex: 'T(X_1,\\dots,X_n) \\;\\underset{\\text{reject } H_0}{\\overset{\\text{accept } H_0}{\\lessgtr}}\\; z_{\\alpha_0}',
              note: 'Slide 17 intuition: T = +0.1 is near 0 (accept); T = +100 is far right (reject).',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: 2.25,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              annotation: 'Case I: Right-tail bars above z₀.₀₅ = +1.645 trigger rejection',
            },
          },
          {
            id: 'g1-3',
            shortLabel: 'Case I Test',
            badge: 'Interactive',
            title: 'Explore Case I: drag T across +z_α₀',
            paragraphs: [
              'Drag the Observed T slider below. Notice something subtle: even if T = −2.80 (far to the left), Case I FAILS to reject H₀ because −2.80 does not support μ > μ₀!',
              'Every single unit of your α₀ error budget is invested exclusively in the right tail.',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Move T to +1.60 (Fail to reject), +1.70 (Reject), and −2.50 (Fail to reject!) to feel the one-sided boundary.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: 1.4,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              allowObservedSlider: true,
              allowAlphaControls: true,
              annotation: 'Interactive Case I: rejection occurs strictly for T > +z_α₀',
            },
          },
          {
            id: 'g1-4',
            shortLabel: 'Case II',
            badge: 'Case II',
            title: 'Case II (Left-Tailed): Hₐ: μ < μ₀',
            paragraphs: [
              'Now flip the question (Slide 19): H₀: μ = μ₀ versus Hₐ: μ < μ₀. Evidence against H₀ now points to the LEFT — large negative values of T like −2.4 or Slide 19’s extreme −100.',
              'By symmetry of the standard normal bar distribution, the threshold mirrors directly across zero to −z_α₀. Reject H₀ when T < −z_α₀; accept when T > −z_α₀.',
            ],
            formula: {
              label: 'CASE II DECISION RULE (SLIDE 19)',
              tex: 'T(X_1,\\dots,X_n) \\;\\underset{\\text{reject } H_0}{\\overset{\\text{accept } H_0}{\\gtrless}}\\; -z_{\\alpha_0}',
              note: 'For α₀ = 0.05, threshold is −z₀.₀₅ = −1.645.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case2',
              alpha: 0.05,
              observedT: -2.15,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              annotation: 'Case II: Left-tail bars below −z₀.₀₅ = −1.645 trigger rejection',
            },
          },
          {
            id: 'g1-5',
            shortLabel: 'Compare',
            badge: 'Interactive',
            title: 'Flip Case I ↔ Case II live',
            paragraphs: [
              'Toggle between Case I (μ > μ₀) and Case II (μ < μ₀) below and watch the rust rejection bars smoothly mirror from the right tail to the left tail while total Type-I area stays locked at α₀.',
            ],
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'Choosing right vs. left tail depends on the directional scientific claim BEFORE you inspect the data.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case2',
              alpha: 0.05,
              observedT: -1.85,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              allowCaseSwitch: true,
              allowObservedSlider: true,
              allowAlphaControls: true,
              annotation: 'Toggle Case I / Case II and slide T to compare decisions',
            },
          },
          {
            id: 'g1-6',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'One-sided Gaussian tests put 100% of the significance budget α₀ into a single direction.',
            ],
            recapItems: [
              'Same test statistic for both: T = (X̄ − μ₀) / (σ/√n) ~ N(0, 1) under H₀.',
              'Case I (Hₐ: μ > μ₀): reject when T > +z_α₀.',
              'Case II (Hₐ: μ < μ₀): reject when T < −z_α₀.',
              'Next: what if deviations in EITHER direction matter? Enter Case III.',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Next lesson: Two-Sided Test (Case III) — splitting α₀ into α₀/2 in each tail.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case1',
              alpha: 0.05,
              observedT: 2.0,
              showRejection: true,
              showThreshold: true,
              annotation: 'One-sided tests complete — next up: splitting the tail for Case III',
            },
          },
        ],
      },
      {
        id: 'gaussian-two-sided',
        moduleId: 'gaussian-mean',
        moduleTitle: 'Gaussian Mean',
        moduleIndex: '03',
        lessonNumber: 2,
        totalInModule: 2,
        title: 'Two-Sided Test: Case III',
        subtitle:
          'Detect deviations in either direction by splitting α₀ into two symmetric tails of α₀/2.',
        duration: '9 min',
        level: 'Intermediate',
        slideRef: 'ESE 5420 · Slides 20–21',
        youWillLearn: [
          'Two-sided setup: H₀: μ = μ₀ vs. Hₐ: μ ≠ μ₀',
          'Why the rejection probability splits into α₀/2 on each tail',
          'Why the cutoff widens from 1.645 to ±1.96 at α₀ = 0.05',
          'The "borderline T = 1.80" paradox: one-sided vs. two-sided verdicts',
        ],
        steps: [
          {
            id: 'g3-1',
            shortLabel: 'Either Way',
            badge: 'Case III',
            title: 'Case III: Hₐ: μ ≠ μ₀ watches both tails',
            paragraphs: [
              'Often you care whether a new process changes the mean in EITHER direction — too high OR too low (Slide 20). Values near zero like −0.2 or +0.1 support H₀, while extreme values on EITHER side like −100 or +100 reject H₀.',
              'The acceptance region becomes a centered interval [−threshold, +threshold], flanked by two symmetric rust rejection zones.',
            ],
            formula: {
              label: 'CASE III HYPOTHESES (SLIDE 20)',
              tex: 'H_0: \\mu = \\mu_0 \\qquad\\text{vs.}\\qquad H_a: \\mu \\neq \\mu_0',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case3',
              alpha: 0.05,
              observedT: 0.15,
              showRejection: true,
              showThreshold: true,
              annotation: 'Case III: Centered acceptance band flanked by two rejection tails',
            },
          },
          {
            id: 'g3-2',
            shortLabel: 'Split α₀/2',
            badge: 'Formula',
            title: 'Why the threshold widens to ±z_{α₀/2}',
            paragraphs: [
              'Slide 21 derives the exact boundary: total Type-I error α₀ equals Pr(Z ≥ c) + Pr(Z ≤ −c). Because N(0, 1) is symmetric, EACH tail gets exactly half the budget: α₀/2.',
              'At α₀ = 0.05, each rust tail holds 2.5% of the bar mass — pushing the cutoff outward from 1.645 to ±1.96!',
            ],
            formula: {
              label: 'TWO-SIDED DERIVATION (SLIDE 21)',
              tex: '\\alpha_0 = \\Pr\\{|\\mathcal{N}(0,1)| \\ge c\\} = 2\\Pr\\{\\mathcal{N}(0,1) \\ge c\\} \\;\\Longrightarrow\\; c = z_{\\alpha_0 / 2}',
              note: 'Accept H₀ if T ∈ [−z_{α₀/2}, +z_{α₀/2}]; reject H₀ otherwise.',
            },
            callout: {
              kind: 'idea',
              label: 'Key idea',
              text: 'Two-sided protection isn’t free: splitting α₀ across two tails makes each individual tail stricter (2.5% instead of 5%).',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case3',
              alpha: 0.05,
              observedT: null,
              showRejection: true,
              showThreshold: true,
              allowAlphaControls: true,
              annotation: '2.5% left tail + 2.5% right tail = 5.0% total → ±1.96',
            },
          },
          {
            id: 'g3-3',
            shortLabel: 'T = 1.80',
            badge: 'Problem',
            title: 'The T = 1.80 borderline surprise',
            paragraphs: [
              'Look at an observed statistic of T = 1.80 at α₀ = 0.05. Under a one-sided Case I test (cutoff +1.645), T = 1.80 REJECTS H₀ (p = 0.036).',
              'Under a two-sided Case III test (cutoff ±1.96), the exact same T = 1.80 lands INSIDE the green acceptance bars and FAILS TO REJECT H₀ (two-sided p = 0.072)! Toggle Case I vs. Case III below to see it flip live.',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Keep T = 1.80 and click between Case I and Case III below — watch the decision badge flip from REJECT to FAIL TO REJECT.',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case3',
              alpha: 0.05,
              observedT: 1.8,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              allowCaseSwitch: true,
              allowObservedSlider: true,
              annotation: 'T = 1.80: Rejects in Case I (1.645), Fails to Reject in Case III (1.96)!',
            },
          },
          {
            id: 'g3-4',
            shortLabel: '2-Tail p',
            badge: 'Intuition',
            title: 'Two-sided p-value doubles the tail bars',
            paragraphs: [
              'For Case III, "at least as extreme as T" means values beyond +|T| on the right AND below −|T| on the left. That is why the two-sided p-value equals 2 · Pr(Z ≥ |T|).',
              'Drag T below to either positive or negative extremes — both symmetric p-value bar tails light up together.',
            ],
            formula: {
              label: 'TWO-SIDED P-VALUE',
              tex: 'p = \\Pr\\{|Z| \\ge |T_{\\text{obs}}|\\} = 2\\bigl(1 - \\Phi(|T_{\\text{obs}}|)\\bigr)',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case3',
              alpha: 0.05,
              observedT: -2.2,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              allowObservedSlider: true,
              allowAlphaControls: true,
              annotation: 'T = −2.20 → symmetric two-tail p-value = 2.8% < 5% (Reject H₀)',
            },
          },
          {
            id: 'g3-5',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'Case III is the workhorse default in data science whenever surprises in either direction matter.',
            ],
            recapItems: [
              'Case III tests H₀: μ = μ₀ against Hₐ: μ ≠ μ₀.',
              'Acceptance interval is [−z_{α₀/2}, +z_{α₀/2}] (e.g. [−1.96, +1.96] at α₀ = 0.05).',
              'Each tail carries α₀/2 probability mass.',
              'Next: what if your underlying data is NOT Gaussian — or σ is unknown?',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Module 04 · Non-Gaussian Data (Large-Sample CLT) & Unknown Variance (σ̂).',
            },
            viz: {
              mode: 'z-test-bars',
              testCase: 'case3',
              alpha: 0.05,
              observedT: 2.15,
              showRejection: true,
              showThreshold: true,
              showPValue: true,
              annotation: 'All 3 Gaussian Mean cases mastered — moving to Non-Gaussian & CLT',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'non-gaussian',
    index: '04',
    title: 'Non-Gaussian & σ̂',
    accent: 'teal',
    lessons: [
      {
        id: 'clt-large-sample',
        moduleId: 'non-gaussian',
        moduleTitle: 'Non-Gaussian & σ̂',
        moduleIndex: '04',
        lessonNumber: 1,
        totalInModule: 2,
        title: 'Non-Gaussian Data & Large-Sample CLT',
        subtitle:
          'Watch wildly skewed populations morph into clean Gaussian bars as sample size n grows.',
        duration: '10 min',
        level: 'Intermediate',
        slideRef: 'ESE 5420 · Slides 22–24',
        youWillLearn: [
          'Why real-world data (latencies, clicks, durations) is rarely Gaussian',
          'How the Central Limit Theorem Gaussianizes X̄ at large n',
          'Visual proof: Exponential, Bimodal, and Uniform bars converging to N(0, 1)',
          'Why Cases I, II, and III transfer verbatim to large non-Gaussian samples',
        ],
        steps: [
          {
            id: 'clt-1',
            shortLabel: 'Skewed',
            badge: 'Problem',
            title: 'Real data is rarely a tidy bell curve',
            paragraphs: [
              'Slides 22–23 drop the Gaussian assumption: X₁, …, Xₙ are drawn i.i.d. from ANY distribution with unknown mean μ and known variance σ² — for instance, right-skewed server latencies or bimodal user engagement.',
              'At n = 1, the histogram bars of our standardized Exponential data look wildly lopsided — nothing like N(0, 1). Using a Z-cutoff here would severely miscalculate α!',
            ],
            formula: {
              label: 'NON-GAUSSIAN SETTING (SLIDE 23)',
              tex: 'X_1,\\dots,X_n \\stackrel{\\text{iid}}{\\sim} \\text{Distribution}(\\text{mean}=\\mu,\\; \\text{variance}=\\sigma^2)',
            },
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'Compare the empirical bars at n = 1 against the dashed N(0, 1) bell curve — huge mismatch in both tails!',
            },
            viz: {
              mode: 'clt-sampling',
              populationShape: 'exponential',
              n: 1,
              alpha: 0.05,
              testCase: 'case1',
              showNormalOverlay: true,
              showRejection: false,
              annotation: 'n = 1 · Raw Exponential population bars vs. dashed N(0, 1)',
            },
          },
          {
            id: 'clt-2',
            shortLabel: 'n = 5',
            badge: 'CLT',
            title: 'Average just 5 samples — skew starts melting',
            paragraphs: [
              'Now instead of plotting raw Xᵢ, we compute the sample mean X̄ across n = 5 draws, standardize it into T = (X̄ − μ₀)/(σ/√n), and plot 600 simulated trials as histogram bars.',
              'Already at n = 5, the sharp left cliff rounds off and the bars begin clustering around zero, though a noticeable right skew still remains.',
            ],
            viz: {
              mode: 'clt-sampling',
              populationShape: 'exponential',
              n: 5,
              alpha: 0.05,
              testCase: 'case1',
              showNormalOverlay: true,
              showRejection: false,
              annotation: 'n = 5 · Skewness drops fast as averaging cancels extremes',
            },
          },
          {
            id: 'clt-3',
            shortLabel: 'n = 30',
            badge: 'CLT',
            title: 'The Central Limit Theorem magic at large n',
            paragraphs: [
              'Slide 23 states the key insight: with large samples (typically n ≥ 30), the sample mean behaves like a Gaussian random variable regardless of the underlying distribution shape!',
              'At n = 35, the empirical sampling bars hug the dashed N(0, 1) curve tightly — even though every single raw data point came from a skewed Exponential distribution.',
            ],
            formula: {
              label: 'CENTRAL LIMIT THEOREM (SLIDE 23)',
              tex: '\\bar{X} = \\frac{X_1 + \\dots + X_n}{n} \\;\\stackrel{\\text{CLT}}{\\approx}\\; \\mathcal{N}\\!\\left(\\mu,\\, \\frac{\\sigma^2}{n}\\right)',
            },
            callout: {
              kind: 'idea',
              label: 'Key idea',
              text: 'CLT lets us reuse the EXACT same test statistic T and Case I / II / III thresholds z_α₀ and ±z_{α₀/2} (Slide 24)!',
            },
            viz: {
              mode: 'clt-sampling',
              populationShape: 'exponential',
              n: 35,
              alpha: 0.05,
              testCase: 'case1',
              showNormalOverlay: true,
              showRejection: true,
              annotation: 'n = 35 · Empirical bars lock onto N(0, 1) → Z-test rejection works!',
            },
          },
          {
            id: 'clt-4',
            shortLabel: 'Try Shapes',
            badge: 'Interactive',
            title: 'Test CLT on Bimodal, Uniform & Exponential',
            paragraphs: [
              'Does CLT really work for ANY finite-variance shape? Try switching the source population between Exponential (skewed), Bimodal (two peaks!), and Uniform (flat box), then sweep n from 1 to 60.',
              'Watch the empirical tail false-positive rate converge straight to the target α₀ = 5.0%!',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Pick Bimodal at n = 1 (two separate humps!), then slide n to 30 — watch the twin peaks fuse into one smooth Gaussian bell.',
            },
            viz: {
              mode: 'clt-sampling',
              populationShape: 'bimodal',
              n: 2,
              alpha: 0.05,
              testCase: 'case3',
              showNormalOverlay: true,
              showRejection: true,
              allowPopulationSwitch: true,
              allowSampleSizeSlider: true,
              allowCaseSwitch: true,
              annotation: 'Interactive CLT lab: switch population shape and grow n',
            },
          },
          {
            id: 'clt-5',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Recap',
            paragraphs: [
              'The Central Limit Theorem extends our Gaussian machinery to almost all real-world large-sample datasets.',
            ],
            recapItems: [
              'Individual observations need NOT be Gaussian if sample size n is large.',
              'By CLT, T = (X̄ − μ₀) / (σ/√n) ≈ N(0, 1) under H₀.',
              'All three rejection rules (z_α₀, −z_α₀, ±z_{α₀/2}) carry over directly (Slide 24).',
              'Final piece: what when σ itself is unknown? Replace σ with sample σ̂!',
            ],
            callout: {
              kind: 'next',
              label: 'Coming up',
              text: 'Final lesson: Unknown Variance (σ̂) — Slide 25 and how Student’s t accounts for extra uncertainty.',
            },
            viz: {
              mode: 'clt-sampling',
              populationShape: 'exponential',
              n: 40,
              alpha: 0.05,
              testCase: 'case3',
              showNormalOverlay: true,
              showRejection: true,
              annotation: 'CLT verified across skewed, uniform, and bimodal data',
            },
          },
        ],
      },
      {
        id: 'unknown-variance-t',
        moduleId: 'non-gaussian',
        moduleTitle: 'Non-Gaussian & σ̂',
        moduleIndex: '04',
        lessonNumber: 2,
        totalInModule: 2,
        title: 'Unknown Variance (σ̂) & Student-t',
        subtitle:
          'When σ is unknown, estimate it with σ̂ — and see why small samples need heavier tail bars.',
        duration: '9 min',
        level: 'Advanced',
        slideRef: 'ESE 5420 · Slide 25',
        youWillLearn: [
          'The unbiased sample standard deviation estimator σ̂ (with n − 1)',
          'Plugging σ̂ into the test statistic T(X₁,…,Xₙ)',
          'Why estimating σ adds tail uncertainty (Student-t vs. N(0,1) bars)',
          'Why σ̂ + Z-thresholds work seamlessly for large n (Slutsky’s theorem)',
        ],
        steps: [
          {
            id: 'unk-1',
            shortLabel: 'Plug-in σ̂',
            badge: 'Problem',
            title: 'In practice, σ is almost never known',
            paragraphs: [
              'Slides 15–24 assumed we magically knew the true population standard deviation σ. Slide 25 asks the crucial real-world question: what when variance is unknown?',
              'We estimate σ directly from the sample using the unbiased sample standard deviation σ̂ (dividing by n − 1), and substitute σ̂ into the denominator of T.',
            ],
            formula: {
              label: 'SAMPLE STD DEV & PLUG-IN STATISTIC (SLIDE 25)',
              tex: '\\hat{\\sigma} = \\sqrt{\\frac{1}{n-1}\\sum_{i=1}^n (X_i - \\bar{X})^2}, \\qquad T = \\frac{\\bar{X} - \\mu_0}{\\hat{\\sigma} / \\sqrt{n}}',
            },
            viz: {
              mode: 't-vs-z-bars',
              n: 6,
              alpha: 0.05,
              testCase: 'case3',
              showRejection: false,
              annotation: 'Comparing Student-t (df = 5) bars against N(0, 1) outlines',
            },
          },
          {
            id: 'unk-2',
            shortLabel: 'Fat Tails',
            badge: 'Intuition',
            title: 'Extra uncertainty fattens the tail bars',
            paragraphs: [
              'Because σ̂ itself fluctuates randomly from sample to sample (sometimes underestimating σ when n is small), T produces extreme values more often than N(0, 1).',
              'Look at the bar graph at n = 6 (df = 5): the Student-t bars are shorter at the peak and noticeably FATTER in both tails. That pushes the two-sided α₀ = 0.05 cutoff from ±1.96 out to ±2.57!',
            ],
            callout: {
              kind: 'watch',
              label: 'Watch out',
              text: 'Using ±1.96 when n = 6 and σ is estimated inflates your actual Type-I error from 5% to nearly 10.7%!',
            },
            viz: {
              mode: 't-vs-z-bars',
              n: 6,
              alpha: 0.05,
              testCase: 'case3',
              showRejection: true,
              annotation: 'At n = 6: t-cutoff (±2.57) sits far outside Z-cutoff (±1.96)',
            },
          },
          {
            id: 'unk-3',
            shortLabel: 'Converge',
            badge: 'Interactive',
            title: 'Grow n: watch Student-t merge into N(0, 1)',
            paragraphs: [
              'As sample size n grows, σ̂ locks tightly onto the true σ (consistency + Slutsky’s theorem). By n ≥ 30–50, the Student-t bars become virtually indistinguishable from N(0, 1)!',
              'Drag the Sample Size n slider from 4 to 80 below and watch the violet t-cutoff glide inward until it merges right onto the dashed Z-cutoff.',
            ],
            callout: {
              kind: 'try',
              label: 'Try it',
              text: 'Slide n from 4 → 10 → 30 → 60 and watch the gap between t_{α₀/2} and z_{α₀/2} collapse to near zero.',
            },
            viz: {
              mode: 't-vs-z-bars',
              n: 12,
              alpha: 0.05,
              testCase: 'case3',
              showRejection: true,
              allowSampleSizeSlider: true,
              allowCaseSwitch: true,
              allowAlphaControls: true,
              annotation: 'Slide n to watch Student-t tail bars converge onto N(0, 1)',
            },
          },
          {
            id: 'unk-4',
            shortLabel: 'Recap',
            badge: 'Recap',
            title: 'Week 6 Complete — Full Testing Toolkit',
            paragraphs: [
              'You have completed all 4 modules of ESE 5420 Week 6: Hypothesis Testing!',
            ],
            recapItems: [
              'Unknown σ → replace σ with unbiased sample standard deviation σ̂ (Slide 25).',
              'Small Gaussian samples with unknown σ follow Student-t with df = n − 1 (heavier tails, wider cutoffs).',
              'Large samples (n ≥ 30): CLT + σ̂ → standard normal Z thresholds apply accurately even for non-Gaussian data.',
              'Jump into the Graph Lab tab above to run your own live Monte Carlo bar-graph experiments!',
            ],
            callout: {
              kind: 'next',
              label: 'Next step',
              text: 'Open Graph Lab in the top bar for a full interactive simulator, or Build Guide to see how these bar graphs were engineered.',
            },
            viz: {
              mode: 't-vs-z-bars',
              n: 45,
              alpha: 0.05,
              testCase: 'case3',
              showRejection: true,
              annotation: 'At n = 45: t-cutoff (±2.02) ≈ Z-cutoff (±1.96) — ready for Graph Lab!',
            },
          },
        ],
      },
    ],
  },
];

export const ALL_LESSONS: Lesson[] = MODULES.flatMap((m) => m.lessons);

export function getLessonById(id: string): Lesson {
  return ALL_LESSONS.find((l) => l.id === id) ?? ALL_LESSONS[0];
}
