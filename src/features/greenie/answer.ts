// Mock answer engine for Greenie. It answers ONLY from the same selectors the dashboards use,
// so the bot and the charts can never disagree. Production plan: replace with a Claude API call
// that gets these selectors as tools (see .claude/skills/pmd-greenie-chatbot).
import { HEALTH, drawingStats, fmtMB, isOpen, portfolioTotals } from "@/data/metrics";
import { ISSUES } from "@/data/seed";

const DEFINITIONS: Record<string, string> = {
  NCR: "NCR (Non-Conformance Report) — รายงานงานที่ไม่เป็นไปตามแบบ/สเปก ออกโดย EPS ฝ่ายก่อสร้าง (QC) ให้ผู้รับเหมาแก้ไข",
  CAR: "CAR (Corrective Action Report) — ขอให้แก้ที่ต้นเหตุ เมื่อปัญหาเกิดซ้ำหรือไม่ทำตามขั้นตอน เน้นป้องกันไม่ให้เกิดอีก",
  FCR: "FCR (Field Change Request) — ผู้รับเหมาขอแก้แบบจากหน้างาน → EPS ฝ่ายก่อสร้างอนุมัติ → ฝ่ายออกแบบ Update DWG",
  DCR: "DCR (Design Change Request) — EPS ฝ่ายก่อสร้างขอแก้แบบ → ฝ่ายออกแบบตรวจสอบ/ออก Rev. ใหม่ ถ้ากระทบ SPEC ต้องออก VR ให้ OWNER อนุมัติ",
  ECN: "ECN (Engineering Change Notice) — EPS ฝ่ายออกแบบแจ้งแบบ Rev. ใหม่ (จาก DCR หรือ VO) ให้ผู้รับเหมาทำตามแบบล่าสุด",
  VO: "VO (Variation Order) — OWNER เปลี่ยน SPEC/ขอบเขต/ราคา/เวลา → ฝ่ายออกแบบออกแบบตาม VO แล้วออก ECN",
};

export function answer(q: string): string {
  const text = q.trim();
  const up = text.toUpperCase();
  const t = totals();

  // 1) a project code was mentioned → project brief
  const proj = HEALTH.find((h) => up.includes(h.project.code) || text.includes(h.project.name));
  if (proj) {
    const h = proj;
    return [
      `${h.project.code} · ${h.project.name} (PM ${h.project.pm})`,
      `• Delivery: ทำได้ ${h.actual.toFixed(1)}% vs แผน ${h.plan.toFixed(1)}% (SPI ${h.spi.toFixed(2)}), ช้ากว่าแผน ${h.behindDays} วัน`,
      `• Quality: NCR เปิด ${h.openNcr}, CAR เปิด ${h.openCar}, เลยกำหนด ${h.overdueIssues} ฉบับ`,
      `• Cost: เสียจากการแก้ไข/เปลี่ยนแปลง ${fmtMB(h.costTotal)} MB (${h.costPct.toFixed(1)}% ของงบ)`,
      `• ConZol: รอตอบกลับ ${h.docs.pending} (เกินกำหนด ${h.docs.overdue})`,
    ].join("\n");
  }

  // 2) definitions / difference between document types
  const types = Object.keys(DEFINITIONS).filter((k) => new RegExp(`\\b${k}\\b`).test(up));
  if (types.length && /คือ|อะไร|ต่าง|DIFFER|WHAT|DEFIN|นิยาม/.test(up)) return types.map((k) => DEFINITIONS[k]).join("\n\n");

  if (/DRAWING|DWG|แบบ|IFC|MDL/.test(up)) {
    const s = drawingStats();
    const late = [...HEALTH].map((h) => ({ c: h.project.code, s: drawingStats(h.project.code), mdl: h.project.mdlSubmitted })).sort((a, b) => b.s.late - a.s.late);
    return `แบบส่งแล้ว ${Math.round(s.pctVsPlan * 100)}% ของที่ถึงกำหนดตาม MDL, เป็น IFC ${Math.round(s.pctIfc * 100)}%\n` +
      `แบบช้า ${s.late} ฉบับ (ช้าสุด ${s.lateMax} วัน), ใช้หน้างานทั้งที่ยังไม่ IFC ${s.toSite} ฉบับ\n` +
      late.slice(0, 3).map((x) => `• ${x.c}: ช้า ${x.s.late} ฉบับ${x.mdl ? "" : " · ยังไม่ส่ง MDL"}`).join("\n");
  }
  if (/OVERDUE|เกินกำหนด|ค้าง|PENDING/.test(up)) {
    const top = [...HEALTH].sort((a, b) => b.docs.overdue - a.docs.overdue).slice(0, 5);
    return `เอกสาร ConZol รอตอบกลับ ${t.docs.pending} ฉบับ โดยเกินกำหนด ${t.docs.overdue} ฉบับ\nมากสุด:\n` +
      top.map((h) => `• ${h.project.code}: ${h.docs.overdue} ฉบับ`).join("\n") + "\nดูรายการได้ที่หน้า Document Status (กดตัวเลขเพื่อดูรายละเอียด)";
  }
  if (/NCR|CAR|QUALITY|คุณภาพ/.test(up)) {
    const top = [...HEALTH].sort((a, b) => b.openNcr + b.openCar - (a.openNcr + a.openCar)).slice(0, 3);
    const open = ISSUES.filter((i) => (i.type === "NCR" || i.type === "CAR") && isOpen(i));
    const cause = topCause(open.map((i) => i.cause));
    return `NCR เปิดอยู่ ${t.openNcr} ฉบับ, CAR ${t.openCar} ฉบับ ทั้งพอร์ต\nสาเหตุหลัก: ${cause}\nโครงการที่ต้องดู: ` +
      top.map((h) => `${h.project.code} (${h.openNcr + h.openCar})`).join(", ");
  }
  if (/COST|ค่าใช้จ่าย|เงิน|งบ|บาท|REWORK/.test(up)) {
    const src = Object.entries(t.bySource).sort((a, b) => b[1] - a[1]);
    return `ค่าใช้จ่ายจากคุณภาพ & การเปลี่ยนแปลงรวม ${fmtMB(t.cost)} MB (${t.costPct.toFixed(2)}% ของงบรวม ${fmtMB(t.budget)} MB)\n` +
      src.map(([k, v]) => `• ${k}: ${fmtMB(v)} MB`).join("\n");
  }
  if (/DELAY|ช้า|แผน|S-CURVE|SCURVE|PROGRESS|ความคืบหน้า|DELIVERY/.test(up)) {
    const late = HEALTH.filter((h) => h.rag.d !== "green").sort((a, b) => a.spi - b.spi);
    return `ตรงแผน ${t.onTrack}/${t.projects} โครงการ, SPI ถ่วงงบ ${t.weightedSpi.toFixed(2)}\nช้ากว่าแผน:\n` +
      late.slice(0, 5).map((h) => `• ${h.project.code}: ${h.actual.toFixed(0)}% vs ${h.plan.toFixed(0)}% (SPI ${h.spi.toFixed(2)})`).join("\n");
  }
  if (/FOCUS|เสี่ยง|RISK|โครงการไหน|ต้องดู|ATTENTION|สรุป|SUMMARY/.test(up)) {
    return "3 โครงการที่ควร Focus ก่อน:\n" +
      HEALTH.slice(0, 3).map((h, i) => `${i + 1}. ${h.project.code} — ${h.reasons.slice(0, 2).join("; ") || "เฝ้าดู"}`).join("\n");
  }
  if (types.length) return types.map((k) => DEFINITIONS[k]).join("\n\n");
  return "ลองถามได้เช่น:\n• โครงการไหนต้อง Focus?\n• NCR เปิดค้างเท่าไหร่\n• ค่าใช้จ่ายจากการเปลี่ยนแปลง\n• เอกสารเกินกำหนด\n• แบบ (Drawing) ช้ากี่ฉบับ\n• STSBPP เป็นยังไงบ้าง\n• FCR กับ DCR ต่างกันยังไง";
}

let cache: ReturnType<typeof portfolioTotals> | null = null;
const totals = () => (cache ??= portfolioTotals());
function topCause(list: string[]) {
  const m = new Map<string, number>();
  list.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} (${v})`).join(", ") || "—";
}
export const SUGGESTIONS = ["โครงการไหนต้อง Focus?", "NCR เปิดค้างเท่าไหร่", "ค่าใช้จ่ายจากการเปลี่ยนแปลง", "FCR กับ DCR ต่างกันยังไง"];

