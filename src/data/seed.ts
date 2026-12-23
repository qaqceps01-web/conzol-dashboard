// MOCK SEED — deterministic, fictional data shaped like the real sources.
// Real ConZol exports / OCR output must never be committed (keep them in data/private/).
import {
  type ConzolDoc,
  type DailyReport,
  type Discipline,
  type Issue,
  type IssueStatus,
  type IssueType,
  type KeyDrawing,
  type Party,
  type Project,
  type PunchItem,
  type Rework,
  type PlantCode,
  type ProjectCategory,
  type RealProject,
} from "./types";

/**
 * Real project list (names, plant, category only), when data/private/projects.json exists. Vite resolves the glob;
 * node scripts (data:check) have no import.meta.glob, so they fall back to the fictional list below.
 */
function loadRealProjects(): RealProject[] | undefined {
  try {
    return Object.values(import.meta.glob<RealProject[]>("/data/private/projects.json", { eager: true, import: "default" }))[0];
  } catch {
    return undefined;
  }
}
export const REAL_PROJECTS = loadRealProjects();

export const AS_OF = "2026-11-30";

// On-screen source notes: what is real depends on what data/private/projects.json carries.
const REPORT_DATE = REAL_PROJECTS?.find((r) => r.report)?.report?.asOf;
export const PLAN_NOTE = REPORT_DATE
  ? `% งานจริง % แผน และเดือนส่งมอบ จาก Project Summary (${REPORT_DATE}) · รูปเส้นและวันเริ่มเป็นข้อมูลตัวอย่าง จำนวนวันที่ช้าจึงเป็นค่าประมาณ จนกว่าจะมีโมดูล Planning`
  : "แผนเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning";
export const BUDGET_NOTE = REAL_PROJECTS?.length && REAL_PROJECTS.every((r) => r.budgetMB)
  ? "" : "งบเป็นข้อมูลตัวอย่าง ขนาดช่องจึงยังไม่ใช่ขนาดโครงการจริง";
export const HEADER_NOTE = REPORT_DATE
  ? `รายชื่อ ความคืบหน้า และกำหนดส่งมอบเป็นข้อมูลจริง (${REPORT_DATE}) · ตัวเลขอื่นเป็นข้อมูลตัวอย่าง (mock)`
  : REAL_PROJECTS?.length ? "รายชื่อโครงการจริง · ตัวเลขเป็นข้อมูลตัวอย่าง (mock)" : "ข้อมูลตัวอย่าง (mock data)";

// ---------- deterministic helpers ----------
let state = 20261130;
function rnd(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const rf = (a: number, b: number) => a + rnd() * (b - a);
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rnd() * arr.length)]!;
}
const DAY = 86_400_000;
export const toDate = (s: string) => new Date(`${s}T00:00:00`);
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const addDays = (s: string, n: number) => iso(new Date(toDate(s).getTime() + n * DAY));
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY);
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// ---------- projects ----------
type Def = [code: string, name: string, plant: PlantCode, cat: ProjectCategory, budget: number, start: string, months: number, risk: number, pm: string, ctr: string];
const DEFS: Def[] = [
  ["STSBPP", "STS 9.9 MW Biomass Power Plant", "STS", "Power Plant", 1450, "2026-02-01", 20, 1.35, "Somchai K.", "SKK"],
  ["SKK-KK3", "Kiln Line 3 (KK3) Upgrade", "SKK", "Cement", 980, "2025-11-01", 18, 1.1, "Narin P.", "TCC"],
  ["SKW-LC3", "LC3 Grinding Cement", "SKW", "Cement", 760, "2026-01-15", 16, 0.8, "Pimchanok S.", "NAW"],
  ["STL-WHR", "Waste Heat Recovery Power Plant", "STL", "Power Plant", 1220, "2025-09-01", 22, 1.5, "Anucha T.", "PSE"],
  ["SLP-SOL", "Solar Roof 0.97 MWp", "SLP", "Solar", 48, "2026-06-01", 7, 0.7, "Kanya R.", "SLR"],
  ["SKW-BYP", "Kiln Bypass System", "SKW", "Cement", 310, "2026-03-01", 12, 1.2, "Wichai M.", "TCC"],
  ["SKK-CMR", "Coal Mill Revamp", "SKK", "Cement", 220, "2026-04-01", 10, 0.65, "Narin P.", "SKK"],
  ["SKW-CLR", "Clinker Cooler Retrofit", "SKW", "Cement", 540, "2025-12-01", 15, 0.95, "Pimchanok S.", "NAW"],
  ["STS-SUB", "Substation 115 kV", "STS", "Other", 185, "2026-05-01", 11, 0.9, "Somchai K.", "PSE"],
  ["STL-AFF", "Alternative Fuel Feeding", "STL", "Cement", 265, "2026-02-15", 13, 1.0, "Anucha T.", "SKK"],
  ["SLP-SIL", "Cement Silo & Packing", "SLP", "Cement", 430, "2025-10-01", 17, 0.75, "Kanya R.", "TCC"],
  ["EXT-WTP", "Water Treatment Plant", "EXT", "Other", 120, "2026-07-01", 9, 0.85, "Wichai M.", "NAW"],
  ["SKW-RDF", "RDF Feeding System", "SKW", "Cement", 350, "2026-01-01", 14, 1.25, "Pimchanok S.", "TCC"],
  ["SKK-SOL", "Floating Solar 8 MWp", "SKK", "Solar", 260, "2026-03-15", 11, 0.8, "Narin P.", "SLR"],
  ["STL-DUST", "Dust Collector Upgrade", "STL", "Cement", 150, "2026-04-15", 10, 1.15, "Anucha T.", "PSE"],
  ["STS-ASH", "Ash Handling System", "STS", "Other", 95, "2026-06-15", 8, 0.7, "Somchai K.", "NAW"],
];

const logistic = (x: number) => {
  const f = (t: number) => 1 / (1 + Math.exp(-9 * (t - 0.5)));
  return (f(x) - f(0)) / (f(1) - f(0));
};
const addMonths = (s: string, n: number) => {
  const d = toDate(s);
  return iso(new Date(d.getFullYear(), d.getMonth() + n, d.getDate()));
};

// With the real list, its names / plant / category replace the fictional ones row by row; contractor stays MOCK, and
// so do PM, budget and schedule unless the list carries them. Real projects beyond the mock rows reuse a row of their category.
const ROWS: Def[] = REAL_PROJECTS?.length
  ? REAL_PROJECTS.map((r, i) => {
      const d = DEFS[i] ?? DEFS.find((x) => x[3] === r.category) ?? DEFS[i % DEFS.length]!;
      return [r.code, r.name, r.plant, r.category, r.budgetMB ?? d[4], d[5], d[6], d[7], r.pm ?? d[8], d[9]];
    })
  : DEFS;
const RISK: Record<string, number> = Object.fromEntries(ROWS.map((d) => [d[0], d[7]]));

/**
 * S-curve of a project in the Project Summary report. Real: actual %, plan % (= progress − delay) and the finish month.
 * The report has one snapshot, so the start date and the shape of both curves are MOCK, bent to pass through the real
 * values at AS_OF (the snapshot is a few weeks later than AS_OF; it is shown as the latest known progress).
 */
function reportSchedule(rep: NonNullable<RealProject["report"]>, mockMonths: number) {
  const [y, m] = rep.due.split("-").map(Number);
  const finish = iso(new Date(y!, m!, 0));
  const planNow = round(Math.min(100, Math.max(0, rep.progress - rep.delay)), 1);
  // Long enough that at least 60% of the time has passed: the reported plans are all past mid-way.
  const total = Math.max(Math.round(mockMonths * 30.4), Math.ceil(Math.max(0, daysBetween(AS_OF, finish)) / 0.4));
  const start = addDays(finish, -total);
  const elapsed = daysBetween(start, AS_OF);
  const base = logistic(Math.min(1, elapsed / total));
  const bend = base < 1 && planNow < 100 ? Math.log(planNow / 100) / Math.log(base) : 1;
  const curve: Project["curve"] = [];
  for (let i = 0; ; i++) {
    const d = toDate(start);
    const end = iso(new Date(d.getFullYear(), d.getMonth() + i + 1, 0));
    const days = daysBetween(start, end);
    // A plan still under 100% after its due month (as reported) stays at the reported value until AS_OF.
    const raw = 100 * logistic(Math.min(1, days / total)) ** bend;
    const plan = end === AS_OF ? planNow : round(end < AS_OF ? Math.min(planNow, raw) : Math.max(planNow, raw), 1);
    const actual = end > AS_OF ? null : round(rep.progress * Math.min(1, days / elapsed) ** 1.5, 1);
    curve.push({ month: end.slice(0, 7), plan, actual });
    if (end >= finish && end >= AS_OF) break;
  }
  return { start, finish, curve };
}

export const PROJECTS: Project[] = ROWS.map(([code, name, plant, category, budgetMB, start, months, risk, pm, contractor], i) => {
  const finish = addMonths(start, months);
  const total = daysBetween(start, finish);
  const slip = Math.max(0, (risk - 0.78) * 0.16); // fraction of schedule lost; low-risk projects stay on plan
  const stretched = total / (1 - slip); // actual progress runs on a stretched timeline
  // Mock only: how long the curve keeps going. The app never shows or computes a finish date from it.
  const slipFinish = addDays(start, Math.round(stretched));
  const curve: Project["curve"] = [];
  const firstMonth = toDate(start);
  let lastActual = 0;
  for (let i = 0; ; i++) {
    const m = iso(new Date(firstMonth.getFullYear(), firstMonth.getMonth() + i + 1, 0)); // month end
    const days = daysBetween(start, m);
    const plan = round(logistic(Math.min(1, days / total)) * 100, 1);
    const trend = round(logistic(Math.min(1, days / stretched)) * 100, 1);
    if (m <= AS_OF || i === 0) {
      lastActual = round(Math.min(100, Math.max(0, trend + (rnd() - 0.5) * 1.2)), 1);
      curve.push({ month: m.slice(0, 7), plan, actual: lastActual });
    } else {
      curve.push({ month: m.slice(0, 7), plan, actual: null });
    }
    if (m >= finish && m >= slipFinish) break;
  }
  const rep = REAL_PROJECTS?.[i]?.report;
  return { code, name, plant, category, no: REAL_PROJECTS?.[i]?.no, pm, contractor, budgetMB, start, finish, curve, ...(rep && reportSchedule(rep, months)), mdlSubmitted: risk < 1.3 };
}).filter((p) => p.start <= AS_OF);

// ---------- quality & change documents (OCR-extracted from ConZol PDFs) ----------
const AREAS = ["Boiler House", "Turbine Hall", "Fuel Yard", "Cooling Tower", "Substation", "Pipe Rack", "Control Room", "Water Treatment", "Conveyor", "Silo"];
const ISSUE_SPEC: Record<IssueType, {
  n: [number, number]; cost: [number, number]; delay: [number, number]; lead: number;
  raisedBy: Party; approver: Party; titles: string[]; causes: string[]; stages: string[];
}> = {
  NCR: {
    n: [4, 10], cost: [0.03, 1.4], delay: [0, 12], lead: 14, raisedBy: "EPS Construction", approver: "EPS Construction",
    titles: ["Concrete honeycomb at column", "Rebar cover not as drawing", "Weld defect (RT reject)", "Anchor bolt misalignment", "Pipe slope not as isometric", "Cable tray support spacing", "Grout void under base plate", "Paint DFT below spec"],
    causes: ["Workmanship", "Material", "Method / Procedure", "Setting-out / Survey", "Design error"],
    stages: ["Issued to contractor", "Corrective action proposed", "Re-inspection", "Verified & closed"],
  },
  CAR: {
    n: [1, 4], cost: [0.01, 0.3], delay: [0, 4], lead: 10, raisedBy: "EPS Construction", approver: "EPS Construction",
    titles: ["Repeat NCR – concrete curing", "ITP hold point bypassed", "Uncalibrated torque wrench", "Material stored without protection", "Welder not qualified for WPS"],
    causes: ["Procedure not followed", "Repeat NCR", "Training / Competency", "Equipment calibration"],
    stages: ["Root cause requested", "Action plan submitted", "Effectiveness check", "Closed"],
  },
  FCR: {
    n: [2, 7], cost: [0.02, 0.8], delay: [0, 5], lead: 7, raisedBy: "Contractor", approver: "EPS Construction",
    titles: ["Reroute pipe to avoid beam clash", "Shift sleeve opening 150 mm", "Change cable route at pipe rack", "Relocate drain pit", "Adjust platform elevation +300"],
    causes: ["Site clash", "Existing condition", "Constructability"],
    stages: ["Submitted by contractor", "EPS Construction review", "EPS Engineering update DWG", "Latest DWG on ConZol"],
  },
  DCR: {
    n: [1, 6], cost: [0.1, 1.5], delay: [2, 10], lead: 10, raisedBy: "EPS Construction", approver: "EPS Engineering",
    titles: ["Add cable tray tier – ladder type", "Increase pump capacity", "Add access platform", "Change valve type to butterfly", "Add expansion joint"],
    causes: ["Scope gap", "Operability", "Design improvement"],
    stages: ["Submitted to Engineering", "Engineering review", "VR to Owner (spec impact)", "New Rev. DWG issued"],
  },
  ECN: {
    n: [1, 5], cost: [0.2, 2.0], delay: [0, 8], lead: 10, raisedBy: "EPS Engineering", approver: "EPS Engineering",
    titles: ["Footing size 1.5×1.5 → 1.8×1.8 (Rev.B)", "Revise steel member size", "Revise SLD breaker rating", "Revise P&ID control loop", "Update foundation load data"],
    causes: ["From DCR", "Vendor data change", "Design review finding", "From VO"],
    stages: ["ECN issued", "Contractor acknowledged", "Implemented on site", "Closed"],
  },
  VO: {
    n: [0, 3], cost: [1.0, 6.5], delay: [5, 25], lead: 20, raisedBy: "Owner", approver: "Owner",
    titles: ["Change pipe material to Owner standard", "Add redundancy pump set", "Extend scope – new MCC room", "Upgrade DCS to new version"],
    causes: ["Owner requirement", "Spec change", "Scope extension"],
    stages: ["VO raised by Owner", "Cost & time assessed", "Owner approved", "ECN issued"],
  },
};

const DISC_W: Discipline[] = ["CE", "CE", "CE", "ME", "ME", "EE", "EE", "IC", "GEN"];

export const ISSUES: Issue[] = [];
for (const p of PROJECTS) {
  const r = RISK[p.code]!;
  const elapsed = Math.max(30, daysBetween(p.start, AS_OF));
  const seq: Record<string, number> = {};
  for (const type of Object.keys(ISSUE_SPEC) as IssueType[]) {
    const s = ISSUE_SPEC[type];
    const n = Math.round(ri(s.n[0], s.n[1]) * r * Math.min(1, elapsed / 300));
    for (let i = 0; i < n; i++) {
      const discipline = pick(DISC_W);
      const key = `${type}-${discipline}`;
      seq[key] = (seq[key] ?? 0) + 1;
      const id = `${p.code}-EPS-${type}-${discipline}-${String(seq[key]).padStart(3, "0")}-001`;
      const raisedDate = addDays(AS_OF, -ri(2, Math.min(elapsed - 5, 260)));
      const dueDate = addDays(raisedDate, s.lead);
      const age = daysBetween(raisedDate, AS_OF);
      const closeP = (age > 45 ? 0.9 : age > 15 ? 0.55 : 0.15) / (r * r);
      const closed = rnd() < closeP;
      const rejected = !closed && type !== "NCR" && type !== "CAR" && rnd() < 0.06;
      let status: IssueStatus;
      let stageIdx: number;
      if (closed) { status = "Closed"; stageIdx = 3; }
      else if (rejected) { status = "Rejected"; stageIdx = 1; }
      else {
        stageIdx = Math.min(2, Math.floor(rnd() * 3));
        status = stageIdx === 0 ? "Open" : stageIdx === 1 ? "In review" : "Approved";
      }
      const specImpact = (type === "DCR" && rnd() < 0.3) || type === "VO";
      const stages = s.stages.slice();
      if (type === "DCR" && !specImpact) stages[2] = "Engineering update DWG";
      ISSUES.push({
        id, type, projectCode: p.code, discipline,
        area: pick(AREAS),
        title: pick(s.titles),
        raisedBy: s.raisedBy, approver: s.approver,
        raisedDate, dueDate,
        closedDate: closed ? addDays(raisedDate, Math.min(age, ri(3, s.lead + 12))) : undefined,
        status, stage: stages[stageIdx]!,
        cause: pick(s.causes),
        costMB: rejected ? 0 : round(rf(s.cost[0], s.cost[1]) * r * r * 0.55 * Math.sqrt(p.budgetMB / 500), 2),
        delayDays: rejected ? 0 : Math.round(rf(s.delay[0], s.delay[1]) * r),
        specImpact,
        ocrConfidence: round(rnd() < 0.18 ? rf(0.55, 0.8) : rf(0.82, 0.99), 2),
        pdf: `conzol://${p.code}/${type}/${id}.pdf`,
      });
    }
  }
  // link ECNs to DCR / VO of the same project
  const parents = ISSUES.filter((x) => x.projectCode === p.code && (x.type === "DCR" || x.type === "VO"));
  ISSUES.filter((x) => x.projectCode === p.code && x.type === "ECN").forEach((e, i) => {
    if (parents[i]) { e.linkedTo = parents[i].id; e.cause = parents[i].type === "VO" ? "From VO" : "From DCR"; }
  });
}

// ---------- rework database ----------
export const REWORK: Rework[] = [];
let rwSeq = 0;
for (const ncr of ISSUES.filter((x) => x.type === "NCR")) {
  if (rnd() > 0.65) continue;
  const mh = ri(16, 420);
  REWORK.push({
    id: `RW-${String(++rwSeq).padStart(4, "0")}`,
    projectCode: ncr.projectCode, discipline: ncr.discipline, ncrRef: ncr.id,
    description: `Rework: ${ncr.title}`,
    manHours: mh, costMB: round(mh * 0.00045 + rf(0, 0.25), 2),
    date: addDays(ncr.raisedDate, ri(1, 10)) > AS_OF ? AS_OF : addDays(ncr.raisedDate, ri(1, 10)),
  });
}

// ---------- ConZol document register ----------
const DOC_TYPES: { t: ConzolDoc["docType"]; w: number; label: string }[] = [
  { t: "DWG", w: 0.45, label: "Drawing" },
  { t: "MS", w: 0.12, label: "Method Statement" },
  { t: "ITP", w: 0.1, label: "Inspection & Test Plan" },
  { t: "MAT", w: 0.13, label: "Material Submittal" },
  { t: "RFI", w: 0.15, label: "Request for Inspection" },
  { t: "CAL", w: 0.05, label: "Calculation" },
];
export const DOCS: ConzolDoc[] = [];
for (const p of PROJECTS) {
  const r = RISK[p.code]!;
  const total = Math.round(p.budgetMB > 600 ? ri(180, 260) : p.budgetMB > 200 ? ri(90, 160) : ri(35, 70));
  const span = daysBetween(p.start, p.finish);
  const seq: Record<string, number> = {};
  // Area codes, assigned by position (no rnd() call, so the other mock numbers stay the same).
  const WBS_CODES = ["GNL", "FL1", "FL1.1", "FL2", "RF", "SB", "PIT", "TB"];
  for (let i = 0; i < total; i++) {
    let x = rnd(), dt = DOC_TYPES[0]!;
    for (const d of DOC_TYPES) { if ((x -= d.w) <= 0) { dt = d; break; } }
    const discipline = pick(DISC_W);
    const key = `${dt.t}${discipline}`;
    seq[key] = (seq[key] ?? 0) + 1;
    const docId = `${p.code}-${p.contractor}-EX${discipline}-${dt.t}-${String(seq[key]).padStart(4, "0")}`;
    const unplanned = rnd() < 0.08;
    const planDate = unplanned ? undefined : addDays(p.start, Math.round(Math.pow(rnd(), 1.1) * span * 0.85));
    const doc: ConzolDoc = {
      docId, projectCode: p.code, docType: dt.t, discipline,
      title: `${dt.label} – ${pick(AREAS)} ${String(ri(1, 40)).padStart(2, "0")}`,
      rev: "A", company: p.contractor, wbs: WBS_CODES[seq[`${dt.t}${discipline}`]! % WBS_CODES.length], planDate,
    };
    const ref = planDate ?? addDays(AS_OF, -ri(1, 120));
    const lag = Math.round(Math.pow(rnd(), 2) * 25 * r - 4);
    const submit = addDays(ref, lag);
    if (submit <= AS_OF && (unplanned || rnd() > 0.1 * r)) {
      doc.submitDate = submit;
      doc.dueDate = addDays(submit, dt.t === "RFI" ? 3 : 14);
      const age = daysBetween(submit, AS_OF);
      if (age > 6 && rnd() < Math.min(0.95, age / 40) / Math.sqrt(r)) {
        doc.returnDate = addDays(submit, Math.min(age, ri(2, 18)));
        const q = rnd();
        doc.returnCode = q < 0.6 ? "A" : q < 0.9 ? "B" : q < 0.98 ? "C" : "D";
        if ((doc.returnCode === "A" || doc.returnCode === "B") && rnd() < 0.25) doc.rev = "B";
      }
      if (dt.t === "DWG") {
        const ok = doc.returnCode === "A" || doc.returnCode === "B";
        doc.issueFor = ok && rnd() > 0.15 * r ? "IFC" : rnd() < 0.5 ? "IFR" : "IFA";
        doc.toSite = doc.issueFor !== "IFC" && rnd() < 0.3 * r;
      }
    } else if (dt.t === "DWG") {
      doc.issueFor = "IFA";
    }
    DOCS.push(doc);
  }
}

// ---------- key drawings (milestones per discipline) ----------
// CE and EE lists = the owner's key drawings (highlighted in the MDL template, Dec 2026). ME keeps the earlier list.
const KEY_LIB: Record<KeyDrawing["discipline"], [string, string][]> = {
  CE: [["TS", "Topography Survey Report"], ["AG", "Architectural Drawing - General Notes"], ["SG", "Structural Drawing - General Notes"], ["CV", "Civil Drawing"]],
  ME: [["FS", "Flow Sheet"], ["ML", "Machine List"], ["PR", "Process Requirement"], ["GA", "General Arrangement"], ["LD", "Load Data"], ["FD", "Foundation Data"]],
  EE: [["SLD", "Single Line Diagram"], ["IO", "IO List"], ["CL", "Cable List"], ["ID", "Interlocking Diagram"], ["SL", "Substation Layout"], ["PID", "P&ID Diagram"]],
};
export const KEY_DRAWINGS: KeyDrawing[] = [];
for (const p of PROJECTS) {
  const r = RISK[p.code]!;
  const span = daysBetween(p.start, p.finish);
  for (const discipline of ["CE", "ME", "EE"] as const) {
    KEY_LIB[discipline].forEach(([code, name], i) => {
      const planDate = addDays(p.start, Math.round(span * (0.05 + i * 0.07 + (discipline === "EE" ? 0.08 : discipline === "ME" ? 0.03 : 0))) + ri(-5, 5));
      const sheets = ri(2, 8);
      const gap = ri(5, 20); // days between the plan dates of consecutive sheets
      const plans = Array.from({ length: sheets }, (_, k) => addDays(planDate, k * gap));
      const due = plans.filter((d) => d <= AS_OF).length;
      let submitted = due && rnd() < 0.3 * r * r ? due - ri(1, Math.max(1, Math.ceil(due * 0.7))) : due;
      if (submitted === due && due < sheets && rnd() < 0.2) submitted++; // a sheet sent ahead of plan
      const lateDays = submitted < due ? daysBetween(plans[submitted]!, AS_OF) : 0;
      KEY_DRAWINGS.push({ projectCode: p.code, discipline, code, name, planDate, sheets, due, submitted, lateDays });
    });
  }
}

// ---------- Daily Report platform (last 60 days) ----------
export const DAILY: DailyReport[] = [];
for (const p of PROJECTS) {
  const peak = Math.round(p.budgetMB / 4 + 40);
  const expected = p.budgetMB > 600 ? 8 : p.budgetMB > 200 ? 5 : 3;
  for (let d = 59; d >= 0; d--) {
    const date = addDays(AS_OF, -d);
    const t = Math.min(1, Math.max(0, daysBetween(p.start, date) / daysBetween(p.start, p.finish)));
    const sunday = toDate(date).getDay() === 0;
    const base = peak * Math.sin(Math.PI * Math.min(0.98, Math.max(0.05, t))) * (sunday ? 0.35 : 1);
    const manpower = Math.max(4, Math.round(base * rf(0.85, 1.12)));
    const reported = Math.max(0, expected - (rnd() < 0.15 * RISK[p.code]! ? ri(1, 2) : 0));
    DAILY.push({
      projectCode: p.code, date, manpower,
      manHours: Math.round(manpower * rf(8.5, 10.5)),
      contractorsReported: reported, contractorsExpected: expected,
    });
  }
}

// ---------- MOCK monthly resources for the S-curve charts (owner, Dec 2026: add manpower and budget lines) ----------
// Manpower = average head count per day in a month (Daily Report rolls up to this once its history is loaded).
// Spend = cumulative money spent as % of budget (finance source not connected yet). Deterministic: no rnd() call.
export function mockManpower(p: Project, month: string): number {
  const mid = `${month}-15`;
  const t = Math.min(1, Math.max(0, daysBetween(p.start, mid) / daysBetween(p.start, p.finish)));
  if (mid < p.start) return 0;
  return Math.max(4, Math.round(Math.round(p.budgetMB / 4 + 40) * Math.sin(Math.PI * Math.min(0.98, Math.max(0.05, t))) * 0.9));
}
/** Money leads progress (advance payments, materials on order); riskier projects spend more per % (change, rework). */
export const mockSpendPct = (p: Project, actualPct: number) =>
  Math.min(100, 100 * Math.pow(actualPct / 100, 0.8) * (0.94 + 0.12 * (RISK[p.code]! - 0.65)));

// ---------- Punchlist (MOCK: no source connected yet) ----------
// Punch walks start once construction is past ~55%; riskier projects close fewer items.
export const PUNCH: PunchItem[] = [];
for (const p of PROJECTS) {
  const actual = [...p.curve].reverse().find((c) => c.actual != null)?.actual ?? 0;
  if (actual < 55) continue;
  const r = RISK[p.code]!;
  const scale = (actual - 50) / 50;
  const counts: Record<PunchItem["category"], number> = {
    A: Math.round(ri(6, 14) * scale * (p.budgetMB / 600 + 0.5)),
    B: Math.round(ri(20, 40) * scale * (p.budgetMB / 600 + 0.5)),
    C: Math.round(ri(30, 70) * scale * (p.budgetMB / 600 + 0.5)),
  };
  let n = 0;
  for (const category of ["A", "B", "C"] as const) {
    for (let i = 0; i < counts[category]; i++) {
      PUNCH.push({
        id: `${p.code}-PL-${String(++n).padStart(3, "0")}`,
        projectCode: p.code,
        discipline: pick(DISC_W),
        category,
        description: "", dueDate: "", // filled below
        raisedDate: addDays(AS_OF, -ri(5, 120)),
        closed: rnd() < Math.min(0.95, scale * 0.9 + 0.2) * (1 - 0.35 * r) * (category === "A" ? 1.05 : 1),
      });
    }
  }
}

// Description and required complete date of the punch items. Filled by position (no rnd() call).
const PUNCH_TEXT: Record<Discipline, string[]> = {
  CE: ["Repair concrete honeycomb at column base", "Complete grouting under base plate", "Install missing handrail section", "Seal expansion joint", "Touch up structural steel paint"],
  ME: ["Tighten flange bolts to specified torque", "Correct pump and motor alignment", "Install missing pipe support", "Fix leak at valve gland", "Complete insulation cladding"],
  EE: ["Label cables at both ends", "Seal cable gland entry", "Complete earthing connection", "Close cable tray cover", "Correct lighting circuit wiring"],
  IC: ["Calibrate pressure transmitter", "Correct instrument tag number"],
  GEN: ["Clear debris from work area", "Submit as-built mark-up"],
};
/** Days allowed to close, by category: A is needed before commissioning, C can wait until after handover. */
const PUNCH_DAYS: Record<PunchItem["category"], number> = { A: 30, B: 60, C: 120 };
PUNCH.forEach((x, i) => {
  const texts = PUNCH_TEXT[x.discipline];
  x.description = texts[i % texts.length]!;
  x.dueDate = addDays(x.raisedDate, PUNCH_DAYS[x.category]);
});

// ConZol register fields of the quality & change documents. Filled by position (no rnd() call).
const ISSUE_WBS = ["GNL", "FL1", "FL1.1", "FL2", "RF", "SB", "PIT", "TB"];
ISSUES.forEach((x, i) => {
  x.rev = "0";
  x.company = PROJECTS.find((p) => p.code === x.projectCode)?.contractor;
  x.wbs = ISSUE_WBS[i % ISSUE_WBS.length];
});
