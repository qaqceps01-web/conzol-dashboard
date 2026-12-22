import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
// VP Portfolio Overview. Content follows the owner's "1st page" draft (priority donut + list → document status →
// submission vs plan → project register → progress vs plan); structure follows Halden (one navy hero, 11px cards,
// pill tabs with counts). Every number comes from metrics.ts and drills down. No KPI/summary cards.
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { createContext, Fragment, useContext, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { useScope } from "@/app/scope";
import { DocListDialog } from "@/components/detail";
import { IssueListDialog } from "@/components/issue-grid";
import { DocStatusTable, type DocRow } from "@/components/doc-status-table";
import { SCurveChart } from "@/components/s-curve";
import { SCurveCard } from "@/components/progress-compare";
import { SubmissionChart } from "@/components/submission-chart";
import { PortfolioHeatmap } from "@/components/heatmap";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import { RagChip } from "@/components/ui";
import { CountPill, DeltaPill, PillTabs, PlanMeter, VCard, RADIUS } from "@/components/vp-ui";
import {
  COST_LIMIT, DELAY_LIMIT, DRAWING_DISCS, LEVEL_COLOUR_TH, LEVEL_LABEL, LEVEL_RULE, controlStats, costSplit, docsOf, drawingStats, fmtDate, fmtMB,
  PLAN_SCOPE_LABEL, inPlanScope, planScopeCounts, type PlanScope,
  isCostly, isItp, isLate, isLateDrawing, isRfi, issueCounts, issueStateFilter, issuesWhere, levelOf, punchStats, summarizeDocs,
  type DocBucket, type IssueState, type Level, type ProjectHealth, type Rag,
} from "@/data/metrics";
import { CountButton, PctText } from "@/components/matrix";
import { AS_OF, PUNCH } from "@/data/seed";
import { CHANGE_TYPES, DISCIPLINES, DISCIPLINE_NAME, type ConzolDoc, type Discipline, type Issue, type IssueType, type PunchCat } from "@/data/types";

type LevelFilter = Level | "all";
/** Opens the project detail dialog (replaces the old per-project pages). */
export const OpenProject = createContext<(code: string) => void>(() => {});
const LEVEL_META: Record<Level, { bg: string; fg: string; color: string; rule: string }> = {
  high: { bg: "error.light", fg: "error.dark", color: "error.main", rule: LEVEL_RULE.high },
  medium: { bg: "warning.light", fg: "warning.dark", color: "warning.main", rule: LEVEL_RULE.medium },
  low: { bg: "success.light", fg: "success.dark", color: "success.main", rule: LEVEL_RULE.low },
};
const LEVELS: Level[] = ["high", "medium", "low"];
const RAG_TONE: Record<Rag, "success" | "warning" | "error"> = { green: "success", amber: "warning", red: "error" };

/** Priority = dot + label in the status colour (no icon, no pill). */
function LevelPill({ level }: { level: Level }) {
  const m = LEVEL_META[level];
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" component="span" sx={{ display: "inline-flex", whiteSpace: "nowrap" }}>
      <Box component="span" sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: m.color }} />
      <Box component="span" sx={{ fontSize: 11, fontWeight: 700, color: m.fg }}>{LEVEL_LABEL[level]}</Box>
    </Stack>
  );
}

// ───────────────────────────── Priority breakdown (donut + project list) ─────────────────────────────
function PriorityDonut({ list, level, onLevel }: { list: ProjectHealth[]; level: LevelFilter; onLevel: (l: LevelFilter) => void }) {
  const theme = useTheme();
  const P = theme.palette;
  const color: Record<Level, string> = { high: P.error.main, medium: P.warning.main, low: P.success.main };
  const count = (l: Level) => list.filter((h) => levelOf(h) === l).length;
  const pick = (l: Level) => onLevel(level === l ? "all" : l);
  const R = 70, C = 2 * Math.PI * R;
  let start = 0;
  return (
    <Stack alignItems="center" spacing={2}>
      <svg viewBox="0 0 180 180" width="100%" style={{ maxWidth: 217, aspectRatio: "1" }} role="img" aria-label={`Priority: ${LEVELS.map((l) => `${LEVEL_LABEL[l]} ${count(l)}`).join(", ")}`}>
        {LEVELS.map((l) => {
          const len = list.length ? (count(l) / list.length) * C : 0;
          const offset = -start;
          start += len;
          return len ? (
            <circle key={l} cx={90} cy={90} r={R} fill="none" stroke={color[l]} strokeWidth={26} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={offset} transform="rotate(-90 90 90)" opacity={level !== "all" && level !== l ? 0.25 : 1} style={{ cursor: "pointer", transition: "opacity 200ms" }} onClick={() => pick(l)} />
          ) : null;
        })}
        <text x={90} y={90} textAnchor="middle" fontSize="30" fontWeight={700} fill={P.text.primary}>{list.length}</text>
        <text x={90} y={109} textAnchor="middle" fontSize="12" fill={P.text.secondary}>Projects</text>
      </svg>
      <Stack spacing={0.5} sx={{ width: "100%" }}>
        {LEVELS.map((l) => (
          <ButtonBase
            key={l} onClick={() => pick(l)} aria-pressed={level === l}
            sx={{ justifyContent: "flex-start", gap: 1, px: 1, py: 0.5, borderRadius: 2, bgcolor: level === l ? LEVEL_META[l].bg : "transparent", "&:hover": { bgcolor: "grey.50" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
          >
            <Box sx={{ width: 7, height: 7, borderRadius: 999, bgcolor: LEVEL_META[l].color, flexShrink: 0 }} />
            <Typography sx={{ fontSize: 10, fontWeight: 700, whiteSpace: "nowrap" }}>{LEVEL_COLOUR_TH[l]} · {LEVEL_LABEL[l]} {count(l)}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: "left", lineHeight: 1.35 }}>{LEVEL_META[l].rule}</Typography>
          </ButtonBase>
        ))}
      </Stack>
    </Stack>
  );
}

/** "Where is the problem": cost sources of one project, biggest first. */
function problemsOf(h: ProjectHealth) {
  const cs = costSplit(h);
  return [
    { name: "NCR/CAR", mb: cs.quality },
    { name: "Change", mb: cs.change },
    { name: "Rework", mb: cs.rework },
  ].filter((p) => p.mb > 0).sort((a, b) => b.mb - a.mb);
}

/** Punch items of one project (and optionally one category) in a dialog: the drill-down of the Punchlist column. */
function PunchDialog({ q, onClose }: { q: { code: string; cat?: PunchCat } | null; onClose: () => void }) {
  const rows = q ? PUNCH.filter((p) => p.projectCode === q.code && (!q.cat || p.category === q.cat)) : [];
  const head = { fontSize: 9, fontWeight: 600, color: "text.secondary", bgcolor: "grey.50" } as const;
  return (
    <Dialog open={!!q} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>
          {q?.code} · Punchlist{q?.cat ? ` · Cat ${q.cat}` : ""}
          <Typography variant="body2" color="text.secondary" component="div">ผ่านแล้ว {rows.filter((r) => r.passed).length}/{rows.length} · ข้อมูลตัวอย่าง (ยังไม่เชื่อมแหล่งข้อมูล Punchlist)</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <TableContainer sx={{ maxHeight: 336 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {["Item", "Cat", "Discipline", "Raised", "Status"].map((c) => <TableCell key={c} sx={head}>{c}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell sx={{ fontFamily: "monospace", fontSize: 9 }}>{p.id}</TableCell>
                  <TableCell>{p.category}</TableCell>
                  <TableCell>{p.discipline}</TableCell>
                  <TableCell>{fmtDate(p.raisedDate)}</TableCell>
                  <TableCell>
                    <Box component="span" sx={{ color: p.passed ? "success.dark" : "warning.dark", fontSize: 9, fontWeight: 600 }}>{p.passed ? "Passed" : "Open"}</Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
    </Dialog>
  );
}

// ───────────────────────────── Project register ─────────────────────────────
type SortKey = "budget" | "lost" | "delay" | "progress" | "overdue" | "focus" | "name";
const SORTS: [SortKey, string][] = [
  ["budget", "Budget (high → low)"],
  ["lost", "Money lost (% of budget)"],
  ["delay", "Most delayed"],
  ["progress", "Furthest behind plan"],
  ["overdue", "Most overdue"],
  ["focus", "Needs attention first"],
  ["name", "Project code (A → Z)"],
];
const overdueAll = (h: ProjectHealth) => h.overdueIssues + h.docs.overdue;
const sorter: Record<SortKey, (a: ProjectHealth, b: ProjectHealth) => number> = {
  budget: (a, b) => b.project.budgetMB - a.project.budgetMB,
  lost: (a, b) => b.costPct - a.costPct,
  delay: (a, b) => b.behindDays - a.behindDays,
  progress: (a, b) => a.actual - a.plan - (b.actual - b.plan),
  overdue: (a, b) => overdueAll(b) - overdueAll(a),
  focus: (a, b) => b.focus - a.focus,
  name: (a, b) => a.project.code.localeCompare(b.project.code),
};

/** Quality and change columns are split by the site owner of the work. IC and GEN are not listed (owner). */
const OWNER_ROWS: { label: string; discs: Discipline[] }[] = [
  { label: "CE", discs: ["CE"] },
  { label: "ME", discs: ["ME"] },
  { label: "EE", discs: ["EE"] },
];
/** One line height and label width for every CE / ME / EE (and A / B / C) line, so they line up across columns. */
const ownerLineSx = { height: 21, whiteSpace: "nowrap" } as const;
const ownerLabelSx = { fontSize: 11, fontWeight: 600, color: "text.secondary", width: 18, flexShrink: 0 } as const;
/** Fixed slot for a count, so zeros and numbers share one axis. */
const COUNT_W = 20;
const rfiLineSx = { height: 21, display: "flex", alignItems: "center" } as const;
const rowLinkSx = { borderRadius: 1, px: 0.25, "&:hover": { bgcolor: "grey.100" } } as const;

/** One line per owner: open count, then the overdue part in words. `label` shows CE/ME/EE in front. */
function OwnerCounts({ rows, list, label, onOpen }: {
  rows: typeof OWNER_ROWS; list: Issue[]; label?: boolean;
  onOpen: (owner: string, state: IssueState, rows: Issue[]) => void;
}) {
  return (
    <Box>
      {rows.map((o) => {
        const mine = list.filter((i) => o.discs.includes(i.discipline));
        const c = issueCounts(mine);
        const open = (state: IssueState) => (e: MouseEvent) => { e.stopPropagation(); onOpen(o.label, state, mine.filter(issueStateFilter[state])); };
        return (
          <Stack key={o.label} className="disc-line" direction="row" spacing={0.5} alignItems="center" sx={ownerLineSx}>
            {label ? <Typography sx={ownerLabelSx}>{o.label}</Typography> : null}
            {c.open ? (
              <ButtonBase onClick={open("open")} aria-label={`${o.label} open ${c.open}`} sx={{ ...rowLinkSx, fontSize: 12, fontWeight: 700, color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, width: COUNT_W }}>{c.open}</ButtonBase>
            ) : <Typography sx={{ fontSize: 12, color: "text.disabled", width: COUNT_W, textAlign: "center" }}>0</Typography>}
            {c.overdue ? (
              <ButtonBase onClick={open("overdue")} aria-label={`${o.label} overdue ${c.overdue}`} sx={{ ...rowLinkSx, fontSize: 11, fontWeight: 600, color: "error.dark" }}>OD {c.overdue}</ButtonBase>
            ) : null}
          </Stack>
        );
      })}
    </Box>
  );
}

/** NCR + CAR impact per owner: money (MB) and days lost. */
function OwnerImpact({ rows, list, onOpen }: { rows: typeof OWNER_ROWS; list: Issue[]; onOpen: (owner: string, rows: Issue[]) => void }) {
  return (
    <Box>
      {rows.map((o) => {
        const mine = list.filter((i) => o.discs.includes(i.discipline));
        const c = issueCounts(mine);
        return (
          <Stack key={o.label} className="disc-line" direction="row" justifyContent="flex-end" alignItems="center" sx={ownerLineSx}>
            {mine.length ? (
              <ButtonBase onClick={(e) => { e.stopPropagation(); onOpen(o.label, mine); }} sx={{ ...rowLinkSx, fontVariantNumeric: "tabular-nums" }}>
                <Typography component="span" sx={{ fontSize: 12, fontWeight: 700, width: 53, textAlign: "right" }}>{fmtMB(c.costMB)} MB</Typography>
                <Typography component="span" sx={{ fontSize: 11, color: "text.secondary", width: 6, textAlign: "center" }}>·</Typography>
                <Typography component="span" sx={{ fontSize: 11, color: "text.secondary", width: 28, textAlign: "right" }}>{c.delayDays} d</Typography>
              </ButtonBase>
            ) : <Typography sx={{ fontSize: 12, color: "text.disabled", width: 53, textAlign: "right", mr: "35px" }}>—</Typography>}
          </Stack>
        );
      })}
    </Box>
  );
}

/** ITP approval per discipline: "CE 3/5", number coloured by threshold. */
function ItpRow({ d, ok, total, onClick }: { d: Discipline; ok: number; total: number; onClick: () => void }) {
  const r = total ? ok / total : 0;
  const tone = r >= 0.9 ? "success" : r >= 0.6 ? "warning" : "error";
  return (
    <Stack className="disc-line" direction="row" spacing={0.75} alignItems="center" sx={ownerLineSx}>
      <Typography sx={ownerLabelSx}>{d}</Typography>
      {total ? (
        <Tooltip title={`ITP ${d} อนุมัติ ${ok}/${total} (${Math.round(r * 100)}%) · เกณฑ์ ≥90% / ≥60%`}>
          <ButtonBase
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            sx={{ borderRadius: 1, px: 0.25, fontSize: 12, fontWeight: 700, color: `${tone}.dark`, fontVariantNumeric: "tabular-nums", "&:hover": { bgcolor: "grey.100" } }}
          >
            {ok}/{total}
          </ButtonBase>
        </Tooltip>
      ) : <Typography sx={{ fontSize: 10, color: "text.disabled" }}>—</Typography>}
    </Stack>
  );
}

/** RFI raised (cumulative %) vs construction progress (actual %), both 0–100 on one scale. */
function Money({ mb, onClick }: { mb: number; onClick?: () => void }) {
  const body = (
    <Box sx={{ textAlign: "right", lineHeight: 1.25 }}>
      <Typography sx={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
        {fmtMB(mb)} <Box component="span" sx={{ fontSize: 11, fontWeight: 400, color: "text.secondary" }}>MB</Box>
      </Typography>
    </Box>
  );
  if (!onClick || !mb) return body;
  return <ButtonBase onClick={(e) => { e.stopPropagation(); onClick(); }} sx={{ borderRadius: 1, px: 0.5, mr: -0.5, "&:hover": { bgcolor: "primary.light" } }}>{body}</ButtonBase>;
}

const HEAD_GROUPS: { label: string; span: number }[] = [
  { label: "Delivery", span: 3 },
  { label: "Engineering", span: 1 },
  { label: "Control · ITP / RFI", span: 3 },
  { label: "Quality · NCR / CAR", span: 3 },
  { label: "Change · FCR / DCR / ECN / VO", span: 5 },
  { label: "Punchlist", span: 1 },
  { label: "Rework", span: 1 },
];
/** First sub-column index of each group (gets a left divider). */
const GROUP_STARTS = HEAD_GROUPS.reduce<number[]>((a, _g, i) => [...a, i ? a[i - 1]! + HEAD_GROUPS[i - 1]!.span : 0], []);
/** Header and body cells of each group's first column (body rows have Project and Budget in front). */
const GROUP_BODY_CELLS = GROUP_STARTS.map((i) => `& tbody td:nth-of-type(${i + 3})`).join(", ");
const GROUP_START_CELLS = GROUP_STARTS.flatMap((i) => [`& thead tr:nth-of-type(2) th:nth-of-type(${i + 1})`, `& tbody td:nth-of-type(${i + 3})`]).join(", ");
const HEAD_COLS: { label: string; tip: string; align?: "right" }[] = [
  { label: "Progress", tip: "ความคืบหน้างานจริง (Daily Report) เทียบแผน ณ วันนี้ · ขีดน้ำเงิน = แผน · ตัวเลขขวา = ส่วนต่าง (จุด) · แผนเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning" },
  { label: "Handover", tip: "Planned handover date (วันจบโครงการ) · ข้อมูลตัวอย่าง", align: "right" },
  { label: "Delay", tip: `Delay = จำนวนวันที่ล่าช้า ณ วันนี้ (ผลงานวันนี้เท่ากับที่แผนควรทำได้เมื่อกี่วันก่อน · ไม่ใช่การคาดการณ์) · เกิน ${DELAY_LIMIT} วัน = เกินเกณฑ์`, align: "right" },
  { label: "Drw actual/plan", tip: "แบบที่ส่งแล้ว / แบบที่ถึงกำหนดส่งตาม MDL ณ วันนี้ (ฉบับ) แยก CE / ME / EE · เขียว ≥90% · เหลือง ≥75% · แดง <75% · คลิกเพื่อดูแบบที่ล่าช้า" },
  { label: "ITP approved", tip: "ITP อนุมัติ ÷ ITP ทั้งหมด แยกสาขา · เขียว ≥90% · เหลือง ≥60% · แดง <60%" },
  { label: "RFI actual/plan", tip: "RFI ที่ขอตรวจแล้ว ÷ RFI ที่ถึงกำหนดส่งแล้ว ณ วันนี้ · เขียว ≥90% · เหลือง ≥75% · แดง <75% · คลิกดูรายการ" },
  { label: "RFI approved", tip: "RFI อนุมัติ ÷ RFI ที่ขอตรวจแล้ว · ใต้ตัวเลข = เกินกำหนดตอบ" },
  { label: "NCR", tip: "NCR เปิดค้าง และที่เกินกำหนดปิด · แยกผู้ดูแล CE / ME / EE (ไม่รวม IC / GEN)" },
  { label: "CAR", tip: "CAR เปิดค้าง และที่เกินกำหนดปิด · แยกผู้ดูแล CE / ME / EE (ไม่รวม IC / GEN)" },
  { label: "Impact", tip: "ผลกระทบของ NCR + CAR แยก CE / ME / EE: ค่าใช้จ่าย (MB) และเวลาที่เสีย (d = วัน)", align: "right" },
  { label: "FCR", tip: "FCR (Field Change Request) เปิดค้าง และที่เกินกำหนด · แยก CE / ME / EE (ไม่รวม IC / GEN)" },
  { label: "DCR", tip: "DCR (Design Change Request) เปิดค้าง และที่เกินกำหนด · แยก CE / ME / EE (ไม่รวม IC / GEN)" },
  { label: "ECN", tip: "ECN (Engineering Change Notice) เปิดค้าง และที่เกินกำหนด · แยก CE / ME / EE (ไม่รวม IC / GEN)" },
  { label: "VO", tip: "VO (Variation Order) เปิดค้าง และที่เกินกำหนด · แยก CE / ME / EE (ไม่รวม IC / GEN)" },
  { label: "Impact", tip: "ผลกระทบของ FCR + DCR + ECN + VO แยก CE / ME / EE: ค่าใช้จ่าย (MB) และเวลาที่เสีย (d = วัน)", align: "right" },
  { label: "A · B · C", tip: "Punchlist ผ่านแล้ว / ทั้งหมด แยกประเภท · A = ต้องปิดก่อน Commissioning · B = ก่อนส่งมอบ · C = งานเล็กน้อย · คลิกดูรายการ · ข้อมูลตัวอย่าง" },
  { label: "Cost", tip: "ค่าแก้งานจากฐานข้อมูล Rework (MB)", align: "right" },
];
const COLS = 2 + HEAD_COLS.length;

function ProjectRegister({ list, all, level, onLevel, picked, onClearPick }: { list: ProjectHealth[]; all: ProjectHealth[]; level: LevelFilter; onLevel: (l: LevelFilter) => void; picked?: string; onClearPick: () => void }) {
  const openProject = useContext(OpenProject);
  const [sort, setSort] = useState<SortKey>("budget");
  const [group, setGroup] = useState<"none" | "plant">("none");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(5);
  const [issues, setIssues] = useState<{ title: string; rows: Issue[] } | null>(null);
  const [docs, setDocs] = useState<{ code: string; filter?: (d: ConzolDoc) => boolean; bucket?: DocBucket; discipline?: Discipline; label?: string } | null>(null);
  const [punch, setPunch] = useState<{ code: string; cat?: PunchCat } | null>(null);
  const sortedAll = (picked ? list.filter((h) => h.project.code === picked) : [...list]).sort(sorter[sort]);
  const pageCount = Math.max(1, Math.ceil(sortedAll.length / perPage));
  const pg = Math.min(page, pageCount - 1);
  const sorted = sortedAll.slice(pg * perPage, pg * perPage + perPage);
  // Heatmap → table: the table shows only the picked project; bring it into view.
  useEffect(() => {
    if (picked) document.getElementById("projects-table")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [picked]);
  const cellSx = { py: 1.75, px: 0.5, verticalAlign: "middle", fontSize: 12 } as const;

  const row = (h: ProjectHealth) => {
    const code = h.project.code;
    const ctl = controlStats(docsOf([code]));
    const cs = costSplit(h);
    const gap = h.actual - h.plan;
    const ps = punchStats(code);
    const quality = issuesWhere({ codes: [code], types: ["NCR", "CAR", ...CHANGE_TYPES] });
    const ofType = (...types: IssueType[]) => quality.filter((i) => types.includes(i.type));
    const showOwner = (name: string) => (owner: string, state: IssueState, rows: Issue[]) =>
      setIssues({ title: `${code} · ${owner} · ${name} · ${state === "overdue" ? "Overdue" : "Open"}`, rows });
    return (
      <TableRow key={code} hover sx={{ "&:hover td": { bgcolor: "grey.50" } }}>
        <TableCell sx={{ ...cellSx, pl: group === "plant" ? 3.5 : 2.5, position: "sticky", left: 0, zIndex: 1, bgcolor: "background.paper", minWidth: 144, maxWidth: 154 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            {/* Only the project code opens the detail (owner: a click anywhere in the row opened it too easily). */}
            <ButtonBase
              onClick={() => openProject(code)}
              aria-label={`${code} · Open project detail`}
              sx={{ fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap", color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, borderRadius: 1, px: 0.5, mx: -0.5, "&:hover": { bgcolor: "primary.light" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
            >
              {code}
            </ButtonBase>
            <LevelPill level={levelOf(h)} />
          </Stack>
          <Typography color="text.secondary" component="div" sx={{ fontSize: 11.5, lineHeight: 1.4 }}>{h.project.name}</Typography>
          <Typography sx={{ fontSize: 10.5, color: "text.secondary" }}>{group === "none" ? `${h.project.plant} · ${h.project.category} · ` : ""}PM {h.project.pm}</Typography>
        </TableCell>
        <TableCell align="right" sx={{ ...cellSx, fontVariantNumeric: "tabular-nums" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{h.project.budgetMB.toLocaleString()}</Typography>
          {h.costTotal ? (
            <Tooltip title={`เงินที่เสียไป (NCR · CAR · FCR · DCR · ECN · VO · Rework) ${fmtMB(h.costTotal)} MB = ${h.costPct.toFixed(1)}% ของงบ${isCostly(h) ? ` · เกินเกณฑ์ ${COST_LIMIT}%` : ""}`}>
              <Typography component="div" sx={{ fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", color: isCostly(h) ? "error.dark" : "text.secondary" }}>
                +{fmtMB(h.costTotal)}
                <Box component="span" sx={{ display: "block", fontWeight: 400 }}>({h.costPct.toFixed(1)}%)</Box>
              </Typography>
            </Tooltip>
          ) : null}
        </TableCell>
        <TableCell sx={{ ...cellSx, minWidth: 98 }}>
          <Box sx={{ mb: 0.6 }}>
            <Typography sx={{ fontSize: 11, color: "text.secondary", whiteSpace: "nowrap" }}>
              <b style={{ color: "inherit" }}>{h.actual.toFixed(0)}%</b> · แผน {h.plan.toFixed(0)}%
            </Typography>
          </Box>
          <PlanMeter actual={h.actual} plan={h.plan} tone={RAG_TONE[h.rag.d]} />
          <Box sx={{ mt: 0.5, textAlign: "right" }}>
            <Typography sx={{ fontSize: 10.5, fontWeight: 700, whiteSpace: "nowrap", color: Math.abs(gap) < 0.05 ? "text.secondary" : gap > 0 ? "success.dark" : `${RAG_TONE[h.rag.d]}.dark` }}>
              {Math.abs(gap) < 0.05 ? "0" : `${gap > 0 ? "+" : "−"}${Math.abs(gap).toFixed(1)}`} pts
            </Typography>
          </Box>
        </TableCell>
        <TableCell align="right" sx={{ ...cellSx, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{fmtDate(h.project.finish)}</Typography>
        </TableCell>
        <TableCell align="right" sx={{ ...cellSx, whiteSpace: "nowrap" }}>
          {h.behindDays ? (
            <Typography sx={{ fontSize: 12, fontWeight: 700, color: isLate(h) ? "error.dark" : "warning.dark" }}>+{h.behindDays} d</Typography>
          ) : (
            <Typography sx={{ fontSize: 11, fontWeight: 600, color: "success.dark" }}>On plan</Typography>
          )}
        </TableCell>
        <TableCell sx={cellSx}>
          <Stack>
            {DRAWING_DISCS.map((d) => {
              const s = drawingStats(code, d);
              const tone = s.pctVsPlan >= 0.9 ? "success" : s.pctVsPlan >= 0.75 ? "warning" : "error";
              const missing = s.due - s.submittedOfDue;
              return (
                <Stack key={d} className="disc-line" direction="row" spacing={0.75} alignItems="center" sx={ownerLineSx}>
                  <Typography sx={ownerLabelSx}>{d}</Typography>
                  {s.due ? (
                    <Tooltip title={`แบบ ${d} ส่งแล้ว ${s.submittedOfDue} จาก ${s.due} ฉบับที่ถึงกำหนด (${Math.round(s.pctVsPlan * 100)}%) · ${missing ? `ขาด ${missing}` : "ครบแล้ว"}`}>
                      <ButtonBase
                        onClick={(e) => { e.stopPropagation(); setDocs({ code, discipline: d, filter: isLateDrawing, label: "Drawings late vs MDL" }); }}
                        sx={{ borderRadius: 1, px: 0.25, fontSize: 12, fontWeight: 700, color: `${tone}.dark`, fontVariantNumeric: "tabular-nums", "&:hover": { bgcolor: "grey.100" } }}
                        aria-label={`${d} drawings ${s.submittedOfDue} of ${s.due} planned, open late list`}
                      >
                        {s.submittedOfDue}/{s.due}
                      </ButtonBase>
                    </Tooltip>
                  ) : <Typography sx={{ fontSize: 10, color: "text.disabled" }}>—</Typography>}
                </Stack>
              );
            })}
          </Stack>
        </TableCell>
        <TableCell sx={cellSx}>
          <Stack alignItems="flex-start">
            {DRAWING_DISCS.map((d) => {
              const s = controlStats(docsOf([code], d));
              return <ItpRow key={d} d={d} ok={s.itpApproved} total={s.itpTotal} onClick={() => setDocs({ code, discipline: d, filter: isItp, label: "ITP" })} />;
            })}
          </Stack>
        </TableCell>
        <TableCell sx={cellSx}>
          {ctl.rfiDue ? (
            <Stack alignItems="flex-start">
              <Box sx={rfiLineSx}>
                <ButtonBase
                  onClick={(e) => { e.stopPropagation(); setDocs({ code, filter: (d) => isRfi(d) && !!d.planDate && d.planDate <= AS_OF, label: "RFI due by plan" }); }}
                  sx={{ ...rowLinkSx, "& .MuiTypography-root": { fontSize: 12 }, "& .MuiSvgIcon-root": { fontSize: 14 } }}
                  aria-label={`RFI raised ${Math.round(ctl.pctRaised * 100)}% of plan, open list`}
                >
                  <PctText pct={ctl.pctRaised} />
                </ButtonBase>
              </Box>
              <Box sx={rfiLineSx}>
                <Typography sx={{ fontSize: 11, color: "text.secondary", whiteSpace: "nowrap", px: 0.25 }}>{ctl.rfiSubmittedOfDue}/{ctl.rfiDue}</Typography>
              </Box>
            </Stack>
          ) : <Typography sx={{ fontSize: 11, color: "text.disabled" }}>—</Typography>}
        </TableCell>
        <TableCell sx={cellSx}>
          <Stack alignItems="flex-start">
            <Box sx={{ ...rfiLineSx, "& button": { px: 0.25, py: 0, fontSize: 12 } }}>
              <CountButton v={ctl.rfiSubmitted} text={`${ctl.rfiApproved}/${ctl.rfiSubmitted}`} title={`RFI อนุมัติ ${Math.round(ctl.pctClosed * 100)}%`} onClick={() => setDocs({ code, filter: (d) => isRfi(d) && !!d.submitDate, label: "RFI raised" })} />
            </Box>
            <Box sx={rfiLineSx}>
              {ctl.rfiOverdue ? (
                <ButtonBase onClick={(e) => { e.stopPropagation(); setDocs({ code, bucket: "overdue", filter: isRfi, label: "RFI overdue" }); }} sx={{ ...rowLinkSx, fontSize: 11, fontWeight: 600, color: "error.dark", whiteSpace: "nowrap" }}>
                  OD {ctl.rfiOverdue}
                </ButtonBase>
              ) : null}
            </Box>
          </Stack>
        </TableCell>
        <TableCell sx={cellSx}><OwnerCounts rows={OWNER_ROWS} list={ofType("NCR")} label onOpen={showOwner("NCR")} /></TableCell>
        <TableCell sx={cellSx}><OwnerCounts rows={OWNER_ROWS} list={ofType("CAR")} onOpen={showOwner("CAR")} /></TableCell>
        <TableCell align="right" sx={cellSx}>
          <OwnerImpact rows={OWNER_ROWS} list={ofType("NCR", "CAR")} onOpen={(owner, rows) => setIssues({ title: `${code} · ${owner} · NCR/CAR · All`, rows })} />
        </TableCell>
        {CHANGE_TYPES.map((t, i) => (
          <TableCell key={t} sx={cellSx}>
            <OwnerCounts rows={OWNER_ROWS} list={ofType(t)} label={i === 0} onOpen={showOwner(t)} />
          </TableCell>
        ))}
        <TableCell align="right" sx={cellSx}>
          <OwnerImpact rows={OWNER_ROWS} list={ofType(...CHANGE_TYPES)} onOpen={(owner, rows) => setIssues({ title: `${code} · ${owner} · Change · All`, rows })} />
        </TableCell>
        <TableCell sx={cellSx}>
          {ps.total ? (
            <Stack>
              {ps.byCat.map((c) => {
                const r = c.total ? c.passed / c.total : 1;
                const tone = r >= 0.9 ? "success" : r >= 0.6 ? "warning" : "error";
                return (
                  <Stack key={c.cat} className="disc-line" direction="row" spacing={0.75} alignItems="center" sx={ownerLineSx}>
                    <Typography sx={{ ...ownerLabelSx, width: 13 }}>{c.cat}</Typography>
                    {c.total ? (
                      <Tooltip title={`Cat ${c.cat} ผ่านแล้ว ${c.passed}/${c.total} (${Math.round(r * 100)}%) · คลิกดูรายการ`}>
                        <ButtonBase onClick={(e) => { e.stopPropagation(); setPunch({ code, cat: c.cat }); }} sx={{ gap: 0.4, borderRadius: 1, px: 0.25, fontSize: 12, fontWeight: 700, color: `${tone}.dark`, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", "&:hover": { bgcolor: "grey.100" } }}>
                          {c.passed}/{c.total}
                        </ButtonBase>
                      </Tooltip>
                    ) : <Typography sx={{ fontSize: 10, color: "text.disabled" }}>—</Typography>}
                  </Stack>
                );
              })}
            </Stack>
          ) : (
            <Tooltip title="ยังไม่เริ่ม Punch walk (งานยังไม่ถึงช่วงตรวจรับ)"><Typography sx={{ fontSize: 10.5, color: "text.disabled", whiteSpace: "nowrap" }}>Not started</Typography></Tooltip>
          )}
        </TableCell>
        <TableCell align="right" sx={{ ...cellSx, pr: 2.5 }}><Money mb={cs.rework} /></TableCell>
      </TableRow>
    );
  };

  const groupRow = (key: string, label: ReactNode, l: ProjectHealth[], level: 1 | 2) => (
    <TableRow key={key}>
      <TableCell colSpan={COLS} sx={{ py: level === 1 ? 1 : 0.6, pl: level === 1 ? 2.5 : 3.5, bgcolor: level === 1 ? "primary.light" : "grey.50" }}>
        <Stack direction="row" spacing={1.5} alignItems="baseline" useFlexGap sx={{ flexWrap: "wrap", position: "sticky", left: 14, width: "fit-content" }}>
          <Typography sx={{ fontSize: 11 , fontWeight: 700, color: level === 1 ? "primary.main" : "text.primary" }}>{label}</Typography>
          <Typography variant="caption" color="text.secondary">
            {l.length} โครงการ · งบ {l.reduce((a, h) => a + h.project.budgetMB, 0).toLocaleString()} MB · NCR/CAR เปิด {l.reduce((a, h) => a + h.openNcr + h.openCar, 0)} · เกินกำหนด {l.reduce((a, h) => a + overdueAll(h), 0)}
          </Typography>
        </Stack>
      </TableCell>
    </TableRow>
  );

  let body: ReactNode;
  if (group === "none") body = sorted.map(row);
  else {
    body = [...new Set(sorted.map((h) => h.project.plant))].map((pl) => {
      const lp = sorted.filter((h) => h.project.plant === pl);
      const cats = [...new Set(lp.map((h) => h.project.category))];
      return (
        <Fragment key={pl}>
          {groupRow(pl, `Plant ${pl}`, lp, 1)}
          {cats.map((c) => {
            const lc = lp.filter((h) => h.project.category === c);
            return <Fragment key={c}>{cats.length > 1 ? groupRow(`${pl}-${c}`, c, lc, 2) : null}{lc.map(row)}</Fragment>;
          })}
        </Fragment>
      );
    });
  }

  const headSx = { fontSize: 11, fontWeight: 600, lineHeight: 1.25, whiteSpace: "normal", letterSpacing: "0.03em", color: "#fff", bgcolor: "navy.main", py: 1, px: 0.5, borderColor: "rgba(255,255,255,0.18)" } as const;
  return (
    <Box component="section" id="projects-table" aria-label="Projects" sx={{ scrollMarginTop: 80, bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: RADIUS, overflow: "hidden", height: "100%" }}>
      <Stack direction={{ xs: "column", lg: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ lg: "center" }} sx={{ px: 2.5, pt: 2, pb: 1.75 }}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography component="h2" sx={{ fontSize: 14, fontWeight: 700 }}>Projects</Typography>
            <Box component="span" sx={{ "& > span": { fontSize: 10.5 } }}><CountPill n={sortedAll.length} /></Box>
            {picked ? <Chip size="small" color="primary" label={`แสดงเฉพาะ ${picked} · ดูทั้งหมด`} onClick={onClearPick} onDelete={onClearPick} /> : null}
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>คลิกรหัสโครงการเพื่อดูรายละเอียด · คลิกตัวเลขเพื่อดูเอกสาร · ชี้หัวคอลัมน์เพื่อดูนิยาม</Typography>
        </Box>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }} useFlexGap sx={{ flexWrap: "wrap" }}>
          <PillTabs
            label="Filter by priority"
            value={level}
            onChange={onLevel}
            items={[{ value: "all" as LevelFilter, label: "All", count: all.length }, ...LEVELS.map((l) => ({ value: l as LevelFilter, label: LEVEL_LABEL[l], count: all.filter((h) => levelOf(h) === l).length }))]}
          />
          <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} sx={{ minWidth: 147, "& .MuiInputBase-input, & .MuiInputLabel-root": { fontSize: 11 } }}>
            {SORTS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Group by" value={group} onChange={(e) => setGroup(e.target.value as "none" | "plant")} sx={{ minWidth: 126, "& .MuiInputBase-input, & .MuiInputLabel-root": { fontSize: 11 } }}>
            <MenuItem value="none">None</MenuItem>
            <MenuItem value="plant">Plant → Category</MenuItem>
          </TextField>
        </Stack>
      </Stack>
      <Box sx={{ overflowX: "auto", borderTop: 1, borderColor: "divider" }}>
        <Table size="small" sx={{ minWidth: 784, "& td": { borderColor: "divider" }, [GROUP_START_CELLS]: { pl: 1.25 }, [GROUP_BODY_CELLS]: { borderLeft: "2px solid", borderLeftColor: "grey.300" } }}>
          <TableHead>
            <TableRow>
              <TableCell rowSpan={2} sx={{ ...headSx, bgcolor: "navy.dark", pl: 2.5, position: "sticky", left: 0, zIndex: 2, verticalAlign: "bottom" }}>Project name</TableCell>
              <TableCell rowSpan={2} align="right" sx={{ ...headSx, bgcolor: "navy.dark", verticalAlign: "bottom" }}>Budget<br />(MB)</TableCell>
              {HEAD_GROUPS.map((g) => (
                <TableCell key={g.label} colSpan={g.span} sx={{ ...headSx, bgcolor: "navy.dark", textTransform: "uppercase", borderLeft: "2px solid rgba(255,255,255,0.45)", pb: 0.5 }}>{g.label}</TableCell>
              ))}
            </TableRow>
            <TableRow>
              {HEAD_COLS.map((c, i) => (
                <TableCell key={i} align={c.align} sx={{ ...headSx, borderLeft: GROUP_STARTS.includes(i) ? "2px solid rgba(255,255,255,0.45)" : 0, pr: i === HEAD_COLS.length - 1 ? 2 : 0.5 }}>
                  <Tooltip title={c.tip}><span style={{ cursor: "help" }}>{c.label}</span></Tooltip>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {body}
            {!list.length ? <TableRow><TableCell colSpan={COLS} align="center" sx={{ py: 5, color: "text.secondary" }}>ไม่พบโครงการตามตัวกรอง</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </Box>
      <TablePagination
        component="div" count={sortedAll.length} page={pg} rowsPerPage={perPage} rowsPerPageOptions={[5, 10, 25]}
        onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={(e) => { setPerPage(Number(e.target.value)); setPage(0); }}
        labelRowsPerPage="Rows per page"
        sx={{ borderTop: 1, borderColor: "divider", "& .MuiTablePagination-toolbar": { minHeight: 36 }, "& p, & .MuiSelect-select": { fontSize: 11.5 } }}
      />
      <Typography variant="caption" color="text.secondary" component="div" sx={{ fontSize: 10, px: 2.5, py: 1.25, borderTop: 1, borderColor: "divider" }}>
        OD n = เลยกำหนดแล้วยังไม่ปิด (กดตัวเลขเพื่อดูรายการ) · +MB ใต้งบ = เงินที่เสียไปรวม (NCR · CAR · FCR · DCR · ECN · VO · Rework) และ % ของงบ · Progress / Handover / Delay: แผนและวันส่งมอบเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning
        <br />Punchlist (ผ่านแล้ว / ทั้งหมด แยก A · B · C) เป็นข้อมูลตัวอย่าง จนกว่าจะเชื่อมแหล่งข้อมูล · เกณฑ์สี ITP / แบบ / Punch เป็นค่าตั้งต้น รอยืนยันกับ VP
      </Typography>
      <PunchDialog q={punch} onClose={() => setPunch(null)} />
      <IssueListDialog open={!!issues} onClose={() => setIssues(null)} title={issues?.title ?? ""} rows={issues?.rows ?? []} />
      <DocListDialog open={!!docs} onClose={() => setDocs(null)} projectCode={docs?.code} bucket={docs?.bucket} discipline={docs?.discipline} filter={docs?.filter} label={docs?.label} />
    </Box>
  );
}

// ───────────────────────────── Progress vs plan ─────────────────────────────
export function ProgressVsPlan({ list, hint, selected }: { list: ProjectHealth[]; hint?: ReactNode; selected?: string }) {
  const openProject = useContext(OpenProject);
  const rows = [...list].sort((a, b) => a.actual - a.plan - (b.actual - b.plan));
  return (
    <VCard title="Progress vs plan" count={list.length} hint={hint ?? <>ความคืบหน้าจริงเทียบแผน ณ วันนี้ · <b>คลิกเพื่อดู S-curve</b> · เรียงจากช้าที่สุด · <b>แผนเป็นข้อมูลตัวอย่าง</b> จนกว่าจะมีโมดูล Planning</>}>
      <Box sx={{ maxHeight: { xl: 760 }, overflowY: "auto", pr: 1 }}>
        {rows.map((h) => {
          const gap = h.actual - h.plan;
          return (
            <ButtonBase
              key={h.project.code}
              onClick={() => openProject(h.project.code)}
              aria-pressed={selected ? selected === h.project.code : undefined}
              sx={{ display: "block", width: "100%", textAlign: "left", py: 1.1, px: 1, mx: -1, borderRadius: 2, bgcolor: selected === h.project.code ? "primary.light" : undefined, "&:hover": { bgcolor: selected === h.project.code ? "primary.light" : "grey.50" }, "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" } }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 0.75 }}>
                <Typography sx={{ fontSize: 11, fontWeight: 700 }}>{h.project.code}</Typography>
                <DeltaPill value={gap} unit="pts" />
              </Stack>
              <PlanMeter actual={h.actual} plan={h.plan} tone={RAG_TONE[h.rag.d]} />
              <Stack direction="row" justifyContent="space-between" spacing={1} sx={{ mt: 0.6 }}>
                <Typography sx={{ fontSize: 9, color: "text.secondary" }}>จริง <b style={{ color: "inherit" }}>{h.actual.toFixed(0)}%</b> · แผน {h.plan.toFixed(0)}%</Typography>
                <Typography sx={{ fontSize: 9, color: h.behindDays ? `${RAG_TONE[h.rag.d]}.dark` : "text.disabled" }}>{h.behindDays ? `${h.behindDays} days late` : "On plan"}</Typography>
              </Stack>
            </ButtonBase>
          );
        })}
        {!rows.length ? <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>ไม่พบโครงการตามตัวกรอง</Typography> : null}
      </Box>
    </VCard>
  );
}

// ───────────────────────────── Project detail (dialog, replaces the old PM pages) ─────────────────────────────
function ProjectDetail({ h, onClose }: { h: ProjectHealth | null; onClose: () => void }) {
  if (!h) return null;
  const code = h.project.code;
  const rows: DocRow[] = DISCIPLINES.map((d) => ({ key: d, label: d, sub: DISCIPLINE_NAME[d], projectCode: code, discipline: d, summary: summarizeDocs(docsOf([code], d)) })).filter((r) => r.summary.total > 0);
  const cs = costSplit(h);
  const fact = (k: string, v: ReactNode) => (
    <Box sx={{ minWidth: 84 }}>
      <Typography variant="caption" color="text.secondary" component="div">{k}</Typography>
      <Typography component="div" sx={{ fontSize: 10, fontWeight: 600 }}>{v}</Typography>
    </Box>
  );
  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center"><span>{code}</span><LevelPill level={levelOf(h)} /></Stack>
          <Typography variant="body2" color="text.secondary" component="div">{h.project.name} · {h.project.plant} · {h.project.category} · PM {h.project.pm} · {h.project.contractor}</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack direction="row" spacing={3} useFlexGap sx={{ flexWrap: "wrap", mb: 2 }}>
          {fact("Budget", `${h.project.budgetMB.toLocaleString()} MB`)}
          {fact("Progress (actual / plan*)", `${h.actual.toFixed(0)}% / ${h.plan.toFixed(0)}%`)}
          {fact("SPI", h.spi.toFixed(2))}
          {fact("Delivery", <RagChip rag={h.rag.d} label={h.behindDays ? `+${h.behindDays} d` : "On plan"} />)}
          {fact("Handover (plan)", fmtDate(h.project.finish))}
          {fact("Quality", <RagChip rag={h.rag.q} label={`Score ${h.qualityScore}`} />)}
          {fact("Cost of change + rework", `${fmtMB(h.costTotal)} MB (${h.costPct.toFixed(1)}%)`)}
          {fact("NCR/CAR impact", `${fmtMB(cs.quality)} MB · ${h.qualityDelayDays} d`)}
        </Stack>
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Progress (S-curve)</Typography>
          <SCurveChart h={h} />
        </Box>
        {h.reasons.length ? (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>ทำไมต้อง Focus</Typography>
            {h.reasons.map((r) => <Typography key={r} variant="body2">• {r}</Typography>)}
          </Box>
        ) : null}
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Document status by discipline · คลิกตัวเลขเพื่อดูรายการเอกสาร</Typography>
        <DocStatusTable rows={rows} total={summarizeDocs(docsOf([code]))} />
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1 }}>* แผนเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning</Typography>
      </DialogContent>
    </Dialog>
  );
}

// ───────────────────────────── All-project document status (template page 2) ─────────────────────────────
/** Tab 2: all-project document status (owner's template page 2). */
export function DocumentStatusPage() {
  const { health, codes } = useScope();
  const [planScope, setPlanScope] = useState<PlanScope>("planned"); // default: compare with plan
  // Projects chosen for the chart (empty = all in scope).
  const [picked, setPicked] = useState<string[]>([]);
  const [showProgress, setShowProgress] = useState(true); // default: Progress vs plan open
  const chosen = picked.filter((c) => codes.includes(c));
  const current = chosen.length === 1 ? health.find((h) => h.project.code === chosen[0]) : undefined;
  const chartCodes = chosen.length ? chosen : codes;
  const counts = planScopeCounts(chartCodes);
  // Clicking a project in "Progress vs plan" narrows the chart to it (click again to clear).
  const selectProject = (code: string) => setPicked((c) => (c.length === 1 && c[0] === code ? [] : [code]));
  return (
    <OpenProject.Provider value={selectProject}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ mb: 1.5 }}>
        <Stack direction="row" spacing={1} alignItems="center" useFlexGap sx={{ flexWrap: "wrap" }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>เอกสาร</Typography>
          <PillTabs
            label="Documents with or without a plan date" value={planScope} onChange={setPlanScope}
            items={(["all", "planned", "unplanned"] as PlanScope[]).map((v) => ({ value: v, label: PLAN_SCOPE_LABEL[v], count: counts[v] }))}
          />
          <Typography variant="caption" color="text.secondary">แยกตามว่ามี plan date ใน ConZol หรือไม่</Typography>
        </Stack>
        <Button variant={showProgress ? "outlined" : "contained"} size="small" aria-expanded={showProgress} startIcon={showProgress ? <CloseRoundedIcon /> : <TimelineRoundedIcon />} onClick={() => setShowProgress((v) => !v)} sx={{ fontWeight: 700, px: 2 }}>
          {showProgress ? "ซ่อน Progress vs plan" : "ดู Progress & S-Curve"}
        </Button>
      </Stack>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, xl: showProgress ? 9.5 : 12 }} sx={{ minWidth: 0 }}>
          <Stack spacing={2}>
            <SubmissionChart
              codes={chartCodes} planScope={planScope} label={current?.project.code ?? (chosen.length ? `${chosen.length} โครงการ` : undefined)}
              picked={chosen} projects={health.map((h) => h.project)} onPick={setPicked}
            />
            {current && showProgress ? (
              <SCurveCard key={current.project.code} h={current} />
            ) : null}
            <AllProjectDocs list={health} planScope={planScope} />
          </Stack>
        </Grid>
        {showProgress ? (
          <Grid size={{ xs: 12, xl: 2.5 }} sx={{ order: { xs: -1, xl: 0 } }}>
            <ProgressVsPlan list={health} selected={current?.project.code} hint={<>ความคืบหน้างานเทียบแผน · <b>คลิกโครงการเพื่อดูเอกสารและ S-curve ของโครงการนั้น</b> · คลิกซ้ำเพื่อยกเลิก</>} />
          </Grid>
        ) : null}
      </Grid>
    </OpenProject.Provider>
  );
}

const DOC_SORTS: [DocSortKey, string][] = [
  ["overdue", "Most overdue"], ["inProcess", "Most in process"], ["pending", "Most pending"],
  ["remaining", "Most remaining"], ["approved", "Most approved"], ["total", "Most documents"], ["code", "Project (A–Z)"],
];
type DocSortKey = "overdue" | "inProcess" | "pending" | "remaining" | "approved" | "total" | "code";

function AllProjectDocs({ list, planScope }: { list: ProjectHealth[]; planScope: PlanScope }) {
  const [sort, setSort] = useState<DocSortKey>("overdue");
  const codes = list.map((h) => h.project.code);
  const keep = inPlanScope(planScope);
  const rows: DocRow[] = list
    .map((h) => ({ key: h.project.code, label: h.project.code, sub: h.project.name, projectCode: h.project.code, summary: summarizeDocs(docsOf([h.project.code]).filter(keep)) }))
    .sort((a, b) => (sort === "code" ? 0 : b.summary[sort] - a.summary[sort]) || a.label.localeCompare(b.label));
  return (
    <VCard
      title="Document status · all projects" count={list.length} hint="แทนการเปิด ConZol ทีละโครงการ · คลิกตัวเลข (เช่น Overdue) เพื่อดูรายละเอียดเอกสาร"
      action={
        <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value as DocSortKey)} sx={{ minWidth: 156, "& .MuiInputBase-input, & .MuiInputLabel-root": { fontSize: 11 } }}>
          {DOC_SORTS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
        </TextField>
      }
    >
      <Box sx={{ overflowX: "auto" }}>
        <DocStatusTable
          rows={rows} total={summarizeDocs(docsOf(codes).filter(keep))}
          filter={(d) => codes.includes(d.projectCode) && keep(d)}
          filterNote={planScope === "all" ? undefined : PLAN_SCOPE_LABEL[planScope]}
        />
      </Box>
    </VCard>
  );
}

// ───────────────────────────── Page ─────────────────────────────
export function OverviewPage() {
  const { health } = useScope();
  const [level, setLevel] = useState<LevelFilter>("all");
  const [detail, setDetail] = useState<string | null>(null);
  const [picked, setPicked] = useState<string>();
  const list = level === "all" ? health : health.filter((h) => levelOf(h) === level);
  const selected = list.some((h) => h.project.code === picked) ? picked : undefined;
  const pick = (code: string) => setPicked(selected === code ? undefined : code);
  const changeLevel = (l: LevelFilter) => { setPicked(undefined); setLevel(l); };

  return (
    <OpenProject.Provider value={setDetail}>
      {level !== "all" ? (
        <Stack direction="row" sx={{ mb: 1.5 }}>
          <Chip
            size="small" onDelete={() => changeLevel("all")} deleteIcon={<CloseRoundedIcon />}
            label={`Priority: ${LEVEL_LABEL[level]} · ${list.length} โครงการ (กรองทั้งหน้า)`}
            sx={{ bgcolor: LEVEL_META[level].bg, color: LEVEL_META[level].fg, fontWeight: 600, "& .MuiChip-deleteIcon": { color: "inherit" } }}
          />
        </Stack>
      ) : null}
      <Grid container spacing={2}>
        <Grid size={12}>
          <VCard title="Priority breakdown" count={list.length} hint="วัดจากเวลาที่เสีย และเงินที่เสีย (NCR · CAR · FCR · DCR · ECN · VO · Rework) · คลิกสีเพื่อกรองทั้งหน้า · คลิกช่อง Heatmap เพื่อดูเฉพาะโครงการนั้นในตาราง (คลิกซ้ำเพื่อดูทั้งหมด)">
            <Grid container spacing={2} alignItems="flex-start">
              <Grid size={{ xs: 12, md: 3 }}>
                <PriorityDonut list={health} level={level} onLevel={changeLevel} />
              </Grid>
              <Grid size={{ xs: 12, md: 9 }} sx={{ minWidth: 0 }}>
                <PortfolioHeatmap list={list} selected={selected} onPick={pick} problems={problemsOf} />
              </Grid>
            </Grid>
            <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1 }}>
              <b>เกณฑ์สี</b> (ใช้ทั้ง Donut และ Heatmap · rule-based ไม่ใช่ AI): {LEVELS.map((l) => `${LEVEL_COLOUR_TH[l]} = ${LEVEL_RULE[l]}`).join(" · ")} · ช้า = จำนวนวันที่ล่าช้ากว่าแผน ณ วันนี้ · เสียเงิน = NCR · CAR · FCR · DCR · ECN · VO · Rework เทียบงบโครงการ · ชี้ที่ช่องเพื่อดูว่าเกินเกณฑ์ไหน
              <br />* จำนวนวันที่ช้า = เทียบผลงานวันนี้กับแผนงาน ไม่ใช่การคาดการณ์ (แผนเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning) · ค่าเสียหายเป็นข้อมูลตัวอย่างจนกว่าจะดึงจาก PDF ได้
            </Typography>
          </VCard>
        </Grid>

        <Grid size={12} sx={{ minWidth: 0 }}>
          <ProjectRegister list={list} all={health} level={level} onLevel={changeLevel} picked={selected} onClearPick={() => setPicked(undefined)} />
        </Grid>
      </Grid>
      <ProjectDetail h={health.find((h) => h.project.code === detail) ?? null} onClose={() => setDetail(null)} />
    </OpenProject.Provider>
  );
}
