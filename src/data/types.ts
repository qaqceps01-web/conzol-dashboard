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

export interface Project {
  code: string;
  name: string;
  plant: string;
  category: "Power" | "Cement" | "Utility" | "Solar";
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
  planDate: string;
  /** g = IFC · a = submitted, not final · r = late (not submitted, plan passed) · n = not due yet */
  state: "g" | "a" | "r" | "n";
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
  raisedDate: string;
  /** Passed = re-inspected and accepted. */
  passed: boolean;
}
