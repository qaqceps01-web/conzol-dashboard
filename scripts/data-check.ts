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

// Execution · Control: the fictional inspection seed (the real file is Vite-only, see src/data/inspection.ts).
import { buildMockInspection } from "../src/data/inspection-mock";
import { INSPECTION_RESULTS, inspectionRows, itpVsPlan, resultCounts, rfiVsPlan } from "../src/data/metrics";
import { AS_OF } from "../src/data/seed";
const insp = buildMockInspection(AS_OF);
console.log({ inspectionRecords: insp.records.length, results: resultCounts(insp.records), rfiPlanRows: rfiVsPlan(insp).length });
if (new Set(insp.records.map((r) => r.id)).size !== insp.records.length) throw new Error("Duplicate inspection IDs in mock seed");
// Every ITP is counted once: per-discipline totals must add up to the ITP rows.
const itpRows = inspectionRows(insp, { kind: "ITP" }).length;
if (itpVsPlan(insp).reduce((s, g) => s + g.actual, 0) !== itpRows) throw new Error("ITP per-discipline totals do not add up");
if (INSPECTION_RESULTS.reduce((s, k) => s + resultCounts(insp.records)[k], 0) !== insp.records.length) throw new Error("Result counts do not add up");
