// Execution · Visualization: compact single-screen overview (2 rows × 2 cards) covering all 4 Execution families:
//   Row 1: Additional Cost & Time Risk Matrix in % (4 quadrants) |  Additional Cost & Time by Project (sorted Critical first)
//   Row 2: Control · ITP / RFI Overview (by project / plan)   |  Punchlist Pivot by Project (A/B/C + Close % bar / By Category / vs Progress)
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { BarChart, BarPlot } from "@mui/x-charts/BarChart";
import { ChartContainer } from "@mui/x-charts/ChartContainer";
import { ChartsAxisHighlight } from "@mui/x-charts/ChartsAxisHighlight";
import { ChartsGrid } from "@mui/x-charts/ChartsGrid";
import { ChartsTooltip } from "@mui/x-charts/ChartsTooltip";
import { ChartsXAxis } from "@mui/x-charts/ChartsXAxis";
import { ChartsYAxis } from "@mui/x-charts/ChartsYAxis";
import { LinePlot } from "@mui/x-charts/LineChart";
import { useMemo, useState } from "react";
import { useScope } from "@/app/scope";
import { InspectionListDialog } from "@/components/inspection-ui";
import { IssueListDialog } from "@/components/issue-grid";
import { CountButton } from "@/components/matrix";
import { PunchDialog } from "@/components/punch-dialog";
import { ProjectFilter } from "@/components/project-filter";
import { TYPE_COLOR } from "@/components/ui";
import { PillTabs, VCard } from "@/components/vp-ui";
import { INSPECTION } from "@/data/inspection";
import {
  INSPECTION_DISCS, PROJECT_SIZES, additionalPct, controlByDiscipline, fmtMB, inspectionProjectSummary, issueStatusByType,
  issuesWhere, projectSize, punchPortfolioSummary, punchRows, punchWhere, scopeInspection,
  type InspectionDisc, type InspectionQuery, type IssueState, type ProjectSize,
} from "@/data/metrics";
import { AS_OF, BUDGET_NOTE } from "@/data/seed";
import { CHANGE_TYPES, ISSUE_TYPES, PUNCH_CATS, QUALITY_TYPES, type Issue, type IssueType, type PunchCat, type PunchItem } from "@/data/types";

type DocGroup = "all" | "quality" | "change";
const GROUP_TYPES: Record<DocGroup, readonly IssueType[]> = {
  all: ISSUE_TYPES,
  quality: QUALITY_TYPES,
  change: CHANGE_TYPES,
};
const GROUP_ITEMS: { value: DocGroup; label: string }[] = [
  { value: "all", label: "All" },
  { value: "quality", label: "NCR / CAR" },
  { value: "change", label: "Change" },
];

type RiskZone = "critical" | "highCost" | "schedule" | "low";
const RISK_META: Record<RiskZone, { label: string; rank: number; bg: string; fg: string; dot: string }> = {
  critical: { label: "Critical", rank: 0, bg: "#FEE2E2", fg: "#B91C1C", dot: "#DC2626" },
  highCost: { label: "Monitoring", rank: 1, bg: "#FEF9C3", fg: "#A16207", dot: "#CA8A04" },
  schedule: { label: "Monitoring", rank: 2, bg: "#FEF9C3", fg: "#A16207", dot: "#CA8A04" },
  low: { label: "Low Risk", rank: 3, bg: "#DCFCE7", fg: "#15803D", dot: "#16A34A" },
};

const headSx = { fontSize: 10.5, fontWeight: 600, color: "#fff", bgcolor: "navy.main", whiteSpace: "nowrap", py: 0.65, px: 0.75, borderColor: "rgba(255,255,255,0.18)" } as const;
const cellSx = { fontSize: 12, py: 0.55, px: 0.75, fontVariantNumeric: "tabular-nums" } as const;
// Two-row header (group → Plan / Actual): row 1 has a fixed height so row 2 can stick right under it.
const HEAD1 = 24;
const head1Sx = { ...headSx, height: HEAD1, py: 0, boxSizing: "border-box" } as const;
const head2Sx = { ...headSx, top: HEAD1, py: 0.4 } as const;
const groupEdge = { borderLeft: "1px solid rgba(255,255,255,0.35)" } as const;
const planEdge = { borderLeft: 1, borderLeftColor: "divider" } as const;

/** Planned count from the source file. "–" = the source has no plan here (never shown as 0 or 0%); the tooltip says why. */
function PlanValue({ v, none }: { v: number | null; none: string }) {
  if (v == null) {
    return (
      <Tooltip title={none}>
        <Typography component="span" sx={{ color: "text.disabled", fontSize: 12, cursor: "help" }}>–</Typography>
      </Tooltip>
    );
  }
  return <Typography component="span" sx={{ fontSize: "0.95rem", fontWeight: 600, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>{v}</Typography>;
}
const NO_RFI_PLAN = "ไม่มีแผน RFI ของโครงการนี้ในไฟล์ต้นทาง (ไม่ใช่ 0%)";
const ITP_PLAN_BY_COMPANY = "ไฟล์ต้นทางมีแผน ITP เป็นรายผู้รับเหมา ไม่แยกรายโครงการ (ผู้รับเหมาหนึ่งรายทำหลายโครงการ) · ยอดรวมอยู่ที่แถว Total";

function PctBar({ pct, tone = "success", onClick }: { pct: number; tone?: "success" | "error"; onClick?: () => void }) {
  const rounded = Math.round(pct * 100);
  const fill = tone === "error" ? "#DC2626" : "#16A34A";
  const content = (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 74 }}>
      <Box sx={{ flex: 1, height: 10, bgcolor: "grey.200", borderRadius: 0.75, overflow: "hidden", minWidth: 38 }}>
        <Box sx={{ height: "100%", width: `${Math.min(100, rounded)}%`, bgcolor: fill }} />
      </Box>
      <Typography
        sx={{
          fontSize: 11.5,
          fontWeight: 700,
          minWidth: 32,
          textAlign: "right",
          fontVariantNumeric: "tabular-nums",
          color: tone === "error" ? (rounded > 0 ? "error.dark" : "text.disabled") : "text.primary",
          textDecoration: onClick && rounded > 0 ? "underline" : "none",
          textUnderlineOffset: 2,
        }}
      >
        {rounded}%
      </Typography>
    </Box>
  );
  if (onClick && rounded > 0) {
    return (
      <ButtonBase onClick={onClick} sx={{ width: "100%", borderRadius: 0.75, px: 0.25, "&:hover": { bgcolor: "action.hover" } }}>
        {content}
      </ButtonBase>
    );
  }
  return content;
}

function GreenPctBar({ pct }: { pct: number }) {
  return <PctBar pct={pct} tone="success" />;
}

interface TypeSplit { total: number; closed: number; open: number; overdue: number }
interface RiskPoint {
  code: string; name: string; days: number; costMB: number;
  /** Additional Cost ÷ budget and Additional Time ÷ planned duration, in %. */
  costPct: number; timePct: number; budgetMB: number;
  total: number; closed: number; open: number; overdue: number;
  ncr: TypeSplit; car: TypeSplit; change: TypeSplit;
  zone: RiskZone;
}

/** Axis end: 15% headroom, rounded up so that the middle line is a round number. */
const axisMax = (v: number[]) => {
  const top = Math.max(0, ...v) * 1.15, step = top > 20 ? 10 : 2;
  return Math.max(2, Math.ceil(top / step) * step);
};
/** Three bubble sizes only, close to each other (owner, Dec 2026). */
const BUBBLE_R: Record<ProjectSize, number> = { S: 4.5, M: 6.5, L: 8.5 };

function PctOf({ v }: { v: number }) {
  return <Box component="span" sx={{ fontSize: 11, fontWeight: 400, color: "text.secondary" }}>({v.toFixed(1)}%)</Box>;
}

interface LabelBox { x0: number; x1: number; y0: number; y1: number }
const overlaps = (a: LabelBox, b: LabelBox) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** 4-quadrant risk matrix (SVG): Additional Time % × Additional Cost %, bubble = project size, collision-free labels. */
function RiskMatrix({ points, maxX, maxY, onSelect }: { points: RiskPoint[]; maxX: number; maxY: number; onSelect: (p: RiskPoint) => void }) {
  if (!points.length) return <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>ไม่มีข้อมูล Additional Cost / Additional Time ในตัวกรองนี้</Typography>;
  const W = 440, H = 250, pad = { l: 44, r: 18, t: 16, b: 32 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const sx = (x: number) => pad.l + (x / maxX) * pw;
  const sy = (y: number) => pad.t + ph - (y / maxY) * ph;
  const midX = pad.l + pw / 2, midY = pad.t + ph / 2;
  const right = pad.l + pw, bottom = pad.t + ph;

  // Big bubbles first, so a small one is never hidden behind a big one.
  const dots = points
    .map((p) => ({ p, cx: sx(p.timePct), cy: sy(p.costPct), r: BUBBLE_R[projectSize(p.budgetMB)] }))
    .sort((a, b) => b.r - a.r);

  // Zone names sit at the top of their quadrant, or at the bottom when a bubble is in the way.
  const zone = (text: string, fill: string, left: boolean, y: number) => {
    const w = text.length * 5.8 + 6, x0 = left ? pad.l : right - w;
    const at = (y0: number): LabelBox => ({ x0, x1: x0 + w, y0, y1: y0 + 16 });
    const spots = [at(y), at(y + ph / 2 - 16)];
    const box = spots.find((b) => !dots.some((d) => overlaps(b, { x0: d.cx - d.r, x1: d.cx + d.r, y0: d.cy - d.r, y1: d.cy + d.r }))) ?? spots[0]!;
    return { text, fill, left, box };
  };
  const zones = [
    zone("Monitoring", "#A16207", true, pad.t), zone("Critical", "#B91C1C", false, pad.t),
    zone("Low Risk", "#15803D", true, midY), zone("Monitoring", "#A16207", false, midY),
  ];

  // Labels: highest risk first; try right, left, above, below; a label never covers a bubble, a zone name or another
  // label. With no free spot the code stays in the tooltip only.
  const taken: LabelBox[] = [
    ...dots.map((d) => ({ x0: d.cx - d.r, x1: d.cx + d.r, y0: d.cy - d.r, y1: d.cy + d.r })),
    ...zones.map((z) => z.box),
  ];
  const labels = new Map<string, { x: number; y: number }>();
  for (const { code } of points) {
    const d = dots.find((x) => x.p.code === code)!;
    const w = code.length * 5.6;
    const spots = [
      { x: d.cx + d.r + 2 + w / 2, y: d.cy }, { x: d.cx - d.r - 2 - w / 2, y: d.cy },
      { x: d.cx, y: d.cy - d.r - 6 }, { x: d.cx, y: d.cy + d.r + 6 },
    ];
    for (const s of spots) {
      const box = { x0: s.x - w / 2, x1: s.x + w / 2, y0: s.y - 4.5, y1: s.y + 4.5 };
      if (box.x0 < pad.l || box.x1 > right || box.y0 < pad.t || box.y1 > bottom || taken.some((t) => overlaps(box, t))) continue;
      taken.push(box);
      labels.set(code, s);
      break;
    }
  }

  return (
    <Box sx={{ width: "100%", overflowX: "auto" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", maxHeight: 264, display: "block" }} role="img" aria-label="Additional Cost and Additional Time Risk Matrix, in percent">
        <rect x={pad.l} y={pad.t} width={pw / 2} height={ph / 2} fill="#FEF9C3" />
        <rect x={midX} y={pad.t} width={pw / 2} height={ph / 2} fill="#FEF2F2" />
        <rect x={pad.l} y={midY} width={pw / 2} height={ph / 2} fill="#F0FDF4" />
        <rect x={midX} y={midY} width={pw / 2} height={ph / 2} fill="#FEF9C3" />

        <line x1={midX} y1={pad.t} x2={midX} y2={bottom} stroke="#CBD5E1" strokeDasharray="4 4" />
        <line x1={pad.l} y1={midY} x2={right} y2={midY} stroke="#CBD5E1" strokeDasharray="4 4" />

        {zones.map((z, i) => (
          <text key={i} x={z.left ? z.box.x0 + 6 : z.box.x1 - 6} y={z.box.y0 + 12} fontSize="9.5" fontWeight="700" fill={z.fill} textAnchor={z.left ? "start" : "end"}>{z.text}</text>
        ))}

        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={bottom} stroke="#94A3B8" />
        <line x1={pad.l} y1={bottom} x2={right} y2={bottom} stroke="#94A3B8" />

        {[0, 0.5, 1].map((t) => (
          <text key={`y-${t}`} x={pad.l - 6} y={sy(maxY * t) + 3} fontSize="9.5" fill="#64748B" textAnchor="end">{maxY * t}%</text>
        ))}
        {[0, 0.5, 1].map((t) => (
          <text key={`x-${t}`} x={sx(maxX * t)} y={bottom + 13} fontSize="9.5" fill="#64748B" textAnchor="middle">{maxX * t}%</text>
        ))}

        <text x={pad.l + pw / 2} y={H - 4} fontSize="10" fontWeight="600" fill="#475467" textAnchor="middle">Additional Time (% of planned duration)</text>
        <text x={12} y={pad.t + ph / 2} fontSize="10" fontWeight="600" fill="#475467" textAnchor="middle" transform={`rotate(-90 12 ${pad.t + ph / 2})`}>Additional Cost (% of budget)</text>

        {dots.map(({ p, cx, cy, r }) => (
          <Tooltip
            key={p.code}
            title={
              <>
                <b>{p.code}</b> · {p.name}<br />
                ขนาด {projectSize(p.budgetMB)} · งบ {p.budgetMB.toLocaleString()} MB<br />
                Additional Cost {fmtMB(p.costMB)} MB ({p.costPct.toFixed(1)}%)<br />
                Additional Time {p.days} d ({p.timePct.toFixed(1)}%)<br />
                เอกสาร {p.total} · ปิด {p.closed} · ค้าง {p.open}{p.overdue ? ` · Overdue ${p.overdue}` : ""}
              </>
            }
          >
            <circle cx={cx} cy={cy} r={r} onClick={() => onSelect(p)} style={{ cursor: "pointer" }} fill={RISK_META[p.zone].dot} fillOpacity={0.88} stroke="#fff" strokeWidth={1.25} />
          </Tooltip>
        ))}
        {points.map((p) => {
          const l = labels.get(p.code);
          return l ? <text key={p.code} x={l.x} y={l.y + 3} fontSize="8.5" fontWeight="700" fill="#18212F" textAnchor="middle" onClick={() => onSelect(p)} style={{ cursor: "pointer" }}>{p.code}</text> : null;
        })}
      </svg>
      <Stack direction="row" spacing={2} useFlexGap sx={{ mt: 0.75, justifyContent: "center", alignItems: "center", flexWrap: "wrap" }}>
        <Typography variant="caption" color="text.secondary">ขนาดจุด = งบโครงการ{BUDGET_NOTE ? " (งบเป็นข้อมูลตัวอย่าง)" : ""}</Typography>
        {PROJECT_SIZES.map(({ size, label }) => (
          <Stack key={size} direction="row" spacing={0.5} alignItems="center">
            <Box sx={{ width: BUBBLE_R[size] * 2, height: BUBBLE_R[size] * 2, borderRadius: "50%", bgcolor: "grey.500" }} />
            <Typography variant="caption" color="text.secondary">{label}</Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

const PUNCH_META: Record<PunchCat, { name: string; color: string; bg: string; fg: string }> = {
  A: { name: "A – Safety / Commissioning", color: "#DC2626", bg: "error.light", fg: "error.dark" },
  B: { name: "B – Before Handover (TOC)", color: "#F59E0B", bg: "warning.light", fg: "warning.dark" },
  C: { name: "C – Minor (Post-TOC)", color: "#64748B", bg: "grey.100", fg: "text.secondary" },
};

export function ExecutionViz() {
  const { health, codes: scopeCodes, inScope } = useScope();
  const [picked, setPicked] = useState<string[]>([]);
  const [riskGroup, setRiskGroup] = useState<DocGroup>("all");
  const [riskMode, setRiskMode] = useState<"matrix" | "type">("matrix");
  const [ctrlMode, setCtrlMode] = useState<"table" | "plan">("table");
  const [punchMode, setPunchMode] = useState<"pivot" | "category" | "trend">("pivot");
  const [punchDisc, setPunchDisc] = useState<"ALL" | InspectionDisc>("ALL");
  const [inspDrill, setInspDrill] = useState<InspectionQuery | null>(null);
  const [issueDrill, setIssueDrill] = useState<{ title: string; rows: Issue[] } | null>(null);
  const [punchDrill, setPunchDrill] = useState<{ title: string; rows: PunchItem[] } | null>(null);

  const chosen = picked.filter((c) => scopeCodes.includes(c));
  const activeCodes = chosen.length ? chosen : scopeCodes;
  const activeInScope = (c: string) => (chosen.length ? chosen.includes(c) : inScope(c));
  const toggleProject = (code: string) => setPicked((prev) => (prev.length === 1 && prev[0] === code ? [] : [code]));
  const isPicked = (code: string) => chosen.length === 1 && chosen[0] === code;

  // Row 1: Risk Matrix + Impact Summary Table (shared riskGroup filter, sorted Critical first)
  const riskTypes = GROUP_TYPES[riskGroup];
  const riskByType = useMemo(() => issueStatusByType(activeCodes, riskTypes), [activeCodes, riskTypes]);
  const maxTypeCost = Math.max(0.1, ...riskByType.map((r) => r.costMB));

  const { riskPoints, maxX, maxY, riskTotals } = useMemo(() => {
    const splitOf = (items: Issue[]): TypeSplit => {
      const closed = items.filter((i) => i.status === "Closed" || i.status === "Rejected").length;
      const open = items.length - closed;
      const overdue = items.filter((i) => i.status !== "Closed" && i.status !== "Rejected" && i.dueDate < AS_OF).length;
      return { total: items.length, closed, open, overdue };
    };
    const raw = activeCodes.flatMap((code) => {
      const h = health.find((x) => x.project.code === code);
      if (!h) return [];
      const list = issuesWhere({ codes: [code], types: [...riskTypes] });
      if (!list.length) return [];
      const costMB = list.reduce((s, i) => s + i.costMB, 0);
      const days = list.reduce((s, i) => s + i.delayDays, 0);
      const all = splitOf(list);
      const ncr = splitOf(list.filter((i) => i.type === "NCR"));
      const car = splitOf(list.filter((i) => i.type === "CAR"));
      const change = splitOf(list.filter((i) => CHANGE_TYPES.includes(i.type)));
      return [{ code, name: h.project.name, budgetMB: h.project.budgetMB, days, costMB, ...additionalPct(h.project, costMB, days), ...all, ncr, car, change }];
    });
    const mx = axisMax(raw.map((p) => p.timePct));
    const my = axisMax(raw.map((p) => p.costPct));
    const pts: RiskPoint[] = raw
      .map((p) => {
        const hiCost = p.costPct >= my / 2;
        const hiDelay = p.timePct >= mx / 2;
        const zone: RiskZone = hiCost && hiDelay ? "critical" : hiCost ? "highCost" : hiDelay ? "schedule" : "low";
        return { ...p, zone };
      })
      .sort((a, b) => RISK_META[a.zone].rank - RISK_META[b.zone].rank || b.costPct - a.costPct || b.timePct - a.timePct);
    const sumSplit = (pick: (p: RiskPoint) => TypeSplit): TypeSplit => ({
      total: pts.reduce((s, p) => s + pick(p).total, 0),
      closed: pts.reduce((s, p) => s + pick(p).closed, 0),
      open: pts.reduce((s, p) => s + pick(p).open, 0),
      overdue: pts.reduce((s, p) => s + pick(p).overdue, 0),
    });
    const tot = {
      total: pts.reduce((s, p) => s + p.total, 0),
      closed: pts.reduce((s, p) => s + p.closed, 0),
      open: pts.reduce((s, p) => s + p.open, 0),
      overdue: pts.reduce((s, p) => s + p.overdue, 0),
      ncr: sumSplit((p) => p.ncr),
      car: sumSplit((p) => p.car),
      change: sumSplit((p) => p.change),
      costMB: pts.reduce((s, p) => s + p.costMB, 0),
      days: pts.reduce((s, p) => s + p.days, 0),
    };
    return { riskPoints: pts, maxX: mx, maxY: my, riskTotals: tot };
  }, [activeCodes, health, riskTypes]);

  // Row 2 Left: Control · ITP / RFI
  const insp = useMemo(() => scopeInspection(INSPECTION, activeInScope), [chosen.join(), inScope]); // eslint-disable-line react-hooks/exhaustive-deps
  // The ITP plan is per company, so its total is only valid while every project of the register is shown.
  const inspWhole = insp.projects.length === INSPECTION.projects.length;
  const inspSummary = useMemo(() => inspectionProjectSummary(insp, inspWhole), [insp, inspWhole]);
  const discSummary = useMemo(() => controlByDiscipline(insp), [insp]);

  // Row 2 Right: Punchlist Pivot by Project + Category Summary + vs Progress
  const pDisc = punchDisc === "ALL" ? undefined : punchDisc;
  const pTitle = pDisc ? `${pDisc} · ` : "";
  const pSummary = useMemo(() => punchPortfolioSummary(activeCodes, pDisc), [activeCodes, pDisc]);
  const pPivot = useMemo(
    () => punchRows(activeCodes, pDisc)
      .map((r) => ({ ...r, progress: Math.round(health.find((h) => h.project.code === r.project.code)?.actual ?? 0) }))
      .sort((a, b) => b.total.A.open - a.total.A.open || b.total.open - a.total.open || b.total.total - a.total.total),
    [activeCodes, health, pDisc],
  );
  const pActive = useMemo(() => pPivot.filter((r) => r.total.total > 0), [pPivot]);

  const openIssues = (title: string, types: IssueType[], state: IssueState = "all", code?: string) =>
    setIssueDrill({ title, rows: issuesWhere({ codes: code ? [code] : activeCodes, types, state }) });
  const openPunch = (title: string, code?: string, category?: PunchCat, closed?: boolean) =>
    setPunchDrill({ title, rows: punchWhere({ codes: code ? [code] : activeCodes, discipline: pDisc, category, closed }) });

  const projectCount = (code: string) => issuesWhere({ codes: [code], types: [...ISSUE_TYPES] }).length;

  return (
    <Stack spacing={2}>
      {/* Compact top filter strip */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="space-between" alignItems={{ sm: "center" }}>
        <Typography variant="body2" color="text.secondary">
          ภาพรวม Execution ทั้ง 4 หมวด ({activeCodes.length} โครงการ) · <b>คลิกชื่อโครงการหรือจุดบนกราฟเพื่อกรอง</b> (คลิกซ้ำเพื่อดูทั้งหมด) · คลิกตัวเลขเพื่อดูรายการเอกสาร
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          {chosen.length ? <Button size="small" onClick={() => setPicked([])} startIcon={<CloseRoundedIcon />}>ดูทุกโครงการ</Button> : null}
          <ProjectFilter projects={health.map((h) => h.project)} value={chosen} count={projectCount} onApply={setPicked} />
        </Stack>
      </Stack>

      {/* ROW 1: Additional Cost & Time Risk Matrix (Left)  |  Summary by Project sorted Critical first (Right) */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }} sx={{ minWidth: 0 }}>
          <VCard
            title="Additional Cost & Additional Time Risk Matrix*"
            hint="Additional Cost = % ของงบ · Additional Time = % ของระยะเวลาตามแผน · คลิกจุดเพื่อกรองโครงการ · * ข้อมูลตัวอย่าง รอ OCR"
            action={
              <Stack direction="row" spacing={0.75} alignItems="center">
                <PillTabs label="Risk group" value={riskGroup} onChange={setRiskGroup} items={GROUP_ITEMS} />
                <PillTabs label="Risk mode" value={riskMode} onChange={setRiskMode} items={[{ value: "matrix", label: "Matrix" }, { value: "type", label: "By Type" }]} />
              </Stack>
            }
          >
            {riskMode === "matrix" ? (
              <RiskMatrix points={riskPoints} maxX={maxX} maxY={maxY} onSelect={(p) => toggleProject(p.code)} />
            ) : (
              <Stack spacing={1.25} sx={{ py: 0.5 }}>
                {riskByType.map((r) => (
                  <Box key={r.type} sx={{ display: "grid", gridTemplateColumns: "48px minmax(0,1fr) 110px", gap: 1, alignItems: "center" }}>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{r.type}</Typography>
                    <Tooltip title={`${r.type}: Additional Cost ${fmtMB(r.costMB)} MB · Additional Time ${r.delayDays} d`}>
                      <ButtonBase
                        onClick={() => openIssues(`${r.type} · Additional Cost / Time`, [r.type])}
                        sx={{ display: "block", height: 18, borderRadius: 1, bgcolor: "grey.100", overflow: "hidden", textAlign: "left" }}
                      >
                        <Box sx={{ height: "100%", width: `${(r.costMB / maxTypeCost) * 100}%`, bgcolor: TYPE_COLOR[r.type] }} />
                      </ButtonBase>
                    </Tooltip>
                    <Typography variant="caption" sx={{ fontWeight: 700, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {fmtMB(r.costMB)} MB · {r.delayDays} d
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </VCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }} sx={{ minWidth: 0 }}>
          <VCard
            title={`Additional Cost & Additional Time by Project* (${riskGroup === "all" ? "NCR / CAR / Change" : riskGroup === "quality" ? "NCR / CAR" : "Change"})`}
            count={riskPoints.length}
            hint="เรียงจาก Critical ก่อน · NCR / CAR / Change = จำนวนที่เกิดขึ้นทั้งหมด (สีแดง = มี Overdue) · คลิกตัวเลขเพื่อดูรายการเอกสาร"
          >
            <TableContainer sx={{ overflowX: "auto", maxHeight: 280 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={headSx}>Code</TableCell>
                    <TableCell sx={headSx}>Project</TableCell>
                    <TableCell align="center" sx={headSx}>Risk</TableCell>
                    {riskGroup !== "change" ? <TableCell align="center" sx={headSx}>NCR</TableCell> : null}
                    {riskGroup !== "change" ? <TableCell align="center" sx={headSx}>CAR</TableCell> : null}
                    {riskGroup !== "quality" ? <TableCell align="center" sx={headSx}>Change</TableCell> : null}
                    <TableCell align="center" sx={headSx}>Close %</TableCell>
                    <TableCell align="center" sx={headSx}>Overdue %</TableCell>
                    <TableCell align="right" sx={headSx}>Additional Cost (MB)</TableCell>
                    <TableCell align="right" sx={headSx}>Additional Time (d)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {riskPoints.map((p) => {
                    const rm = RISK_META[p.zone];
                    const splitCell = (s: TypeSplit, label: string, types: IssueType[]) => (
                      <TableCell align="center" sx={cellSx}>
                        {s.total ? (
                          <CountButton
                            v={s.total}
                            tone={s.overdue ? "error" : undefined}
                            onClick={() => openIssues(`${p.code} · ${label}`, types, "all", p.code)}
                          />
                        ) : <Typography component="span" sx={{ color: "text.disabled", fontSize: 12 }}>–</Typography>}
                      </TableCell>
                    );
                    return (
                      <TableRow key={p.code} hover selected={isPicked(p.code)}>
                        <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>
                          <ButtonBase
                            onClick={() => toggleProject(p.code)}
                            aria-pressed={isPicked(p.code)}
                            sx={{ fontSize: 12, fontWeight: 700, color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, borderRadius: 0.5 }}
                          >
                            {p.code}
                          </ButtonBase>
                        </TableCell>
                        <TableCell sx={{ ...cellSx, whiteSpace: "nowrap", maxWidth: 145, overflow: "hidden", textOverflow: "ellipsis" }}>
                          <ButtonBase
                            onClick={() => toggleProject(p.code)}
                            sx={{ fontSize: 12, color: "text.primary", maxWidth: "100%", justifyContent: "flex-start", overflow: "hidden", textOverflow: "ellipsis", "&:hover": { color: "primary.main" } }}
                          >
                            {p.name}
                          </ButtonBase>
                        </TableCell>
                        <TableCell align="center" sx={cellSx}>
                          <Box component="span" sx={{ px: 0.75, py: 0.15, borderRadius: 1, fontSize: 10.5, fontWeight: 700, bgcolor: rm.bg, color: rm.fg, whiteSpace: "nowrap" }}>
                            {rm.label}
                          </Box>
                        </TableCell>
                        {riskGroup !== "change" ? splitCell(p.ncr, "NCR", ["NCR"]) : null}
                        {riskGroup !== "change" ? splitCell(p.car, "CAR", ["CAR"]) : null}
                        {riskGroup !== "quality" ? splitCell(p.change, "Change", [...CHANGE_TYPES]) : null}
                        <TableCell align="center" sx={cellSx}><PctBar pct={p.total ? p.closed / p.total : 0} tone="success" /></TableCell>
                        <TableCell align="center" sx={cellSx}>
                          <PctBar
                            pct={p.total ? p.overdue / p.total : 0}
                            tone="error"
                            onClick={p.overdue ? () => openIssues(`${p.code} · Overdue`, [...riskTypes], "overdue", p.code) : undefined}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ ...cellSx, fontWeight: 700, whiteSpace: "nowrap" }}>{fmtMB(p.costMB)} <PctOf v={p.costPct} /></TableCell>
                        <TableCell align="right" sx={{ ...cellSx, color: "text.secondary", whiteSpace: "nowrap" }}>{p.days} <PctOf v={p.timePct} /></TableCell>
                      </TableRow>
                    );
                  })}
                  {riskPoints.length ? (
                    <TableRow sx={{ bgcolor: "grey.100", "& td": { fontWeight: 700 } }}>
                      <TableCell colSpan={3} sx={cellSx}>Total</TableCell>
                      {riskGroup !== "change" ? <TableCell align="center" sx={cellSx}>{riskTotals.ncr.total}</TableCell> : null}
                      {riskGroup !== "change" ? <TableCell align="center" sx={cellSx}>{riskTotals.car.total}</TableCell> : null}
                      {riskGroup !== "quality" ? <TableCell align="center" sx={cellSx}>{riskTotals.change.total}</TableCell> : null}
                      <TableCell align="center" sx={cellSx}><PctBar pct={riskTotals.total ? riskTotals.closed / riskTotals.total : 0} tone="success" /></TableCell>
                      <TableCell align="center" sx={cellSx}><PctBar pct={riskTotals.total ? riskTotals.overdue / riskTotals.total : 0} tone="error" /></TableCell>
                      <TableCell align="right" sx={cellSx}>{fmtMB(riskTotals.costMB)}</TableCell>
                      <TableCell align="right" sx={cellSx}>{riskTotals.days}</TableCell>
                    </TableRow>
                  ) : (
                    <TableRow><TableCell colSpan={10} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีข้อมูลในตัวกรองนี้</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </VCard>
        </Grid>
      </Grid>

      {/* ROW 2: Control · ITP / RFI Overview (Left)  |  Punchlist Pivot by Project (Right) */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
          <VCard
            title="Control · ITP / RFI Overview"
            hint={`${insp.sourceLabel} · ณ ${insp.asOf} · ITP = กำหนดจุดที่ต้องตรวจ · ผลตรวจและ Done % นับเฉพาะ RFI · "–" = ไม่มีข้อมูล · คลิกตัวเลขเพื่อดูรายการเอกสาร`}
            action={<PillTabs label="Control view" value={ctrlMode} onChange={setCtrlMode} items={[{ value: "table", label: "By Project" }, { value: "plan", label: "Plan vs Actual" }]} />}
          >
            {ctrlMode === "table" ? (
              <TableContainer sx={{ overflowX: "auto", maxHeight: 300 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell rowSpan={2} sx={headSx}>Code</TableCell>
                      <TableCell rowSpan={2} sx={headSx}>Project</TableCell>
                      <TableCell colSpan={2} align="center" sx={{ ...head1Sx, ...groupEdge }}>ITP</TableCell>
                      <TableCell colSpan={7} align="center" sx={{ ...head1Sx, ...groupEdge }}>RFI</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell align="center" sx={{ ...head2Sx, ...groupEdge }}>Plan</TableCell>
                      <TableCell align="center" sx={head2Sx}>Actual</TableCell>
                      <TableCell align="center" sx={{ ...head2Sx, ...groupEdge }}>Plan</TableCell>
                      <TableCell align="center" sx={head2Sx}>Actual</TableCell>
                      <TableCell align="center" sx={head2Sx}>Reject</TableCell>
                      <TableCell align="center" sx={head2Sx}>Pending</TableCell>
                      <TableCell align="center" sx={head2Sx}>On Process</TableCell>
                      <TableCell align="center" sx={head2Sx}>Done</TableCell>
                      <TableCell align="center" sx={head2Sx}>Done %</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {inspSummary.rows.map((r) => (
                      <TableRow key={r.project.code} hover selected={isPicked(r.project.code)}>
                        <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>
                          <ButtonBase
                            onClick={() => toggleProject(r.project.code)}
                            aria-pressed={isPicked(r.project.code)}
                            sx={{ fontSize: 12, fontWeight: 700, color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, borderRadius: 0.5 }}
                          >
                            {r.project.code}
                          </ButtonBase>
                        </TableCell>
                        <TableCell sx={{ ...cellSx, whiteSpace: "nowrap", maxWidth: 155, overflow: "hidden", textOverflow: "ellipsis" }}>
                          <ButtonBase
                            onClick={() => toggleProject(r.project.code)}
                            sx={{ fontSize: 12, color: "text.primary", maxWidth: "100%", justifyContent: "flex-start", overflow: "hidden", textOverflow: "ellipsis", "&:hover": { color: "primary.main" } }}
                          >
                            {r.project.name}
                          </ButtonBase>
                        </TableCell>
                        <TableCell align="center" sx={{ ...cellSx, ...planEdge }}><PlanValue v={null} none={ITP_PLAN_BY_COMPANY} /></TableCell>
                        <TableCell align="center" sx={cellSx}><CountButton v={r.itp} onClick={() => setInspDrill({ projectCode: r.project.code, kind: "ITP" })} /></TableCell>
                        <TableCell align="center" sx={{ ...cellSx, ...planEdge }}><PlanValue v={r.rfiPlan} none={NO_RFI_PLAN} /></TableCell>
                        <TableCell align="center" sx={cellSx}><CountButton v={r.rfi} onClick={() => setInspDrill({ projectCode: r.project.code, kind: "RFI" })} /></TableCell>
                        <TableCell align="center" sx={cellSx}><CountButton v={r.results.REJECT} tone="error" onClick={() => setInspDrill({ projectCode: r.project.code, kind: "RFI", result: "REJECT" })} /></TableCell>
                        <TableCell align="center" sx={cellSx}><CountButton v={r.results.NOTYET} onClick={() => setInspDrill({ projectCode: r.project.code, kind: "RFI", result: "NOTYET" })} /></TableCell>
                        <TableCell align="center" sx={cellSx}><CountButton v={r.results.ONGOING} onClick={() => setInspDrill({ projectCode: r.project.code, kind: "RFI", result: "ONGOING" })} /></TableCell>
                        <TableCell align="center" sx={cellSx}><CountButton v={r.results.DONE} onClick={() => setInspDrill({ projectCode: r.project.code, kind: "RFI", result: "DONE" })} /></TableCell>
                        <TableCell align="center" sx={cellSx}>{r.donePct == null ? <PlanValue v={null} none="ยังไม่มี RFI ในโครงการนี้" /> : <GreenPctBar pct={r.donePct} />}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: "grey.100", "& td": { fontWeight: 700 } }}>
                      <TableCell colSpan={2} sx={cellSx}>Total</TableCell>
                      <TableCell align="center" sx={{ ...cellSx, ...planEdge }}>
                        <PlanValue v={inspSummary.totals.itpPlan} none="แผน ITP เป็นรายผู้รับเหมา (หนึ่งรายทำหลายโครงการ) · แสดงยอดรวมเมื่อดูทุกโครงการเท่านั้น" />
                      </TableCell>
                      <TableCell align="center" sx={cellSx}>{inspSummary.totals.itp}</TableCell>
                      <TableCell align="center" sx={{ ...cellSx, ...planEdge }}><PlanValue v={inspSummary.totals.rfiPlan} none="ไม่มีแผน RFI ในไฟล์ต้นทาง" /></TableCell>
                      <TableCell align="center" sx={cellSx}>{inspSummary.totals.rfi}</TableCell>
                      <TableCell align="center" sx={{ ...cellSx, color: inspSummary.totals.results.REJECT ? "error.dark" : undefined }}>{inspSummary.totals.results.REJECT}</TableCell>
                      <TableCell align="center" sx={cellSx}>{inspSummary.totals.results.NOTYET}</TableCell>
                      <TableCell align="center" sx={cellSx}>{inspSummary.totals.results.ONGOING}</TableCell>
                      <TableCell align="center" sx={cellSx}>{inspSummary.totals.results.DONE}</TableCell>
                      <TableCell align="center" sx={cellSx}>{inspSummary.totals.donePct == null ? <PlanValue v={null} none="ยังไม่มี RFI" /> : <GreenPctBar pct={inspSummary.totals.donePct} />}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <BarChart
                height={260}
                xAxis={[{ scaleType: "band", data: discSummary.map((r) => r.discipline) }]}
                yAxis={[{ label: "Documents" }]}
                grid={{ horizontal: true }}
                series={[
                  { data: discSummary.map((r) => r.itpPlan ?? 0), label: "ITP Plan", color: "#93C5FD" },
                  { data: discSummary.map((r) => r.itpActual), label: "ITP Actual", color: "#1F5FA8" },
                  { data: discSummary.map((r) => r.rfiPlan ?? 0), label: "RFI Plan", color: "#CBD5E1" },
                  { data: discSummary.map((r) => r.rfiActual), label: "RFI Actual", color: "#0A2547" },
                ]}
                margin={{ left: 44, right: 12, top: 14, bottom: 26 }}
              />
            )}
          </VCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
          <VCard
            title="Punchlist · Pivot by Project*"
            count={pActive.length}
            hint="สรุป Punchlist ทุกโครงการ (Cat A / B / C แสดง Closed / ทั้งหมด) · เรียงจากโครงการที่เหลือ Cat A มากสุด · คลิกตัวเลขเพื่อดูรายการ"
            action={
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap", justifyContent: "flex-end" }}>
              <PillTabs
                label="Punch discipline"
                value={punchDisc}
                onChange={setPunchDisc}
                items={[{ value: "ALL", label: "All" }, ...INSPECTION_DISCS.map((d) => ({ value: d, label: d }))]}
              />
              <PillTabs
                label="Punch view"
                value={punchMode}
                onChange={setPunchMode}
                items={[{ value: "pivot", label: "By Project" }, { value: "category", label: "By Category" }, { value: "trend", label: "vs Progress" }]}
              />
              </Stack>
            }
          >
            {punchMode === "pivot" ? (
              <TableContainer sx={{ overflowX: "auto", maxHeight: 300 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headSx}>Code</TableCell>
                      <TableCell align="center" sx={headSx}>Cat A</TableCell>
                      <TableCell align="center" sx={headSx}>Cat B</TableCell>
                      <TableCell align="center" sx={headSx}>Cat C</TableCell>
                      <TableCell align="center" sx={headSx}>Found</TableCell>
                      <TableCell align="center" sx={headSx}>Closed</TableCell>
                      <TableCell align="center" sx={headSx}>Close %</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pPivot.map(({ project: p, total }) => (
                      <TableRow key={p.code} hover selected={isPicked(p.code)} sx={{ opacity: total.total ? 1 : 0.55 }}>
                        <TableCell sx={{ ...cellSx, whiteSpace: "nowrap" }}>
                          <Tooltip title={`${p.name} · คลิกเพื่อกรอง`}>
                            <ButtonBase
                              onClick={() => toggleProject(p.code)}
                              aria-pressed={isPicked(p.code)}
                              sx={{ fontSize: 12, fontWeight: 700, color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, borderRadius: 0.5 }}
                            >
                              {p.code}
                            </ButtonBase>
                          </Tooltip>
                        </TableCell>
                        {total.total ? (
                          <>
                            {PUNCH_CATS.map((cat) => (
                              <TableCell key={cat} align="center" sx={cellSx}>
                                <CountButton
                                  v={total[cat].total}
                                  text={`${total[cat].closed}/${total[cat].total}`}
                                  tone={cat === "A" && total[cat].open > 0 ? "error" : undefined}
                                  onClick={() => openPunch(`${p.code} · ${pTitle}Cat ${cat}`, p.code, cat)}
                                />
                              </TableCell>
                            ))}
                            <TableCell align="center" sx={cellSx}><CountButton v={total.total} onClick={() => openPunch(`${p.code} · ${pTitle}Punchlist`, p.code)} /></TableCell>
                            <TableCell align="center" sx={{ ...cellSx, color: "success.dark", fontWeight: 600 }}>
                              <CountButton v={total.closed} onClick={() => openPunch(`${p.code} · ${pTitle}Closed`, p.code, undefined, true)} />
                            </TableCell>
                            <TableCell align="center" sx={cellSx}><GreenPctBar pct={total.closePct ?? 0} /></TableCell>
                          </>
                        ) : (
                          <TableCell colSpan={6} align="center" sx={{ ...cellSx, color: "text.secondary" }}>{pDisc ? `ไม่มีรายการ ${pDisc}` : "ยังไม่เริ่ม Punch walk"}</TableCell>
                        )}
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: "grey.100", "& td": { fontWeight: 700 } }}>
                      <TableCell sx={cellSx}>Total</TableCell>
                      {PUNCH_CATS.map((cat) => (
                        <TableCell key={cat} align="center" sx={cellSx}>{pSummary[cat].closed}/{pSummary[cat].total}</TableCell>
                      ))}
                      <TableCell align="center" sx={cellSx}>{pSummary.total}</TableCell>
                      <TableCell align="center" sx={cellSx}>{pSummary.closed}</TableCell>
                      <TableCell align="center" sx={cellSx}><GreenPctBar pct={pSummary.closePct ?? 0} /></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            ) : punchMode === "category" ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headSx}>Punchlist Type</TableCell>
                      <TableCell align="center" sx={headSx}>Found</TableCell>
                      <TableCell align="center" sx={headSx}>Closed</TableCell>
                      <TableCell align="center" sx={headSx}>Open</TableCell>
                      <TableCell align="center" sx={headSx}>Close %</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {PUNCH_CATS.map((cat) => {
                      const c = pSummary[cat];
                      return (
                        <TableRow key={cat} hover>
                          <TableCell sx={{ ...cellSx, fontWeight: 600 }}>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                              <Box sx={{ width: 8, height: 8, borderRadius: "2px", bgcolor: PUNCH_META[cat].color }} />
                              <span>{PUNCH_META[cat].name}</span>
                            </Stack>
                          </TableCell>
                          <TableCell align="center" sx={cellSx}><CountButton v={c.total} onClick={() => openPunch(`${pTitle}Cat ${cat}`, undefined, cat)} /></TableCell>
                          <TableCell align="center" sx={{ ...cellSx, color: "success.dark", fontWeight: 600 }}><CountButton v={c.closed} onClick={() => openPunch(`${pTitle}Cat ${cat} · Closed`, undefined, cat, true)} /></TableCell>
                          <TableCell align="center" sx={cellSx}><CountButton v={c.open} tone={cat === "A" && c.open ? "error" : undefined} onClick={() => openPunch(`${pTitle}Cat ${cat} · Open`, undefined, cat, false)} /></TableCell>
                          <TableCell align="center" sx={cellSx}><GreenPctBar pct={c.total ? c.closed / c.total : 0} /></TableCell>
                        </TableRow>
                      );
                    })}
                    <TableRow sx={{ bgcolor: "grey.100", "& td": { fontWeight: 700 } }}>
                      <TableCell sx={cellSx}>Total</TableCell>
                      <TableCell align="center" sx={cellSx}>{pSummary.total}</TableCell>
                      <TableCell align="center" sx={cellSx}>{pSummary.closed}</TableCell>
                      <TableCell align="center" sx={cellSx}>{pSummary.open}</TableCell>
                      <TableCell align="center" sx={cellSx}><GreenPctBar pct={pSummary.closePct ?? 0} /></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            ) : pActive.length ? (
              <ChartContainer
                height={260}
                skipAnimation
                margin={{ left: 38, right: 36, top: 12, bottom: 26 }}
                xAxis={[{ id: "proj", scaleType: "band", data: pActive.slice(0, 8).map((r) => r.project.code), categoryGapRatio: 0.35 }]}
                yAxis={[
                  { id: "items", position: "left", label: "Open items" },
                  { id: "pct", position: "right", min: 0, max: 100, label: "Progress (%)", valueFormatter: (v: number) => `${v}%` },
                ]}
                series={[
                  { type: "bar", id: "pa", yAxisId: "items", label: "Punch A (open)", color: PUNCH_META.A.color, stack: "p", data: pActive.slice(0, 8).map((r) => r.total.A.open) },
                  { type: "bar", id: "pb", yAxisId: "items", label: "Punch B (open)", color: PUNCH_META.B.color, stack: "p", data: pActive.slice(0, 8).map((r) => r.total.B.open) },
                  { type: "bar", id: "pc", yAxisId: "items", label: "Punch C (open)", color: PUNCH_META.C.color, stack: "p", data: pActive.slice(0, 8).map((r) => r.total.C.open) },
                  { type: "line", id: "prog", yAxisId: "pct", label: "Progress (%)", color: "#1F5FA8", data: pActive.slice(0, 8).map((r) => r.progress), valueFormatter: (v: number | null) => (v == null ? "—" : `${v}%`) },
                ]}
                sx={{ "& .MuiLineElement-root": { strokeWidth: 2.5 } }}
              >
                <ChartsGrid horizontal />
                <BarPlot />
                <LinePlot />
                <ChartsXAxis axisId="proj" />
                <ChartsYAxis axisId="items" />
                <ChartsYAxis axisId="pct" />
                <ChartsAxisHighlight x="band" />
                <ChartsTooltip trigger="axis" />
              </ChartContainer>
            ) : <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>ไม่มีข้อมูล Punchlist ในตัวกรองนี้</Typography>}
          </VCard>
        </Grid>
      </Grid>

      <InspectionListDialog data={insp} query={inspDrill} onClose={() => setInspDrill(null)} />
      <IssueListDialog open={!!issueDrill} onClose={() => setIssueDrill(null)} title={issueDrill?.title ?? ""} rows={issueDrill?.rows ?? []} />
      <PunchDialog open={!!punchDrill} onClose={() => setPunchDrill(null)} title={punchDrill?.title ?? ""} rows={punchDrill?.rows ?? []} />
    </Stack>
  );
}
