// MOCK inspection register (ITP / RFI) — deterministic and fictional, shaped like data/private/inspection.json.
// Real data comes from the contractors' status file via scripts/import-status-update.py and is never committed.
// Own random generator: it must not touch the shared seed state in seed.ts.
import { PROJECTS } from "./seed";
import type { InspectionData, InspectionRecord, InspectionResult } from "./types";

const COMPANY_DISC: Record<string, "CE" | "ME" | "EE"> = { TCC: "CE", NAW: "CE", SKK: "ME", PSE: "ME", SLR: "EE", ELC: "EE" };
const BY_DISC = { CE: ["TCC", "NAW"], ME: ["SKK", "PSE"], EE: ["SLR", "ELC"] } as const;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildMockInspection(asOf: string): InspectionData {
  const r = rng(7_2026);
  const ri = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const records: InspectionRecord[] = [];
  const itpActual: Record<string, number> = {};
  const rfiActual = new Map<string, number>();
  for (const p of PROJECTS) {
    for (const disc of ["CE", "ME", "EE"] as const) {
      if (r() < 0.2) continue; // not every discipline works on every project
      const company = BY_DISC[disc][ri(0, 1)]!;
      const nItp = ri(0, 3), nRfi = ri(0, disc === "CE" ? 24 : 9);
      for (let i = 1; i <= nItp + nRfi; i++) {
        const kind = i <= nItp ? "ITP" : "RFI";
        const x = r();
        const result: InspectionResult = x < 0.06 ? "REJECT" : x < 0.17 ? "ONGOING" : x < 0.22 ? "NOTYET" : "DONE";
        records.push({
          id: `${p.code}-${company}-${kind}-${String(i).padStart(4, "0")}`,
          title: `${kind === "ITP" ? "Inspection and test plan" : "Request for inspection"} ${i}`,
          projectCode: p.code, kind, company, rawCompany: company, discipline: disc,
          registerStatus: kind === "ITP" ? "OPEN" : r() < 0.3 ? "CLOSED" : "OPEN", result,
        });
      }
      itpActual[company] = (itpActual[company] ?? 0) + nItp;
      rfiActual.set(`${p.code}|${company}`, nRfi);
    }
  }
  const itpPlan = Object.fromEntries(Object.keys(COMPANY_DISC).map((c) => [c, Math.max(1, Math.round((itpActual[c] ?? 0) * (0.7 + r() * 0.8)))]));
  // RFI plan exists for the first three projects only, like the real file (the rest show "–", not 0%).
  const planned = new Set(PROJECTS.slice(0, 3).map((p) => p.code));
  const rfiPlan = [...rfiActual].filter(([k]) => planned.has(k.split("|")[0]!)).map(([k, a]) => {
    const [projectCode, company] = k.split("|") as [string, string];
    return { projectCode, company, plan: Math.max(1, Math.round(a * (1.2 + r() * 1.8))) };
  });
  return {
    source: "mock", sourceLabel: "ข้อมูลตัวอย่าง (mock) — ไม่ใช่ข้อมูลจริง", asOf,
    projects: PROJECTS.map((p) => ({ code: p.code, name: p.name })),
    records, discipline: COMPANY_DISC, itpPlan, rfiPlan, aliases: {},
  };
}
