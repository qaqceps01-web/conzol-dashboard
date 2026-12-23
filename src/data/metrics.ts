// Pure selectors over the data sources. All KPI definitions live here (documented in pmd-domain skill).
import { AS_OF, DAILY, DOCS, ISSUES, KEY_DRAWINGS, PROJECTS, PUNCH, REWORK, daysBetween, iso, mockManpower, mockSpendPct } from "./seed";
import { type ConzolDoc, type Discipline, type InspectionData, type InspectionKind, type InspectionRecord, type InspectionResult, type Issue, type IssueType, type KeyDrawing, type Project, type PunchCat, type PunchItem, CHANGE_TYPES, ISSUE_TYPES, PUNCH_CATS, QUALITY_TYPES } from "./types";

export type Rag = "green" | "amber" | "red";
export type CostSource = IssueType | "Rework";
export const COST_SOURCES: CostSource[] = [...ISSUE_TYPES, "Rework"];

// ---------- ConZol document status ----------
export type DocBucket = "plan" | "remaining" | "inProcess" | "overdue" | "pending" | "approved";
export const DOC_BUCKETS: DocBucket[] = ["plan", "remaining", "inProcess", "overdue", "pending", "approved"];
export const DOC_BUCKET_LABEL: Record<DocBucket, string> = {
  plan: "Plan (not due)",
  remaining: "Remaining",
  inProcess: "In process",
  overdue: "Overdue",
  pending: "Pending",
  approved: "Approved",
};

/**
 * Bucket membership (owner, Dec 2026). Buckets OVERLAP, so there is no single "bucket of a document":
 *  - approved   : returned A or B
 *  - pending    : 1st submit (all) − already answered (A, B, ack, RC = C/D) = submitted and still waiting for the reply
 *  - overdue    : pending whose due date has passed (a subset of pending)
 *  - inProcess  : 1st submit (all) − approved = submitted but not approved yet (owner, 21 Dec 2026; was total − approved)
 *  - remaining  : has a plan date that has passed, not submitted yet = not submitted on plan
 *  - plan       : not submitted, plan date still ahead (or no plan date)
 */
export const isReturned = (d: ConzolDoc) => d.returnCode === "C" || d.returnCode === "D"; // RC = Return to Correction
export function inBucket(d: ConzolDoc, b: DocBucket): boolean {
  const approved = d.returnCode === "A" || d.returnCode === "B";
  const awaiting = !!d.submitDate && !d.returnCode;
  switch (b) {
    case "approved": return approved;
    case "inProcess": return !!d.submitDate && !approved;
    case "pending": return awaiting;
    case "overdue": return awaiting && !!d.dueDate && d.dueDate < AS_OF;
    case "remaining": return !d.submitDate && !!d.planDate && d.planDate < AS_OF;
    case "plan": return !d.submitDate && !(d.planDate && d.planDate < AS_OF);
  }
}

/** What each column of the document status table means (shown under the table and on each header). Thai, for readers. */
export const DOC_COLUMN_HELP: Record<"total" | "plan" | "submitPlan" | "submitUnplan" | DocBucket, string> = {
  total: "เอกสารทั้งหมดในทะเบียน ConZol",
  plan: "เอกสารที่ยังไม่ส่ง และยังไม่ถึงวันตามแผน (หรือไม่มีวันแผน)",
  submitPlan: "ส่งครั้งแรกแล้ว และเป็นเอกสารที่มีแผน",
  submitUnplan: "ส่งครั้งแรกแล้ว แต่ไม่มีในแผน",
  remaining: "เอกสารที่มีแผน แต่ยังไม่ได้ส่งตามแผน (เลยวันแผนแล้ว)",
  approved: "ได้รับอนุมัติแล้ว (Code A หรือ B)",
  inProcess: "1st submit (ทั้งหมด) − Approved = ส่งแล้วแต่ยังไม่อนุมัติ",
  pending: "1st submit (ทั้งหมด) − เอกสารที่ตอบกลับแล้ว (A, ack, RC) = ส่งแล้วรอตอบ",
  overdue: "Pending ที่เลยวันครบกำหนดตอบ (Due date) แล้ว",
};

export interface DocSummary {
  total: number;
  plan: number;
  submitPlan: number;
  submitUnplan: number;
  remaining: number;
  approved: number;
  inProcess: number;
  pending: number;
  overdue: number;
}
export function summarizeDocs(docs: ConzolDoc[]): DocSummary {
  const s: DocSummary = { total: 0, plan: 0, submitPlan: 0, submitUnplan: 0, remaining: 0, approved: 0, inProcess: 0, pending: 0, overdue: 0 };
  for (const d of docs) {
    s.total++;
    if (d.submitDate) d.planDate ? s.submitPlan++ : s.submitUnplan++;
    for (const b of DOC_BUCKETS) if (inBucket(d, b)) s[b]++;
  }
  return s;
}
export const overdueDays = (d: ConzolDoc) => (d.dueDate ? Math.max(0, daysBetween(d.dueDate, AS_OF)) : 0);

// ---------- issue helpers ----------
export const isOpen = (i: Issue) => i.status !== "Closed" && i.status !== "Rejected";
export const isIssueOverdue = (i: Issue) => isOpen(i) && i.dueDate < AS_OF;
export const issueOverdueDays = (i: Issue) => (isIssueOverdue(i) ? daysBetween(i.dueDate, AS_OF) : 0);
export const issueAge = (i: Issue) => daysBetween(i.raisedDate, i.closedDate ?? AS_OF);

/** Counts for an execution-register cell. `overdue` is a subset of `open`. */
export interface IssueCounts { total: number; open: number; closed: number; overdue: number; costMB: number; delayDays: number }
export function issueCounts(list: Issue[]): IssueCounts {
  const c: IssueCounts = { total: 0, open: 0, closed: 0, overdue: 0, costMB: 0, delayDays: 0 };
  for (const i of list) {
    c.total++;
    if (isOpen(i)) c.open++; else c.closed++;
    if (isIssueOverdue(i)) c.overdue++;
    c.costMB += i.costMB;
    c.delayDays += i.delayDays;
  }
  return c;
}
export type IssueState = "all" | "open" | "closed" | "overdue";
export const issueStateFilter: Record<IssueState, (i: Issue) => boolean> = {
  all: () => true,
  open: isOpen,
  closed: (i) => !isOpen(i),
  overdue: isIssueOverdue,
};
export function issuesWhere(q: { codes?: readonly string[]; types?: readonly IssueType[]; discipline?: Discipline; state?: IssueState }) {
  const st = issueStateFilter[q.state ?? "all"];
  return ISSUES.filter((i) => (!q.codes || q.codes.includes(i.projectCode)) && (!q.types || q.types.includes(i.type)) && (!q.discipline || i.discipline === q.discipline) && st(i));
}

// ---------- Control: ITP / RFI (ConZol register, DOCTYPE = ITP | RFI) ----------
export const isItp = (d: ConzolDoc) => d.docType === "ITP";
export const isRfi = (d: ConzolDoc) => d.docType === "RFI";
export interface ControlStats {
  itpTotal: number; itpApproved: number;
  /** RFIs whose plan date has passed (should have been raised by now). */
  rfiDue: number; rfiSubmittedOfDue: number; rfiSubmitted: number;
  rfiApproved: number; rfiInProcess: number; rfiPending: number; rfiOverdue: number; rfiRemaining: number;
  /** RFI raised ÷ due by plan. */
  pctRaised: number;
  /** RFI approved ÷ RFI raised. */
  pctClosed: number;
}
export function controlStats(docs: ConzolDoc[]): ControlStats {
  const itp = docs.filter(isItp);
  const rfi = docs.filter(isRfi);
  const due = rfi.filter((d) => d.planDate && d.planDate <= AS_OF);
  const s = summarizeDocs(rfi);
  const submitted = s.submitPlan + s.submitUnplan;
  return {
    itpTotal: itp.length, itpApproved: itp.filter((d) => inBucket(d, "approved")).length,
    rfiDue: due.length, rfiSubmittedOfDue: due.filter((d) => d.submitDate).length, rfiSubmitted: submitted,
    rfiApproved: s.approved, rfiInProcess: s.inProcess, rfiPending: s.pending, rfiOverdue: s.overdue, rfiRemaining: s.remaining,
    pctRaised: due.length ? due.filter((d) => d.submitDate).length / due.length : 1,
    pctClosed: submitted ? s.approved / submitted : 0,
  };
}
export function docsOf(codes?: readonly string[], discipline?: Discipline) {
  return DOCS.filter((d) => (!codes || codes.includes(d.projectCode)) && (!discipline || d.discipline === discipline));
}

/** RFI raised vs approved per month (last N months). */
export function rfiMonthlyFlow(codes?: readonly string[], months = 8) {
  const rfi = docsOf(codes).filter(isRfi);
  return lastMonths(months).map((m) => ({
    month: m,
    opened: rfi.filter((d) => d.submitDate?.startsWith(m)).length,
    closed: rfi.filter((d) => (d.returnCode === "A" || d.returnCode === "B") && d.returnDate?.startsWith(m)).length,
  }));
}

function lastMonths(n: number) {
  const end = new Date(`${AS_OF}T00:00:00`);
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(end.getFullYear(), end.getMonth() - (n - 1) + k, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

// ---------- per-project health ----------
export interface ProjectHealth {
  project: Project;
  plan: number;
  actual: number;
  spi: number;
  /** Days behind plan today, from daysBehindPlan(). Never a forecast. */
  behindDays: number;
  qualityDelayDays: number;
  changeDelayDays: number;
  openNcr: number;
  openCar: number;
  openChanges: number;
  overdueNcr: number;
  overdueCar: number;
  overdueChanges: number;
  overdueIssues: number;
  /** Key drawings (CE/ME/EE milestones) past plan date and not submitted. */
  keyLate: number;
  reworkMh: number;
  cost: Record<CostSource, number>;
  costTotal: number;
  costPct: number;
  qualityScore: number;
  docs: DocSummary;
  reportCompliance: number;
  rag: { q: Rag; c: Rag; d: Rag };
  /** 0..100 — how much this project needs a VP's attention (sort key). */
  focus: number;
  reasons: string[];
}

/**
 * One colour rule for every "done vs plan" ratio (owner, Dec 2026): above 80% = green · 60 to 80% = yellow · below 60% = red.
 * Uses the rounded percent, so the colour always agrees with the number on screen.
 */
export const PCT_GREEN = 80;
export const PCT_YELLOW = 60;
export const PCT_RULE = `เขียว > ${PCT_GREEN}% · เหลือง ${PCT_YELLOW}–${PCT_GREEN}% · แดง < ${PCT_YELLOW}%`;
export function pctRag(ratio: number): Rag {
  const p = Math.round(ratio * 100);
  return p > PCT_GREEN ? "green" : p >= PCT_YELLOW ? "amber" : "red";
}
export const RAG_TONE: Record<Rag, "success" | "warning" | "error"> = { green: "success", amber: "warning", red: "error" };
const TONE3: Record<Rag, Tone3> = { green: "g", amber: "a", red: "r" };
/** Days late / cost % above these are printed red in the table. */
export const DELAY_LIMIT = 20;
export const COST_LIMIT = 1.5;
/** MUI palette name for a ratio. */
export const pctTone = (ratio: number) => RAG_TONE[pctRag(ratio)];
const ragQ = (score: number): Rag => (score >= 80 ? "green" : score >= 65 ? "amber" : "red");
const ragC = (pct: number): Rag => (pct < 1.5 ? "green" : pct < 3 ? "amber" : "red");

export function currentPoint(p: Project) {
  const past = p.curve.filter((c) => c.actual !== null);
  return past[past.length - 1] ?? p.curve[0]!;
}

const monthEnd = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return iso(new Date(y!, mo!, 0));
};

/**
 * How many days the project is behind plan TODAY. A measurement, not a forecast: the owner removed every
 * forecast finish (Dec 2026) because there is nothing to predict with.
 *   days = latest progress date − the day the PLAN had already reached today's ACTUAL % (linear between plan points)
 * A completed project: completion month − planned finish.
 */
export function daysBehindPlan(p: Project): number {
  const last = currentPoint(p);
  const actual = last.actual ?? 0;
  if (actual >= 99.95) {
    const done = p.curve.find((c) => (c.actual ?? 0) >= 99.95) ?? last;
    return Math.max(0, daysBetween(p.finish, monthEnd(done.month)));
  }
  if (actual >= last.plan) return 0; // on or ahead of plan today, even when the planned finish has passed
  const today = Math.max(1, daysBetween(p.start, monthEnd(last.month)));
  const pts = [{ t: 0, plan: 0 }, ...p.curve.map((c) => ({ t: daysBetween(p.start, monthEnd(c.month)), plan: c.plan }))];
  let reached = daysBetween(p.start, p.finish);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    if (b.plan >= actual) {
      reached = b.plan === a.plan ? b.t : a.t + ((actual - a.plan) / (b.plan - a.plan)) * (b.t - a.t);
      break;
    }
  }
  return Math.max(0, Math.round(today - reached));
}

function buildHealth(p: Project): ProjectHealth {
  const pt = currentPoint(p);
  const plan = pt.plan;
  const actual = pt.actual ?? 0;
  const spi = plan > 0 ? actual / plan : 1;
  const issues = ISSUES.filter((i) => i.projectCode === p.code);
  const rework = REWORK.filter((r) => r.projectCode === p.code);
  const cost = Object.fromEntries(COST_SOURCES.map((s) => [s, 0])) as Record<CostSource, number>;
  for (const i of issues) cost[i.type] += i.costMB;
  for (const r of rework) cost.Rework += r.costMB;
  const costTotal = Object.values(cost).reduce((a, b) => a + b, 0);
  const costPct = (costTotal / p.budgetMB) * 100;
  const openNcr = issues.filter((i) => i.type === "NCR" && isOpen(i)).length;
  const openCar = issues.filter((i) => i.type === "CAR" && isOpen(i)).length;
  const openChanges = issues.filter((i) => ["FCR", "DCR", "ECN", "VO"].includes(i.type) && isOpen(i)).length;
  const overdueIssues = issues.filter(isIssueOverdue).length;
  const overdueNcr = issues.filter((i) => i.type === "NCR" && isIssueOverdue(i)).length;
  const overdueCar = issues.filter((i) => i.type === "CAR" && isIssueOverdue(i)).length;
  const overdueChanges = overdueIssues - overdueNcr - overdueCar;
  const keyLate = KEY_DRAWINGS.filter((k) => k.projectCode === p.code && keyTone(k) === "r").length;
  const qualityDelayDays = issues.filter((i) => i.type === "NCR" || i.type === "CAR").reduce((a, i) => a + i.delayDays, 0);
  const changeDelayDays = issues.filter((i) => !(i.type === "NCR" || i.type === "CAR")).reduce((a, i) => a + i.delayDays, 0);
  const qualityScore = Math.max(0, Math.round(100 - openNcr * 2.5 - openCar * 4 - overdueIssues * 1.5));
  const docs = summarizeDocs(DOCS.filter((d) => d.projectCode === p.code));
  const daily = DAILY.filter((d) => d.projectCode === p.code);
  const reportCompliance =
    daily.reduce((a, d) => a + d.contractorsReported, 0) / Math.max(1, daily.reduce((a, d) => a + d.contractorsExpected, 0));
  const behindDays = daysBehindPlan(p);
  const rag = { q: ragQ(qualityScore), c: ragC(costPct), d: pctRag(spi) };
  // Reasons name the trigger that fired (gap and/or days behind) and the impact, not just a count.
  const reasons: string[] = [];
  if (rag.d !== "green" || behindDays > DELAY_LIMIT) {
    const gap = plan - actual;
    const parts = [gap > 0.05 ? `${gap.toFixed(1)}% behind plan (${actual.toFixed(0)}% done vs ${plan.toFixed(0)}% planned)` : null, behindDays > 0 ? `${behindDays} days late` : null].filter(Boolean);
    reasons.push(parts.join(" · "));
  }
  if (openNcr + openCar >= 5) {
    const qCost = cost.NCR + cost.CAR;
    reasons.push(`NCR/CAR ค้าง ${openNcr + openCar}${overdueNcr + overdueCar ? ` (เกินกำหนด ${overdueNcr + overdueCar})` : ""} · Additional Cost ${fmtMB(qCost)} MB, Additional Time ${qualityDelayDays} วัน`);
  }
  if (rag.c !== "green") reasons.push(`Additional Cost ${fmtMB(costTotal)} MB (${costPct.toFixed(1)}% ของงบ)`);
  if (docs.overdue >= 5) reasons.push(`เอกสาร ConZol เกินกำหนดตรวจ ${docs.overdue} ฉบับ`);
  const w = { green: 0, amber: 1, red: 2 };
  const focus = Math.min(100, Math.round((w[rag.d] * 18 + w[rag.q] * 14 + w[rag.c] * 12 + docs.overdue * 0.8) * (0.7 + Math.min(1, p.budgetMB / 1500) * 0.6)));
  return {
    project: p, plan, actual, spi, behindDays, qualityDelayDays, changeDelayDays,
    openNcr, openCar, openChanges, overdueNcr, overdueCar, overdueChanges, overdueIssues, keyLate,
    reworkMh: rework.reduce((a, r) => a + r.manHours, 0),
    cost, costTotal, costPct, qualityScore, docs, reportCompliance, rag, focus, reasons,
  };
}

export const HEALTH: ProjectHealth[] = PROJECTS.map(buildHealth).sort((a, b) => b.focus - a.focus);
export const healthOf = (code: string) => HEALTH.find((h) => h.project.code === code);

export function portfolioTotals(list: ProjectHealth[] = HEALTH) {
  const HEALTH = list;
  const budget = HEALTH.reduce((a, h) => a + h.project.budgetMB, 0);
  const cost = HEALTH.reduce((a, h) => a + h.costTotal, 0);
  const bySource = Object.fromEntries(COST_SOURCES.map((s) => [s, HEALTH.reduce((a, h) => a + h.cost[s], 0)])) as Record<CostSource, number>;
  const weightedSpi = HEALTH.reduce((a, h) => a + h.spi * h.project.budgetMB, 0) / budget;
  const docs = summarizeDocs(DOCS.filter((d) => HEALTH.some((h) => h.project.code === d.projectCode)));
  return {
    projects: HEALTH.length,
    onTrack: HEALTH.filter((h) => h.behindDays === 0).length,
    atRisk: HEALTH.filter((h) => h.rag.d === "red" || h.rag.q === "red" || h.rag.c === "red").length,
    budget, cost, costPct: (cost / budget) * 100, bySource, weightedSpi, docs,
    openNcr: HEALTH.reduce((a, h) => a + h.openNcr, 0),
    openCar: HEALTH.reduce((a, h) => a + h.openCar, 0),
    openChanges: HEALTH.reduce((a, h) => a + h.openChanges, 0),
    delayDays: HEALTH.reduce((a, h) => a + h.qualityDelayDays + h.changeDelayDays, 0),
  };
}

/** Opened vs closed per month for the given issue types (last N months). `scope` = one project code or a list. */
export function monthlyFlow(types: IssueType[], scope?: string | readonly string[], months = 8) {
  const codes = typeof scope === "string" ? [scope] : scope;
  const set = ISSUES.filter((x) => types.includes(x.type) && (!codes || codes.includes(x.projectCode)));
  return lastMonths(months).map((m) => ({
    month: m,
    opened: set.filter((x) => x.raisedDate.startsWith(m)).length,
    closed: set.filter((x) => x.closedDate?.startsWith(m)).length,
  }));
}

export function byDiscipline<T>(rows: T[], disc: (r: T) => Discipline) {
  const out: Record<Discipline, T[]> = { CE: [], ME: [], EE: [], IC: [], GEN: [] };
  for (const r of rows) out[disc(r)].push(r);
  return out;
}

export const fmtMonth = (m: string) => {
  const [y, mm] = m.split("-").map(Number);
  return new Date(y!, mm! - 1, 1).toLocaleString("en-GB", { month: "short" }) + " " + String(y).slice(2);
};
export const fmtDate = (s?: string) =>
  s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }) : "—";
/** ConZol register date, dd/mm/yyyy. */
export const fmtRegisterDate = (s?: string) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");
export function fmtMB(n: number) {
  return n >= 100 ? n.toFixed(0) : n.toFixed(1);
}

// ---------- Drawing tracking (Engineering) ----------
// Source: ConZol DWG rows (PLANDATE from the MDL, TRANSMITAL_DATE, ISSUEFOR). See pmd-domain "Drawing tracking".
export type DrawingDisc = "CE" | "ME" | "EE";
export const DRAWING_DISCS: DrawingDisc[] = ["CE", "ME", "EE"];
export const isDrawing = (d: ConzolDoc) => d.docType === "DWG";
/**
 * Drawings page tones: submitted % ÷ plan % today, coloured by the one rule in pctRag. Nothing planned yet = green.
 */
export type Tone3 = "g" | "a" | "r";
export function drawingTone(submittedPct: number, planPct: number): Tone3 {
  return planPct > 0 ? TONE3[pctRag(submittedPct / planPct)] : "g";
}
/** Key drawing: n = nothing due yet, else submitted ÷ due sheets by pctRag. */
export function keyTone(k: KeyDrawing): Tone3 | "n" {
  return !k.due ? (k.submitted ? "g" : "n") : TONE3[pctRag(k.submitted / k.due)];
}
/** Key drawings of one discipline together: submitted / due sheets, same tone rule as one key drawing. `behind` = the
 *  drawings that still miss due sheets. Sheets sent ahead of plan on one drawing never hide a gap on another. */
export function keyGroup(scope: ProjectScope, disc: Discipline) {
  const keys = KEY_DRAWINGS.filter((k) => inProjectScope(scope, k.projectCode) && k.discipline === disc);
  const due = keys.reduce((a, k) => a + k.due, 0);
  const submitted = keys.reduce((a, k) => a + Math.min(k.submitted, k.due), 0);
  const tone: Tone3 | "n" = !due ? "n" : TONE3[pctRag(submitted / due)];
  return { due, submitted, tone, behind: keys.filter((k) => k.submitted < k.due) };
}
/** Drawing submitted but not approved (A / B) by its due date (owner's definition for the Drawings page). */
export function isOverdueDrawing(d: ConzolDoc) {
  return d.docType === "DWG" && !!d.submitDate && d.returnCode !== "A" && d.returnCode !== "B" && !!d.dueDate && d.dueDate < AS_OF;
}
export const isLateDrawing = (d: ConzolDoc) => isDrawing(d) && !d.submitDate && !!d.planDate && d.planDate < AS_OF;

/** `scope` = one project code, a list of codes, or undefined for all projects. */
export type ProjectScope = string | readonly string[] | undefined;
const inProjectScope = (scope: ProjectScope, code: string) => !scope || (typeof scope === "string" ? scope === code : scope.includes(code));

/** One discipline, several together (DRAWING_DISCS = CE + ME + EE), or undefined for all. */
export type DiscScope = Discipline | readonly Discipline[] | undefined;
export const inDiscScope = (scope: DiscScope, disc: Discipline) => !scope || (typeof scope === "string" ? scope === disc : scope.includes(disc));

export function drawings(scope?: ProjectScope, disc?: DiscScope) {
  return DOCS.filter((d) => isDrawing(d) && inProjectScope(scope, d.projectCode) && inDiscScope(disc, d.discipline));
}

export function drawingStats(scope?: ProjectScope, disc?: DiscScope) {
  const dw = drawings(scope, disc);
  const due = dw.filter((d) => d.planDate && d.planDate <= AS_OF);
  const submitted = dw.filter((d) => d.submitDate);
  const late = dw.filter(isLateDrawing);
  return {
    total: dw.length,
    due: due.length,
    submittedOfDue: due.filter((d) => d.submitDate).length,
    submitted: submitted.length,
    ifc: dw.filter((d) => d.issueFor === "IFC").length,
    late: late.length,
    overdue: dw.filter(isOverdueDrawing).length,
    lateMax: late.reduce((m, d) => Math.max(m, daysBetween(d.planDate!, AS_OF)), 0),
    toSite: dw.filter((d) => d.toSite).length,
    /** % of drawings due by MDL plan that were actually submitted. */
    pctVsPlan: due.length ? due.filter((d) => d.submitDate).length / due.length : 1,
    /** % of submitted drawings that are final (IFC). */
    pctIfc: submitted.length ? dw.filter((d) => d.issueFor === "IFC").length / submitted.length : 0,
  };
}

/** Cumulative % of the MDL: plan coverage, planned vs submitted vs IFC, month by month (12 back, 3 ahead). */
export function drawingTrend(scope?: ProjectScope, disc?: DiscScope) {
  const allDw = drawings(scope, disc);
  const dw = allDw.filter((d) => d.planDate);
  const n = Math.max(1, dw.length);
  const hasPlan = allDw.length ? Math.round((dw.length / allDw.length) * 1000) / 10 : 0;
  const end = new Date(`${AS_OF}T00:00:00`);
  const out: { month: string; hasPlan: number; plan: number; submitted: number | null; ifc: number | null }[] = [];
  for (let i = -11; i <= 3; i++) {
    const me = new Date(end.getFullYear(), end.getMonth() + i + 1, 0);
    const m = `${me.getFullYear()}-${String(me.getMonth() + 1).padStart(2, "0")}`;
    const meIso = `${m}-${String(me.getDate()).padStart(2, "0")}`;
    const past = i <= 0;
    const pct = (k: number) => Math.round((k / n) * 1000) / 10;
    out.push({
      month: m,
      hasPlan,
      plan: pct(dw.filter((d) => d.planDate! <= meIso).length),
      submitted: past ? pct(dw.filter((d) => d.submitDate && d.submitDate <= meIso).length) : null,
      ifc: past ? pct(dw.filter((d) => d.issueFor === "IFC" && (d.returnDate ?? d.submitDate)! <= meIso).length) : null,
    });
  }
  return out;
}

// ---------- S-curve of one project (progress vs plan) ----------
export interface SCurvePoint { month: string; plan: number; actual: number | null }

/** Monthly points up to the planned finish (or today, when the project has run past it). */
export function sCurve(p: Project): SCurvePoint[] {
  const last = currentPoint(p);
  const end = p.finish.slice(0, 7) > last.month ? p.finish.slice(0, 7) : last.month;
  return p.curve
    .filter((c) => c.month <= end)
    .map((c) => ({ month: c.month, plan: c.plan, actual: c.month <= last.month ? c.actual : null }));
}

// ---------- Priority level (VP donut + project list) ----------
// Priority = progress ÷ plan by pctRag (owner, Dec 2026; it replaced the "days late + cost" rule).
// DELAY_LIMIT and COST_LIMIT only mark a late or costly number red in the table; they do not set the priority.
export type Level = "high" | "medium" | "low";
export const LEVEL_LABEL: Record<Level, string> = { high: "High", medium: "Medium", low: "Low" };
export const isLate = (h: ProjectHealth) => h.behindDays > DELAY_LIMIT;
export const isCostly = (h: ProjectHealth) => h.costPct > COST_LIMIT;
/** Colour rule in words, with the numbers (owner asked what makes a project green / yellow / red). */
export const LEVEL_RULE: Record<Level, string> = {
  high: `ทำได้ต่ำกว่า ${PCT_YELLOW}% ของแผน`,
  medium: `ทำได้ ${PCT_YELLOW}–${PCT_GREEN}% ของแผน`,
  low: `ทำได้มากกว่า ${PCT_GREEN}% ของแผน`,
};
export const LEVEL_COLOUR_TH: Record<Level, string> = { high: "แดง", medium: "เหลือง", low: "เขียว" };
/** High = red · Medium = yellow · Low = green. */
export function levelOf(h: ProjectHealth): Level {
  return ({ red: "high", amber: "medium", green: "low" } as const)[pctRag(h.spi)];
}

// ---------- Rework (separate DB) by scope ----------
export function reworkWhere(codes?: readonly string[], discipline?: Discipline) {
  return REWORK.filter((r) => (!codes || codes.includes(r.projectCode)) && (!discipline || r.discipline === discipline));
}
export const reworkCostMB = (codes?: readonly string[], discipline?: Discipline) =>
  reworkWhere(codes, discipline).reduce((a, r) => a + r.costMB, 0);

// ---------- VP overview: document submission vs plan (ConZol register) ----------
/** The buttons only choose how much history to show (as in ConZol). Bars are always weekly, with 4 weeks of plan ahead. */
export type TrendRange = "all" | "1y" | "3m" | "1m";
export const TREND_RANGES: [TrendRange, string][] = [["all", "All"], ["1y", "1Y"], ["3m", "3M"], ["1m", "1M"]];
const RANGE_WEEKS: Record<Exclude<TrendRange, "all">, number> = { "1y": 51, "3m": 12, "1m": 4 };

/** Submitted ÷ documents due by plan, at a given date. */
function submittedVsPlan(docs: ConzolDoc[], at: string) {
  const due = docs.filter((d) => d.planDate && d.planDate <= at);
  const done = due.filter((d) => d.submitDate && d.submitDate <= at).length;
  return { due: due.length, submitted: done, pct: due.length ? done / due.length : 1 };
}

/** Headline for the VP hero: % of due documents submitted now, and the change vs 30 days earlier (in points). */
export function submissionHeadline(codes?: readonly string[], scope: PlanScope = "all") {
  const docs = docsOf(codes).filter(inPlanScope(scope));
  const now = submittedVsPlan(docs, AS_OF);
  const before = submittedVsPlan(docs, addDaysIso(AS_OF, -30));
  const s = summarizeDocs(docs);
  return { ...now, deltaPts: (now.pct - before.pct) * 100, overdue: s.overdue, remaining: s.remaining };
}

// ---------- Document submission flow (Document Status page) ----------
/** "planned" = the ConZol document has a plan date; "unplanned" = it has none. */
export type PlanScope = "all" | "planned" | "unplanned";
export const PLAN_SCOPE_LABEL: Record<PlanScope, string> = { all: "All", planned: "With plan", unplanned: "No plan" };
export const inPlanScope = (scope: PlanScope) => (d: ConzolDoc) => scope === "all" || !!d.planDate === (scope === "planned");
export function planScopeCounts(codes?: readonly string[]): Record<PlanScope, number> {
  const docs = docsOf(codes);
  const planned = docs.filter((d) => d.planDate).length;
  return { all: docs.length, planned, unplanned: docs.length - planned };
}

export type FlowKey = "plan" | "submitted" | "approved";
export const FLOW_KEYS: FlowKey[] = ["plan", "submitted", "approved"];
/** The date that puts a document into a period, per series. */
export const FLOW_DATE: Record<FlowKey, (d: ConzolDoc) => string | undefined> = {
  plan: (d) => d.planDate,
  submitted: (d) => d.submitDate,
  approved: (d) => (d.returnCode === "A" || d.returnCode === "B" ? d.returnDate : undefined),
};

/** Thai row help for the submission table (hover on the row names). Matches FLOW_DATE above. */
export const FLOW_HELP: Record<FlowKey | "weekly" | "cumulative", string> = {
  plan: "จำนวนเอกสารที่แผนกำหนดให้ส่ง นับตาม plan date ใน ConZol (มีค่าถึงสัปดาห์ข้างหน้าด้วย)",
  submitted: "จำนวนเอกสารที่ส่งจริง (ส่งครั้งแรก) นับตามวันที่ส่งใน ConZol · สัปดาห์ที่ยังมาไม่ถึงแสดง —",
  approved: "จำนวนเอกสารที่ได้รับอนุมัติ นับตามวันที่ตอบกลับ (RET = A อนุมัติ หรือ B อนุมัติแบบมีคอมเมนต์ ทั้งสองนับเป็น Approved) · สัปดาห์ที่ยังมาไม่ถึงแสดง —",
  weekly: "จำนวนเฉพาะในสัปดาห์นั้น (จันทร์–อาทิตย์) · คลิกตัวเลขเพื่อดูรายการเอกสาร · 0 = ไม่มีในสัปดาห์นั้น · — = สัปดาห์ที่ยังมาไม่ถึง",
  cumulative: "ยอดสะสมตั้งแต่เริ่มโครงการจนถึงสิ้นสัปดาห์นั้น (เท่ากับเส้นในกราฟ) · — = สัปดาห์ที่ยังมาไม่ถึง",
};

export interface FlowBucket {
  /** "2026-49" (ISO week) or "Nov 26". */
  label: string;
  /** The period is (after, to]. */
  after: string;
  to: string;
  current: boolean;
  /** Counts inside the period and up to its end. Actuals are null in future periods. */
  per: Record<FlowKey, number | null>;
  cum: Record<FlowKey, number | null>;
}

function isoWeek(date: string) {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); // Thursday of that week
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const n = 1 + Math.round(((d.getTime() - jan4.getTime()) / 86_400_000 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-${String(n).padStart(2, "0")}`;
}

/** Documents planned / submitted / approved per week and cumulative. The range only sets how many weeks are shown. */
export function submissionFlow(codes: readonly string[] | undefined, range: TrendRange, scope: PlanScope): FlowBucket[] {
  const docs = docsOf(codes).filter(inPlanScope(scope));
  const periods: { after: string; to: string; label: string }[] = [];
  const sunday = addDaysIso(AS_OF, 6 - ((new Date(`${AS_OF}T00:00:00`).getDay() + 6) % 7));
  let back: number;
  if (range === "all") {
    let first = AS_OF;
    for (const d of docs) for (const x of [d.planDate, d.submitDate]) if (x && x < first) first = x;
    back = Math.max(12, Math.ceil(daysBetween(first, sunday) / 7));
  } else back = RANGE_WEEKS[range];
  for (let k = -back; k <= 4; k++) {
    const to = addDaysIso(sunday, k * 7);
    periods.push({ after: addDaysIso(to, -7), to, label: isoWeek(to) });
  }
  const count = (key: FlowKey, after: string, to: string) =>
    docs.filter((d) => { const x = FLOW_DATE[key](d); return !!x && x > after && x <= to; }).length;
  return periods.map(({ after, to, label }) => {
    const future = after >= AS_OF;
    const pick = (f: (key: FlowKey) => number) =>
      ({ plan: f("plan"), submitted: future ? null : f("submitted"), approved: future ? null : f("approved") });
    return { label, after, to, current: !future && to >= AS_OF, per: pick((k) => count(k, after, to)), cum: pick((k) => count(k, "", to)) };
  });
}

// ---------- Work progress next to document progress (Document Status page) ----------
export interface CompareBucket {
  label: string;
  to: string;
  current: boolean;
  /** Cumulative %. Actuals are null in future months. */
  work: { plan: number; actual: number | null };
  /** RFI only (owner, Dec 2026: RFI says the most about money and site progress). Planned RFIs. */
  docs: { plan: number; actual: number | null };
  /** RFIs planned / submitted inside the month. */
  per: { plan: number; submitted: number | null };
  /** MOCK: average head count per day in the month, summed over the projects (Daily Report). Null in future months. */
  manpower: number | null;
  /** MOCK: money spent, cumulative % of the summed budget (finance source TBD). Null in future months. */
  spend: number | null;
}

/**
 * Monthly S-curves on one 0-100 % scale, over the whole life of the selected projects.
 * Work = construction progress, weighted by budget. Documents = cumulative / all documents that HAVE a plan date
 * (documents without a plan are left out, so both sides compare like with like).
 */
export function progressCompare(codes?: readonly string[]): CompareBucket[] {
  const projects = PROJECTS.filter((p) => !codes || codes.includes(p.code));
  if (!projects.length) return [];
  const docs = docsOf(codes).filter(inPlanScope("planned")).filter(isRfi);
  const nowMonth = AS_OF.slice(0, 7);
  const marks = [nowMonth, ...projects.flatMap((p) => [p.start.slice(0, 7), p.finish.slice(0, 7)]), ...docs.map((d) => d.planDate!.slice(0, 7))].sort();
  const months = [marks[0]!];
  while (months[months.length - 1]! < marks[marks.length - 1]!) months.push(addDaysIso(monthEnd(months[months.length - 1]!), 1).slice(0, 7));

  const budget = projects.reduce((a, p) => a + p.budgetMB, 0);
  const workAt = (month: string, pick: "plan" | "actual") =>
    projects.reduce((sum, p) => {
      if (month < p.curve[0]!.month) return sum;
      const c = p.curve.find((x) => x.month === month);
      const v = c ? (pick === "plan" ? c.plan : (c.actual ?? 0)) : pick === "plan" ? 100 : (currentPoint(p).actual ?? 0);
      return sum + v * p.budgetMB;
    }, 0) / budget;
  const n = Math.max(1, docs.length);

  return months.map((month) => {
    const to = monthEnd(month);
    const future = month > nowMonth;
    const sent = (d: ConzolDoc) => !!d.submitDate && d.submitDate <= AS_OF;
    return {
      label: fmtMonth(month),
      to,
      current: month === nowMonth,
      work: { plan: workAt(month, "plan"), actual: future ? null : workAt(month, "actual") },
      docs: {
        plan: (docs.filter((d) => d.planDate! <= to).length / n) * 100,
        actual: future ? null : (docs.filter((d) => sent(d) && d.submitDate! <= to).length / n) * 100,
      },
      per: {
        plan: docs.filter((d) => d.planDate!.slice(0, 7) === month).length,
        submitted: future ? null : docs.filter((d) => sent(d) && d.submitDate!.slice(0, 7) === month).length,
      },
      manpower: future ? null : projects.reduce((a, p) => a + (month <= p.finish.slice(0, 7) ? mockManpower(p, month) : 0), 0),
      spend: future ? null : projects.reduce((a, p) => {
        if (month < p.curve[0]!.month) return a;
        const c = p.curve.find((x) => x.month === month);
        const act = c ? (c.actual ?? 0) : (currentPoint(p).actual ?? 0);
        return a + mockSpendPct(p, act) * p.budgetMB;
      }, 0) / budget,
    };
  });
}

/** RFI raised (cumulative % of the project's RFIs) next to construction progress (actual %), month by month. */
export function rfiVsProgress(code: string, months = 8) {
  const p = PROJECTS.find((x) => x.code === code);
  const rfi = DOCS.filter((d) => d.projectCode === code && isRfi(d));
  const n = Math.max(1, rfi.length);
  return lastMonths(months).map((m) => {
    const me = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0);
    const end = `${m}-${String(me.getDate()).padStart(2, "0")}`;
    const pt = p?.curve.find((c) => c.month === m);
    return { month: m, rfiPct: (rfi.filter((d) => d.submitDate && d.submitDate <= end).length / n) * 100, actual: pt?.actual ?? null };
  });
}

/**
 * Additional Cost / Additional Time from the documents (NCR, CAR, FCR, DCR, ECN, VO), relative to the project itself
 * (owner, Dec 2026: the risk matrix reads in %): cost ÷ budget, days ÷ planned duration (start → handover).
 */
export const additionalPct = (p: Project, costMB: number, days: number) => ({
  costPct: (costMB / p.budgetMB) * 100,
  timePct: (days / Math.max(1, daysBetween(p.start, p.finish))) * 100,
});
/** Project size by budget (MB), owner Dec 2026: S up to 100 · M up to 500 · L above 500. */
export type ProjectSize = "S" | "M" | "L";
export const PROJECT_SIZES: { size: ProjectSize; label: string }[] = [
  { size: "S", label: "S ≤ 100 MB" }, { size: "M", label: "M 100–500 MB" }, { size: "L", label: "L > 500 MB" },
];
export const projectSize = (budgetMB: number): ProjectSize => (budgetMB <= 100 ? "S" : budgetMB <= 500 ? "M" : "L");

/** Cost split for the VP table: quality (NCR+CAR) · change (FCR+DCR+ECN+VO) · rework, each in MB and % of budget. */
export function costSplit(h: ProjectHealth) {
  const q = h.cost.NCR + h.cost.CAR;
  const c = h.cost.FCR + h.cost.DCR + h.cost.ECN + h.cost.VO;
  const r = h.cost.Rework;
  const pct = (v: number) => (v / h.project.budgetMB) * 100;
  return { quality: q, qualityPct: pct(q), change: c, changePct: pct(c), rework: r, reworkPct: pct(r) };
}

const addDaysIso = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// ---------- Punchlist (MOCK until a punch register is connected) ----------
/** Closed ÷ total per category A/B/C for one project (empty list = punch walk not started). */
export function punchStats(code: string) {
  const items = punchWhere({ codes: [code] }); // CE / ME / EE only, so Overview and Execution agree
  return {
    total: items.length,
    closed: items.filter((p) => p.closed).length,
    byCat: PUNCH_CATS.map((cat) => {
      const c = items.filter((p) => p.category === cat);
      return { cat, total: c.length, closed: c.filter((p) => p.closed).length };
    }) as { cat: PunchCat; total: number; closed: number }[],
  };
}


/** Fixed axis limits from the full history, so a range button never rescales the bars. Both axes get the same
 *  number of intervals, so every gridline reads on the left (cumulative) and on the right (weekly). */
export const FLOW_AXIS_STEPS = 5;
export function flowAxis(full: FlowBucket[]) {
  let cum = 0, per = 0;
  for (const b of full) for (const k of FLOW_KEYS) { cum = Math.max(cum, b.cum[k] ?? 0); per = Math.max(per, b.per[k] ?? 0); }
  const nice = (v: number) => {
    const raw = Math.max(v, 1) / FLOW_AXIS_STEPS, p = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw)!;
    return { max: step * FLOW_AXIS_STEPS, ticks: Array.from({ length: FLOW_AXIS_STEPS + 1 }, (_, i) => step * i) };
  };
  return { cum: nice(cum), per: nice(per) };
}

// ---------- Execution · Control: ITP / RFI inspection register ----------
// Source: the contractors' status file (ITP / RFI rows, no dates). Overdue / pending are NOT derivable here, so none is defined.
export const INSPECTION_RESULTS: InspectionResult[] = ["REJECT", "NOTYET", "ONGOING", "DONE"];
export const RESULT_LABEL: Record<InspectionResult, string> = { REJECT: "Reject", ONGOING: "On Process", NOTYET: "Pending", DONE: "Done" };
export type InspectionDisc = "CE" | "ME" | "EE";
export const INSPECTION_DISCS: InspectionDisc[] = ["CE", "ME", "EE"];

/** One filter for every table, chart and for the record list behind each number. */
export interface InspectionQuery {
  projectCode?: string; discipline?: InspectionDisc; company?: string; kind?: InspectionKind;
  result?: InspectionResult; registerStatus?: InspectionRecord["registerStatus"];
}
export const matchInspection = (q: InspectionQuery) => (r: InspectionRecord) =>
  (!q.projectCode || r.projectCode === q.projectCode) && (!q.discipline || r.discipline === q.discipline) &&
  (!q.company || r.company === q.company) && (!q.kind || r.kind === q.kind) &&
  (!q.result || r.result === q.result) && (!q.registerStatus || r.registerStatus === q.registerStatus);
export const inspectionRows = (d: InspectionData, q: InspectionQuery = {}) => d.records.filter(matchInspection(q));

export type ResultCounts = Record<InspectionResult, number> & { total: number; notDone: number };
export function resultCounts(rows: readonly InspectionRecord[]): ResultCounts {
  const c: ResultCounts = { REJECT: 0, ONGOING: 0, NOTYET: 0, DONE: 0, total: rows.length, notDone: 0 };
  for (const r of rows) c[r.result]++;
  c.notDone = c.total - c.DONE;
  return c;
}

/** Global project scope → inspection data. Projects the app does not know (real register) are always kept. */
export function scopeInspection(d: InspectionData, inScope: (code: string) => boolean): InspectionData {
  const known = new Set(PROJECTS.map((p) => p.code));
  const ok = (code: string) => !known.has(code) || inScope(code);
  return { ...d, projects: d.projects.filter((p) => ok(p.code)), records: d.records.filter((r) => ok(r.projectCode)), rfiPlan: d.rfiPlan.filter((x) => ok(x.projectCode)) };
}

const byNotDone = <T extends { results: ResultCounts }>(a: T, b: T) => b.results.notDone - a.results.notDone || b.results.total - a.results.total;

/** Inspection results per company, most unfinished work first (who has work stuck). */
export function companyResults(d: InspectionData, q: InspectionQuery = {}) {
  const rows = inspectionRows(d, q);
  return [...new Set(rows.map((r) => r.company))]
    .map((company) => {
      const mine = rows.filter((r) => r.company === company);
      return { company, discipline: mine[0]!.discipline, results: resultCounts(mine) };
    })
    .sort(byNotDone);
}

/** RFI raised ÷ planned, only where the source has a plan (never 0% for "no plan"). Furthest behind first. */
export function rfiVsPlan(d: InspectionData, q: InspectionQuery = {}) {
  return d.rfiPlan
    .filter((x) => x.plan > 0 && (!q.projectCode || x.projectCode === q.projectCode) && (!q.discipline || d.discipline[x.company] === q.discipline))
    .map((x) => {
      const actual = inspectionRows(d, { projectCode: x.projectCode, company: x.company, kind: "RFI" }).length;
      return { ...x, discipline: d.discipline[x.company], actual, pct: actual / x.plan };
    })
    .sort((a, b) => a.pct - b.pct);
}

export interface InspectionLine {
  plan: number | null; rfi: number; pct: number | null; open: number; closed: number;
  itpPlan: number | null; itp: number; itpPct: number | null;
  results: ResultCounts; itpResults: ResultCounts; rfiResults: ResultCounts;
}
function inspectionLine(rows: readonly InspectionRecord[], plan: number, itpPlan = 0): InspectionLine {
  const rfi = rows.filter((r) => r.kind === "RFI");
  const itp = rows.filter((r) => r.kind === "ITP");
  return {
    plan: plan > 0 ? plan : null, rfi: rfi.length, pct: plan > 0 ? rfi.length / plan : null,
    // Open / Closed count RFI only: every ITP stays OPEN in the source.
    open: rfi.filter((r) => r.registerStatus === "OPEN").length, closed: rfi.filter((r) => r.registerStatus === "CLOSED").length,
    itpPlan: itpPlan > 0 ? itpPlan : null, itp: itp.length, itpPct: itpPlan > 0 ? itp.length / itpPlan : null,
    results: resultCounts(rows), itpResults: resultCounts(itp), rfiResults: resultCounts(rfi),
  };
}

/** Contractor follow-up table: Total, Reject, On process (On Process+Pending), Open RFI, Close %, Need action (Reject+On Process). */
export function contractorFollowUp(d: InspectionData, q: InspectionQuery = {}) {
  const rows = inspectionRows(d, q);
  return [...new Set(rows.map((r) => r.company))]
    .map((company) => {
      const mine = rows.filter((r) => r.company === company);
      const rfi = mine.filter((r) => r.kind === "RFI");
      const res = resultCounts(mine);
      const openRfi = rfi.filter((r) => r.registerStatus === "OPEN").length;
      const closedRfi = rfi.length - openRfi;
      const onProcess = res.ONGOING + res.NOTYET;
      const needAction = res.REJECT + res.ONGOING;
      return {
        company,
        discipline: mine[0]!.discipline,
        total: res.total,
        reject: res.REJECT,
        onProcess,
        openRfi,
        closePct: rfi.length ? closedRfi / rfi.length : null,
        needAction,
      };
    })
    .sort((a, b) => b.needAction - a.needAction || b.reject - a.reject || b.total - a.total);
}
/** Project × company matrix: RFI vs plan, RFI open/closed, ITP raised and inspection results. */
export function inspectionMatrix(d: InspectionData, q: InspectionQuery = {}) {
  return d.projects.filter((p) => !q.projectCode || p.code === q.projectCode).map((project) => {
    const rows = inspectionRows(d, { projectCode: project.code, discipline: q.discipline });
    const planOf = (company?: string) => d.rfiPlan.filter((x) => x.projectCode === project.code && (company ? x.company === company : !q.discipline || d.discipline[x.company] === q.discipline)).reduce((s, x) => s + x.plan, 0);
    const companies = [...new Set(rows.map((r) => r.company))]
      .map((company) => {
        const mine = rows.filter((r) => r.company === company);
        return { company, discipline: mine[0]!.discipline, ...inspectionLine(mine, planOf(company)) };
      })
      .sort((a, b) => b.results.notDone - a.results.notDone || b.results.total - a.results.total);
    return { project, total: inspectionLine(rows, planOf()), companies };
  });
}

/** Project × discipline matrix (CE / ME / EE): matches Quality, Change and Punchlist detail tables. */
export function inspectionMatrixByDiscipline(d: InspectionData, q: InspectionQuery = {}) {
  const discs = INSPECTION_DISCS.filter((disc) => !q.discipline || disc === q.discipline);
  return d.projects.filter((p) => !q.projectCode || p.code === q.projectCode).map((project) => {
    const rows = inspectionRows(d, { projectCode: project.code, discipline: q.discipline });
    const planOf = (discipline?: InspectionDisc) =>
      d.rfiPlan
        .filter((x) => x.projectCode === project.code && (discipline ? d.discipline[x.company] === discipline : !q.discipline || d.discipline[x.company] === q.discipline))
        .reduce((s, x) => s + x.plan, 0);
    const itpPlanOf = (list: readonly InspectionRecord[]) =>
      [...new Set(list.map((r) => r.company))].reduce((s, c) => s + (d.itpPlan[c] ?? 0), 0);
    const byDisc = discs.map((discipline) => {
      const mine = rows.filter((r) => r.discipline === discipline);
      return { discipline, ...inspectionLine(mine, planOf(discipline), itpPlanOf(mine)) };
    });
    return { project, total: inspectionLine(rows, planOf(), itpPlanOf(rows)), byDisc };
  });
}

/** ITP raised vs plan per discipline → company. The ITP plan is per company (not per project), so it is hidden for one project. */
export function itpVsPlan(d: InspectionData, q: InspectionQuery = {}) {
  const itp = inspectionRows(d, { ...q, kind: "ITP" });
  const companies = [...new Set([...Object.keys(d.itpPlan), ...itp.map((r) => r.company)])];
  return INSPECTION_DISCS.filter((disc) => !q.discipline || q.discipline === disc).map((discipline) => {
    const lines = companies
      .filter((c) => (d.discipline[c] ?? itp.find((r) => r.company === c)?.discipline) === discipline)
      .map((company) => {
        const mine = itp.filter((r) => r.company === company);
        const plan = q.projectCode ? null : d.itpPlan[company] ?? 0;
        return { company, plan, actual: mine.length, diff: plan === null ? null : mine.length - plan, results: resultCounts(mine) };
      })
      .filter((l) => !q.projectCode || l.actual > 0);
    const plan = q.projectCode ? null : lines.reduce((s, l) => s + (l.plan ?? 0), 0);
    const actual = lines.reduce((s, l) => s + l.actual, 0);
    return { discipline, plan, actual, diff: plan === null ? null : actual - plan, results: resultCounts(lines.flatMap((l) => itp.filter((r) => r.company === l.company))), lines };
  });
}

// ---------- Execution · Corrective: NCR / CAR by project and discipline ----------
// Source: ConZol register for the counts; Impact (cost, days) is read from the PDFs by OCR (MOCK until OCR exists).
// Rows show CE / ME / EE only (owner: IC and GEN are not listed), so a project total is the sum of those three.
export interface CorrectiveLine { ncr: IssueCounts; car: IssueCounts; costMB: number; delayDays: number }
function correctiveLine(list: Issue[]): CorrectiveLine {
  const ncr = issueCounts(list.filter((i) => i.type === "NCR")), car = issueCounts(list.filter((i) => i.type === "CAR"));
  return { ncr, car, costMB: ncr.costMB + car.costMB, delayDays: ncr.delayDays + car.delayDays };
}
export const correctiveOverdue = (l: CorrectiveLine) => l.ncr.overdue + l.car.overdue;
export function correctiveRows(codes: readonly string[], disc?: InspectionDisc) {
  const discs = INSPECTION_DISCS.filter((d) => !disc || d === disc);
  return codes.flatMap((code) => {
    const project = PROJECTS.find((p) => p.code === code);
    if (!project) return [];
    const byDisc = discs.map((discipline) => ({ discipline, ...correctiveLine(issuesWhere({ codes: [code], types: QUALITY_TYPES, discipline })) }));
    const total = correctiveLine(discs.flatMap((discipline) => issuesWhere({ codes: [code], types: QUALITY_TYPES, discipline })));
    return [{ project, total, byDisc }];
  });
}

// ---------- Execution · Control: discipline summary (ITP + RFI plan vs actual & closure) ----------
export function controlByDiscipline(d: InspectionData, q: InspectionQuery = {}) {
  const itpGroups = itpVsPlan(d, q);
  return INSPECTION_DISCS.filter((disc) => !q.discipline || q.discipline === disc).map((discipline) => {
    const itp = itpGroups.find((g) => g.discipline === discipline);
    const rfi = inspectionRows(d, { ...q, kind: "RFI", discipline });
    const rfiPlanRaw = d.rfiPlan
      .filter((x) => (!q.projectCode || x.projectCode === q.projectCode) && d.discipline[x.company] === discipline)
      .reduce((s, x) => s + x.plan, 0);
    const rfiPlan = rfiPlanRaw > 0 ? rfiPlanRaw : null;
    const itpPlan = itp?.plan ?? null;
    const itpActual = itp?.actual ?? 0;
    const rfiClosed = rfi.filter((r) => r.registerStatus === "CLOSED").length;
    const rfiOpen = rfi.length - rfiClosed;
    return {
      discipline,
      itpPlan,
      itpActual,
      itpPct: itpPlan && itpPlan > 0 ? itpActual / itpPlan : null,
      rfiPlan,
      rfiActual: rfi.length,
      rfiPct: rfiPlan ? rfi.length / rfiPlan : null,
      rfiClosed,
      rfiOpen,
      results: resultCounts(inspectionRows(d, { ...q, discipline })),
    };
  });
}

// ---------- Execution · Change: FCR / DCR / ECN / VO by project and discipline ----------
// Source: ConZol register for the counts; Impact (cost, days) is read from PDFs by OCR (MOCK until OCR exists).
export interface ChangeLine {
  fcr: IssueCounts; dcr: IssueCounts; ecn: IssueCounts; vo: IssueCounts;
  total: number; open: number; closed: number; overdue: number; costMB: number; delayDays: number;
}
function changeLine(list: Issue[]): ChangeLine {
  const fcr = issueCounts(list.filter((i) => i.type === "FCR"));
  const dcr = issueCounts(list.filter((i) => i.type === "DCR"));
  const ecn = issueCounts(list.filter((i) => i.type === "ECN"));
  const vo = issueCounts(list.filter((i) => i.type === "VO"));
  const all = [fcr, dcr, ecn, vo];
  return {
    fcr, dcr, ecn, vo,
    total: all.reduce((s, x) => s + x.total, 0),
    open: all.reduce((s, x) => s + x.open, 0),
    closed: all.reduce((s, x) => s + x.closed, 0),
    overdue: all.reduce((s, x) => s + x.overdue, 0),
    costMB: all.reduce((s, x) => s + x.costMB, 0),
    delayDays: all.reduce((s, x) => s + x.delayDays, 0),
  };
}
export function changeRows(codes: readonly string[], disc?: InspectionDisc) {
  const discs = INSPECTION_DISCS.filter((d) => !disc || d === disc);
  return codes.flatMap((code) => {
    const project = PROJECTS.find((p) => p.code === code);
    if (!project) return [];
    const byDisc = discs.map((discipline) => ({ discipline, ...changeLine(issuesWhere({ codes: [code], types: CHANGE_TYPES, discipline })) }));
    const total = changeLine(discs.flatMap((discipline) => issuesWhere({ codes: [code], types: CHANGE_TYPES, discipline })));
    return [{ project, total, byDisc }];
  });
}

// ---------- Execution · Punchlist: A / B / C by project and discipline ----------
// Source: MOCK until site punch walk / commissioning register is connected.
export interface PunchCatCount { total: number; closed: number; open: number }
export interface PunchLine { A: PunchCatCount; B: PunchCatCount; C: PunchCatCount; total: number; closed: number; open: number; closePct: number | null }
function punchLine(items: readonly PunchItem[]): PunchLine {
  const cat = (c: PunchCat): PunchCatCount => {
    const m = items.filter((x) => x.category === c);
    const closed = m.filter((x) => x.closed).length;
    return { total: m.length, closed, open: m.length - closed };
  };
  const A = cat("A"), B = cat("B"), C = cat("C");
  const total = A.total + B.total + C.total;
  const closed = A.closed + B.closed + C.closed;
  return { A, B, C, total, closed, open: total - closed, closePct: total ? closed / total : null };
}
export type PunchStatus = "Open" | "Closed";
export const punchStatus = (p: PunchItem): PunchStatus => (p.closed ? "Closed" : "Open");
/** Days past the required complete date (0 = closed or not due yet). */
export const punchOverdueDays = (p: PunchItem) => (p.closed ? 0 : Math.max(0, daysBetween(p.dueDate, AS_OF)));
export function punchWhere(q: { codes?: readonly string[]; discipline?: InspectionDisc; category?: PunchCat; closed?: boolean } = {}): PunchItem[] {
  return PUNCH.filter((p) =>
    (!q.codes || q.codes.includes(p.projectCode)) &&
    (!q.discipline ? (p.discipline === "CE" || p.discipline === "ME" || p.discipline === "EE") : p.discipline === q.discipline) &&
    (!q.category || p.category === q.category) &&
    (q.closed === undefined || p.closed === q.closed),
  );
}
export function punchRows(codes: readonly string[], disc?: InspectionDisc) {
  const discs = INSPECTION_DISCS.filter((d) => !disc || d === disc);
  return codes.flatMap((code) => {
    const project = PROJECTS.find((p) => p.code === code);
    if (!project) return [];
    const byDisc = discs.map((discipline) => ({ discipline, ...punchLine(punchWhere({ codes: [code], discipline })) }));
    const total = punchLine(punchWhere({ codes: [code], discipline: disc }));
    return [{ project, total, byDisc }];
  });
}
export function punchPortfolioSummary(codes: readonly string[], disc?: InspectionDisc) {
  return punchLine(punchWhere({ codes, discipline: disc }));
}

/** Per-project ITP / RFI summary for the compact overview table: ITP plan + actual, then RFI plan + actual + results.
 *  Results and Done % count RFI ONLY (owner, Dec 2026): an ITP just sets which points must be inspected.
 *  Done % is null when no RFI was raised (never 0%).
 *  Plan = what the status file holds, null = no plan (never 0%). RFI plan is per project × company, so it sums per project.
 *  ITP plan is per company only (a company can work on several projects), so it has no per-project value; the totals
 *  carry it only when `whole` = the data still holds every project of the register (no scope narrowing). */
export function inspectionProjectSummary(d: InspectionData, whole = false) {
  const planOrNull = (n: number) => (n > 0 ? n : null);
  const line = (records: readonly InspectionRecord[], rfiPlan: InspectionData["rfiPlan"]) => {
    const results = resultCounts(records.filter((r) => r.kind === "RFI"));
    return {
      itp: records.length - results.total,
      rfi: results.total,
      rfiPlan: planOrNull(rfiPlan.reduce((s, x) => s + x.plan, 0)),
      results,
      donePct: results.total ? results.DONE / results.total : null,
    };
  };
  return {
    rows: d.projects.map((project) => ({
      project,
      ...line(inspectionRows(d, { projectCode: project.code }), d.rfiPlan.filter((x) => x.projectCode === project.code)),
    })),
    totals: {
      ...line(d.records, d.rfiPlan),
      itpPlan: whole ? planOrNull(Object.values(d.itpPlan).reduce((s, n) => s + n, 0)) : null,
    },
  };
}

/** Issue counts split by document type and non-overlapping status: closed, onProcess (open & not overdue), overdue. */
export function issueStatusByType(codes: readonly string[], types: readonly IssueType[]) {
  return types.map((type) => {
    const list = issuesWhere({ codes, types: [type] });
    const c = issueCounts(list);
    return {
      type,
      total: c.total,
      closed: c.closed,
      open: c.open,
      onProcess: Math.max(0, c.open - c.overdue),
      overdue: c.overdue,
      costMB: c.costMB,
      delayDays: c.delayDays,
    };
  });
}
