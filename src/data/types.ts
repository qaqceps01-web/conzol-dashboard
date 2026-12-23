// Domain model. Every record says where it comes from (see .claude/skills/pmd-data-pipeline).
// Dates are ISO "YYYY-MM-DD" (Gregorian). Money is million THB ("MB").

export type Discipline = "CE" | "ME" | "EE" | "IC" | "GEN";
export const DISCIPLINES: Discipline[] = ["CE", "ME", "EE", "IC", "GEN"];
export const DISCIPLINE_NAME: Record<Discipline, string> = {
  CE: "Civil",
  ME: "Mechanical",
  EE: "Electrical",
  IC: "Instrument & Control",
  GEN: "General / EPS",
};

/** Change & quality documents extracted (OCR) from ConZol PDFs. */
export type IssueType = "NCR" | "CAR" | "FCR" | "DCR" | "ECN" | "VO";
export const QUALITY_TYPES: IssueType[] = ["NCR", "CAR"];
export const CHANGE_TYPES: IssueType[] = ["FCR", "DCR", "ECN", "VO"];
export const ISSUE_TYPES: IssueType[] = [...QUALITY_TYPES, ...CHANGE_TYPES];

export type Party = "Contractor" | "EPS Construction" | "EPS Engineering" | "Owner";
export type IssueStatus = "Open" | "In review" | "Approved" | "Closed" | "Rejected";

/** Plants as the owner lists them (code → Thai name), in this order. EXT = a customer outside the group. */
export const PLANTS = [
  { code: "SLP", name: "ลำปาง" }, { code: "STL", name: "ท่าหลวง" }, { code: "SKK", name: "แก่งคอย" },
  { code: "SKW", name: "เขาวง" }, { code: "STS", name: "ทุ่งสง" }, { code: "EXT", name: "External Customer" },
] as const;
export type PlantCode = (typeof PLANTS)[number]["code"];
export const PROJECT_CATEGORIES = ["Cement", "Power Plant", "Solar", "Other"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

/**
 * One row of the real project list (data/private/projects.json, git-ignored; from the ConZol project register).
 * Names, plant and category are real, and so are progress, plan % and due month when `report` is there.
 * Budget (unless `budgetMB` is given), documents, cost and every other metric stay MOCK until their sources connect.
 */
export interface RealProject {
  /** Number in the ConZol register ("13", "291"). */
  no: string;
  code: string;
  name: string;
  /** Name exactly as written in the register. */
  sourceName: string;
  plant: PlantCode;
  category: ProjectCategory;
  /** Project code used in the contractors' status file (inspection.json), when it differs. */
  inspectionCode?: string;
  /** Real project manager (first name). */
  pm?: string;
  /** Real budget in MB. Absent = the mock budget is used (heatmap tile size is then not real). */
  budgetMB?: number;
  /** One row of the EPS Project Summary report. */
  report?: {
    asOf: string;
    /** Actual progress %. */
    progress: number;
    /** Actual − plan in % points (negative = behind), so plan % = progress − delay. */
    delay: number;
    /** Planned finish month, YYYY-MM. */
    due: string;
  };
}

export interface Project {
  code: string;
  name: string;
  plant: PlantCode;
  category: ProjectCategory;
  /** Register number of a real project (empty for the fictional seed). */
  no?: string;
  pm: string;
  contractor: string;
  budgetMB: number;
  start: string;
  finish: string;
  /** Monthly cumulative S-curve. `plan` from the (future) planning module, `actual` from Daily Report progress. */
  curve: { month: string; plan: number; actual: number | null }[];
  /** Master Document List (MDL = planned drawing list with plan dates) submitted to ConZol? */
  mdlSubmitted: boolean;
}

/** One row of the ConZol document register (transmittal list). */
export interface ConzolDoc {
  docId: string;
  projectCode: string;
  docType: "DWG" | "MS" | "ITP" | "MAT" | "RFI" | "CAL";
  discipline: Discipline;
  title: string;
  rev: string;
  company: string;
  /** ConZol WBS / area code (e.g. GNL, FL1.1). */
  wbs?: string;
  planDate?: string;
  submitDate?: string;
  dueDate?: string;
  returnDate?: string;
  /** A = approved, B = approved with comments, C = revise & resubmit, D = rejected. */
  returnCode?: "A" | "B" | "C" | "D";
  /** ConZol ISSUEFOR. IFA = for approval, IFR = for review, IFC = for construction (final), IFI = for information. */
  issueFor?: "IFA" | "IFR" | "IFC" | "IFI";
  /** Drawing already used on site although it is not IFC yet (risk of rework). */
  toSite?: boolean;
}

/** Key drawing milestone (per discipline) that construction cannot start without. */
export interface KeyDrawing {
  projectCode: string;
  discipline: "CE" | "ME" | "EE";
  code: string;
  name: string;
  /** Plan date of the first sheet. */
  planDate: string;
  /** Sheets of this key drawing in the MDL. */
  sheets: number;
  /** Sheets whose MDL plan date has passed (the "plan" of actual / plan). */
  due: number;
  /** Sheets submitted in ConZol (any issue: IFA counts too, owner Dec 2026). */
  submitted: number;
  /** Days since the oldest due sheet that is not submitted yet (0 = none behind). */
  lateDays: number;
}

export interface Issue {
  /** ConZol register fields. */
  rev?: string;
  company?: string;
  wbs?: string;
  id: string; // document number, e.g. STSBPP-EPS-NCR-CE-001-001
  type: IssueType;
  projectCode: string;
  discipline: Discipline;
  area: string;
  title: string;
  raisedBy: Party;
  approver: Party;
  raisedDate: string;
  dueDate: string;
  closedDate?: string;
  status: IssueStatus;
  /** Workflow step in words (type-specific — see pmd-domain skill). */
  stage: string;
  cause: string;
  costMB: number;
  delayDays: number;
  /** DCR/VO only: does it change the SPEC (→ VR to Owner)? */
  specImpact: boolean;
  linkedTo?: string;
  /** Lowest OCR field confidence of the extracted PDF, 0..1. */
  ocrConfidence: number;
  pdf: string;
}

/** Rework database (separate source). */
export interface Rework {
  id: string;
  projectCode: string;
  discipline: Discipline;
  ncrRef?: string;
  description: string;
  manHours: number;
  costMB: number;
  date: string;
}

/** Daily Report platform (one row = project × day, already aggregated over contractors). */
export interface DailyReport {
  projectCode: string;
  date: string;
  manpower: number;
  manHours: number;
  contractorsReported: number;
  contractorsExpected: number;
}

/**
 * Punchlist item (source TBD: site punch walk / commissioning register — mock until connected).
 * A = must close before commissioning / safety · B = before handover (TOC) · C = minor, can close after handover.
 */
export type PunchCat = "A" | "B" | "C";
export const PUNCH_CATS: PunchCat[] = ["A", "B", "C"];
export interface PunchItem {
  id: string;
  projectCode: string;
  discipline: Discipline;
  category: PunchCat;
  /** What must be fixed, as written in the punch document. */
  description: string;
  raisedDate: string;
  /** Required complete date. */
  dueDate: string;
  /** Closed = re-inspected and accepted. The only other status is Open (owner, Dec 2026). */
  closed: boolean;
}

/**
 * Execution · Control: ITP / RFI status register kept by the contractors' status file ("Status Update Doc").
 * One row = one ITP or RFI. It has NO dates, so overdue / pending cannot be computed from it (ConZol has them).
 */
export type InspectionKind = "ITP" | "RFI";
/** Result of the inspection itself (not of the document workflow). */
export type InspectionResult = "REJECT" | "ONGOING" | "NOTYET" | "DONE";
export interface InspectionRecord {
  /** Document number, e.g. CMxxxxx-ABC-EXC16-RFI-0001 (never real in the committed seed). */
  id: string;
  title: string;
  projectCode: string;
  kind: InspectionKind;
  /** Company after merging spellings (see InspectionData.aliases). */
  company: string;
  /** Company exactly as written in the source. */
  rawCompany: string;
  discipline: "CE" | "ME" | "EE";
  /** Register status of the request. ITPs stay OPEN in the source, so only RFI uses it. */
  registerStatus: "OPEN" | "CLOSED";
  result: InspectionResult;
}
export interface InspectionData {
  /** "private" = loaded from data/private/inspection.json (real, git-ignored); "mock" = fictional seed. */
  source: "mock" | "private";
  /** Where the numbers come from, shown on screen. */
  sourceLabel: string;
  asOf: string;
  projects: { code: string; name: string }[];
  records: InspectionRecord[];
  /** Company → discipline. */
  discipline: Record<string, "CE" | "ME" | "EE">;
  /** ITP planned count per company (project-independent in the source). */
  itpPlan: Record<string, number>;
  /** RFI planned count per project × company. Absent = no plan in the source (not 0%). */
  rfiPlan: { projectCode: string; company: string; plan: number }[];
  /** Same company written two ways in the source → merged name. An assumption: shown on screen. */
  aliases: Record<string, string>;
}
