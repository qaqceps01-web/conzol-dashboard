// The inspection register the Execution page reads. Real file (git-ignored) wins over the mock seed.
//   data/private/inspection.json  ← scripts/import-status-update.py "<Status Update Doc>.xlsx"
// Vite-only module (import.meta.glob): node scripts import `inspection-mock.ts` instead.
import { buildMockInspection } from "./inspection-mock";
import { AS_OF, PROJECTS, REAL_PROJECTS } from "./seed";
import type { InspectionData, InspectionRecord } from "./types";

type RawRecord = Omit<InspectionRecord, "company">;
type RawData = Omit<InspectionData, "records" | "source"> & { records: RawRecord[] };

const FILES = import.meta.glob<RawData>("/data/private/inspection.json", { eager: true, import: "default" });

function load(): InspectionData {
  const raw = Object.values(FILES)[0];
  if (!raw) return buildMockInspection(AS_OF);
  // Merge company spellings once, here, so every selector sees one name per company.
  // The status file has its own project codes (SKK, KK4…); the real project list maps them to the app's codes.
  const toApp = Object.fromEntries((REAL_PROJECTS ?? []).filter((p) => p.inspectionCode).map((p) => [p.inspectionCode!, p.code]));
  const code = (c: string) => toApp[c] ?? c;
  const name = (c: string, fallback: string) => PROJECTS.find((p) => p.code === c)?.name ?? fallback;
  const records = raw.records.map((r) => ({ ...r, projectCode: code(r.projectCode), company: raw.aliases[r.rawCompany] ?? r.rawCompany }));
  const projects = raw.projects.map((p) => ({ code: code(p.code), name: name(code(p.code), p.name) }));
  const rfiPlan = raw.rfiPlan.map((x) => ({ ...x, projectCode: code(x.projectCode) }));
  return { ...raw, source: "private", records, projects, rfiPlan };
}

export const INSPECTION: InspectionData = load();
