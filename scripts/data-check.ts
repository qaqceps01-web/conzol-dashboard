// Prints the computed health of every project + portfolio totals.
// Run after changing seed data, thresholds, or (later) the real-data loaders: `npm run data:check`.
import { HEALTH, portfolioTotals } from "../src/data/metrics";
import { DOCS, ISSUES } from "../src/data/seed";

console.table(
  HEALTH.map((h) => ({
    project: h.project.code,
    plan: h.plan.toFixed(1), actual: h.actual.toFixed(1), spi: h.spi.toFixed(2), behindDays: h.behindDays,
    D: h.rag.d, Q: h.rag.q, qScore: h.qualityScore, openNcr: h.openNcr, openCar: h.openCar,
    C: h.rag.c, costMB: h.costTotal.toFixed(1), costPct: h.costPct.toFixed(1), docsOverdue: h.docs.overdue, focus: h.focus,
  })),
);
const t = portfolioTotals();
console.log({ onTrack: t.onTrack, atRisk: t.atRisk, costMB: +t.cost.toFixed(1), costPct: +t.costPct.toFixed(2), issues: ISSUES.length, docs: DOCS.length, overdue: t.docs.overdue, pending: t.docs.pending });
const ids = new Set(ISSUES.map((i) => i.id));
if (ids.size !== ISSUES.length) throw new Error("Duplicate issue IDs in seed");
