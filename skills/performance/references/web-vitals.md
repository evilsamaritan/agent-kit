# Core Web Vitals

Three user-centric metrics, judged on **field data at the 75th percentile** (per page type and device class, on real users). Lab runs are diagnostics, not the verdict. UI causes and fixes of a failing metric: [frontend](../../frontend/SKILL.md#ui-performance-causes-and-fixes).

## Volatile facts (unverified)

The metric set and thresholds are owned by web.dev and are revised from time to time; cite that source, not this table, in a report. The text below carries no check date.

| Metric | Measures | Good (p75) |
|--------|----------|------------|
| LCP (Largest Contentful Paint) | Loading: when the main content renders | 2.5 s or less |
| INP (Interaction to Next Paint) | Responsiveness: latency of interactions across the visit | 200 ms or less |
| CLS (Cumulative Layout Shift) | Visual stability: unexpected layout movement | 0.1 or less |

INP replaced FID as the responsiveness vital.

## Measuring

Use field sources (CrUX, Search Console, or your own real-user monitoring) and the `web-vitals` library or a `PerformanceObserver` (entry types `largest-contentful-paint`, `event`, `layout-shift`), sent to your telemetry with page, device, and navigation type.

## Attribution

Diagnose a failing metric from the attribution: the LCP element and its phases, the slow interaction and its handler, the shifting node. Ranking relevance of vitals: `seo`.
