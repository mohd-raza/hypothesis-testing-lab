# ESE 5420 Week 6 — Interactive Hypothesis Testing Bar-Graph Lab

**Live Demo (GitHub Pages):** https://mohd-raza.github.io/hypothesis-testing-lab/

An interactive visual learning application built from **Penn Engineering ESE 5420 (Week 6: Hypothesis Testing, Prof. Hamed Hassani)**, inspired by the tactile, step-by-step animated learning interface of [designed-to-scale.vercel.app](https://designed-to-scale.vercel.app/).

## What’s Included

### 1. Guided Interactive Course (`Learn` — 4 Modules, 8 Lessons, 42 Steps)
Every lesson teaches through **spring-animated, hover-inspectable bar graphs**, live KPI chips, KaTeX equations, and step-by-step intuition:
- **01. Foundations**
  - *Testing Hypotheses & Noise* (Slides 1–6) — Streaming empirical noise histogram (`received_signal = original_signal + N(t)`), $H_0$ vs. drifted $H_a$, courtroom burden of proof, 3 alternative shapes.
  - *The Test Statistic $T(X_1,\dots,X_n)$* (Slides 8–9, 16) — Interactive $\sqrt{n}$ variance collapse and rescaling $\bar{X} \to \mathcal{N}(0,1)$.
- **02. Neyman–Pearson Paradigm**
  - *Type-I ($\alpha$) vs. Type-II ($\beta$) Errors* (Slides 7–11) — Dual overlapping $H_0$ / $H_a$ bar histograms, animated threshold sweep, direct SVG dragging of cutoff $c$, and interactive separation $\Delta$ slider.
  - *Significance Level ($\alpha_0$)* (Slides 12–13) — Critical tail bars ($0.10, 0.05, 0.01, 0.001$), live $p$-value tail shading, and p-hacking pitfall.
- **03. Gaussian Population Mean**
  - *One-Sided Tests: Case I & Case II* (Slides 14–19) — Right-tailed ($\mu > \mu_0$) vs. left-tailed ($\mu < \mu_0$) rejection regions with live toggle.
  - *Two-Sided Test: Case III* (Slides 20–21) — Splitting $\alpha_0$ into $\alpha_0/2$ per tail ($\pm 1.96$) and the $T = 1.80$ one-sided vs. two-sided flip.
- **04. Non-Gaussian & Unknown Variance**
  - *Non-Gaussian Data & Large-Sample CLT* (Slides 22–24) — Live sampling bar-graph simulator across Exponential, Bimodal, and Uniform source populations converging to $\mathcal{N}(0,1)$.
  - *Unknown Variance ($\hat{\sigma}$) & Student-$t$* (Slide 25) — Heavy-tailed Student-$t$ bars vs. $\mathcal{N}(0,1)$ outlines highlighting the small-$n$ Type-I inflation danger zone.

### 2. Three Additional Working Modes
- **`Graph Lab`** — Full interactive simulator with Case I–III switching, known $\sigma$ vs. unknown $\hat{\sigma}$ ($t$-test), population shape selector, and a **500-trial Monte Carlo simulator** comparing theoretical vs. empirical $\alpha$, $\beta$, and Power ($1-\beta$) bars.
- **`Cheatsheet`** — Printable 1-page ESE 5420 Week 6 formula sheet, mini rejection-tail bar graphics, 2×2 error matrix, and $z$-quantile lookup table.
- **`Build Guide`** — Architecture & AI authoring walkthrough (with a live editable 4-field config → animated bar graph playground) demonstrating how faculty can build similar interactive bar-graph explainers.

## Tech Stack
- **Vite 6 + React 19 + TypeScript** — Modular, strongly typed declarative lesson architecture
- **Tailwind CSS** — Warm paper light theme & dark notebook theme with tactile ink shadows
- **D3 (`d3-scale`) + Declarative SVG** — Exact probability-mass bar binning, responsive coordinates, and interactive tooltips
- **Framer Motion (`motion/react`)** — Spring-physics bar transitions, threshold sweeps, and step choreography
- **KaTeX** — Crisp mathematical typesetting for every lecture formula
- **Lucide React** — Clean vector icons

## Run Locally

```bash
cd hypothesis-testing-lab
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Keyboard Shortcuts (in `Learn` mode)
- `←` / `→` — Previous / Next step
- `R` — Replay step animation
- `Space` — Pause / Resume animation
- `⌘K` (or `Ctrl+K`) — Quick search across all modules, lessons, and steps
