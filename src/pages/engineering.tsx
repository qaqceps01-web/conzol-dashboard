// Engineering page: are the construction drawings reaching site in time? (drawing documents only, no construction progress)
// After the owner's vp_8.html draft, without its narrative takeaway banner. Numbers come from metrics.ts (drawingStats / drawingTrend).
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { LineChart } from "@mui/x-charts/LineChart";
import { useMemo, useState } from "react";
import { useScope } from "@/app/scope";
import { COMPARE_CHART } from "@/app/theme/theme";
import { DocListDialog } from "@/components/detail";
import { SeriesFilter, type SeriesOption } from "@/components/series-filter";
import { DeltaPill, PillTabs, VCard } from "@/components/vp-ui";
import { DRAWING_AMBER_PTS, DRAWING_DISCS, type DrawingDisc, drawingStats, drawingTone, drawingTrend, fmtDate, fmtMonth, isLateDrawing, isOverdueDrawing, keyTone, progressCompare, type Tone3 } from "@/data/metrics";
import { KEY_DRAWINGS } from "@/data/seed";
import type { ConzolDoc, KeyDrawing } from "@/data/types";

const DISC_NAME: Record<DrawingDisc, string> = { CE: "Civil Drw", ME: "Mechanical Drw", EE: "Electrical Drw" };
const LINE = { hasPlan: "#1F5FA8", plan: "#98A2B3", submitted: "#6D28D9", ifc: "#16A34A" } as const;

type SortKey = "late" | "lateMax" | "overdue" | "behind" | "code";
const SORTS: [SortKey, string][] = [
  ["late", "Most remaining"], ["lateMax", "Longest remaining"], ["overdue", "Most overdue"], ["behind", "Furthest behind MDL"], ["code", "Project (A–Z)"],
];

const TONE: Record<Tone3 | "n", { bg: string; fg: string; bar: string }> = {
  g: { bg: "success.light", fg: "success.dark", bar: "success.main" },
  a: { bg: "warning.light", fg: "warning.dark", bar: "warning.main" },
  r: { bg: "error.light", fg: "error.dark", bar: "error.main" },
  n: { bg: "grey.100", fg: "text.secondary", bar: "grey.400" },
};
const keyTip = (k: KeyDrawing) =>
  `${k.name} · ส่งแล้ว ${k.submitted} จากแผนถึงวันนี้ ${k.due} แผ่น (ทั้งหมด ${k.sheets} แผ่น · แผ่นแรกตามแผน ${fmtDate(k.planDate)})` +
  (k.lateDays ? ` · ค้างนานสุด ${k.lateDays} วัน` : !k.due ? " · ยังไม่ถึงแผน" : "");

/** Key drawing = code + submitted / due-by-plan sheets, toned by how far behind (no IFC status, owner Dec 2026). */
function KeyChip({ k }: { k: KeyDrawing }) {
  const tone = keyTone(k);
  const t = TONE[tone];
  return (
    <Tooltip title={keyTip(k)}>
      <Box sx={{ bgcolor: t.bg, color: t.fg, borderRadius: 1, px: 0.75, py: 0.25, minWidth: 54, textAlign: "center", lineHeight: 1.2 }}>
        <Box sx={{ fontSize: 12, fontWeight: 700 }}>{k.code}</Box>
        <Box sx={{ fontSize: 11.5, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{tone === "n" ? `แผน ${fmtDate(k.planDate).slice(0, 6)}` : `${k.submitted}/${k.due}`}</Box>
      </Box>
    </Tooltip>
  );
}

/** Submitted % of the MDL, toned green / yellow / red against the plan (red tick). */
function PlanBar({ pct, plan }: { pct: number; plan: number }) {
  const t = TONE[drawingTone(pct * 100, plan * 100)];
  return (
    <Box sx={{ position: "relative", width: 96, height: 9, bgcolor: "grey.200", borderRadius: 1, flexShrink: 0 }} aria-hidden>
      <Box sx={{ width: `${Math.min(100, pct * 100)}%`, height: "100%", bgcolor: t.bar, borderRadius: 1 }} />
      <Box sx={{ position: "absolute", top: -3, bottom: -3, left: `${Math.min(100, plan * 100)}%`, width: 2, bgcolor: "text.primary" }} />
    </Box>
  );
}

type SeriesKey = "hasPlan" | "plan" | "submitted" | "ifc" | "workPlan" | "workActual";
const SERIES: (SeriesOption & { id: SeriesKey; dashed?: boolean })[] = [
  { id: "hasPlan", label: "มี Plan (MDL) แล้ว", color: LINE.hasPlan, dashed: true },
  { id: "plan", label: "แผนตาม MDL", color: LINE.plan },
  { id: "submitted", label: "Submitted", color: LINE.submitted },
  { id: "ifc", label: "IFC", color: LINE.ifc },
  { id: "workPlan", label: "Work plan (แผนงาน)", color: COMPARE_CHART.work, dashed: true },
  { id: "workActual", label: "Work actual (งานจริง)", color: COMPARE_CHART.work },
];

function TrendCard({ codes, label, onClose, onAll }: { codes: string[]; label: string; onClose: () => void; onAll?: () => void }) {
  // IFC is off by default and can be switched on (owner, Dec 2026).
  const [shown, setShown] = useState<string[]>(["hasPlan", "plan", "submitted", "workPlan", "workActual"]);
  const on: Record<SeriesKey, boolean> = {
    hasPlan: shown.includes("hasPlan"),
    plan: shown.includes("plan"),
    submitted: shown.includes("submitted"),
    ifc: shown.includes("ifc"),
    workPlan: shown.includes("workPlan"),
    workActual: shown.includes("workActual"),
  };
  const byLabel = useMemo(() => new Map(progressCompare(codes).map((b) => [b.label, b.work])), [codes.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <VCard
      title="Trend แบบ + S-curve งาน เทียบแผน"
      hint={<>{label} · เส้นน้ำเงินประ = สัดส่วนแบบที่มี Plan (MDL) แล้ว · เส้นเทา = แผนส่งแบบตาม MDL · Submitted = แบบที่ส่งเข้าระบบ ConZol แล้ว · ส้ม = งาน (ประ = แผน, ทึบ = จริง) · * แผนงานเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning</>}
      action={
        <Stack direction="row" spacing={0.5}>
          {onAll ? <Button size="small" onClick={onAll}>All projects</Button> : null}
          <Button size="small" onClick={onClose} startIcon={<CloseRoundedIcon />}>Close</Button>
        </Stack>
      }
    >
      <Stack direction="row" spacing={1} alignItems="center" useFlexGap sx={{ flexWrap: "wrap", mb: 1.5 }}>
        <SeriesFilter items={SERIES} value={shown} onApply={setShown} align="left" />
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: "wrap" }}>
          {SERIES.filter((x) => on[x.id]).map((x) => (
            <Stack key={x.id} direction="row" spacing={0.5} alignItems="center">
              <Box sx={{ width: 14, borderTop: "2px", borderStyle: x.dashed ? "dashed" : "solid", borderColor: x.color }} />
              <Typography variant="caption" color="text.secondary">{x.label}</Typography>
            </Stack>
          ))}
        </Stack>
      </Stack>
      <Stack spacing={2}>
        {DRAWING_DISCS.map((d) => {
          const rows = drawingTrend(codes, d);
          const now = [...rows].reverse().find((r) => r.submitted !== null)!;
          // Work S-curve (same for every discipline: work progress is not split by discipline), matched to the month axis by label.
          const work = rows.map((r) => byLabel.get(fmtMonth(r.month)));
          const workNow = byLabel.get(fmtMonth(now.month));
          return (
            <Box key={d}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 0.25 }}>
                <Typography sx={{ fontSize: 18, fontWeight: 700 }}>{d}</Typography>
                <DeltaPill value={Math.round(now.submitted! - now.plan)} unit="%" />
              </Stack>
              <Stack spacing={0.25} sx={{ mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                  <Box component="b" sx={{ color: "text.primary" }}>เอกสาร:</Box>{" "}
                  มีแผน <Box component="b" sx={{ color: LINE.hasPlan }}>{Math.round(now.hasPlan)}%</Box>
                  {" · "}Today Plan <Box component="b" sx={{ color: "text.primary" }}>{Math.round(now.plan)}%</Box>
                  {" · "}Actual <Box component="b" sx={{ color: LINE.submitted }}>{Math.round(now.submitted!)}%</Box>
                  {on.ifc ? <>{" · "}IFC <Box component="b" sx={{ color: LINE.ifc }}>{Math.round(now.ifc!)}%</Box></> : null}
                </Typography>
                {workNow ? (
                  <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: "tabular-nums" }}>
                    <Box component="b" sx={{ color: "text.primary" }}>งาน:</Box>{" "}
                    Actual <Box component="b" sx={{ color: COMPARE_CHART.work }}>{Math.round(workNow.actual ?? 0)}%</Box>
                    {" vs "}Plan <Box component="b" sx={{ color: "text.primary" }}>{Math.round(workNow.plan)}%</Box>
                  </Typography>
                ) : null}
              </Stack>
              <LineChart
                height={170}
                xAxis={[{ scaleType: "point", data: rows.map((r) => fmtMonth(r.month)), tickLabelInterval: (_v, i) => i % 3 === 0 }]}
                yAxis={[{ min: 0, max: 100, valueFormatter: (v: number) => `${v}%` }]}
                hideLegend
                series={[
                  ...(on.hasPlan ? [{ id: `has-plan-${d}`, data: rows.map((r) => r.hasPlan), label: "มี Plan (MDL) แล้ว", color: LINE.hasPlan, showMark: false, valueFormatter: (v: number | null) => (v == null ? "—" : `${v}%`) }] : []),
                  ...(on.plan ? [{ data: rows.map((r) => r.plan), label: "แผนตาม MDL", color: LINE.plan, showMark: false, valueFormatter: (v: number | null) => (v == null ? "—" : `${v}%`) }] : []),
                  ...(on.submitted ? [{ data: rows.map((r) => r.submitted), label: "Submitted", color: LINE.submitted, showMark: false, valueFormatter: (v: number | null) => (v == null ? "—" : `${v}%`) }] : []),
                  ...(on.ifc ? [{ data: rows.map((r) => r.ifc), label: "IFC", color: LINE.ifc, showMark: false, valueFormatter: (v: number | null) => (v == null ? "—" : `${v}%`) }] : []),
                  ...(on.workPlan ? [{ id: `work-plan-${d}`, data: work.map((w) => w?.plan ?? null), label: "Work plan (แผนงาน)", color: COMPARE_CHART.work, showMark: false, valueFormatter: (v: number | null) => (v == null ? "—" : `${Math.round(v)}%`) }] : []),
                  ...(on.workActual ? [{ id: `work-actual-${d}`, data: work.map((w) => w?.actual ?? null), label: "Work actual (งานจริง)", color: COMPARE_CHART.work, showMark: false, valueFormatter: (v: number | null) => (v == null ? "—" : `${Math.round(v)}%`) }] : []),
                ]}
                margin={{ left: 8, right: 8, top: 8, bottom: 8 }}
                sx={{
                  "& .MuiLineElement-root": { strokeWidth: 2.5 },
                  [`& .MuiLineElement-series-has-plan-${d}, & .MuiLineElement-root[data-series="has-plan-${d}"]`]: { strokeDasharray: "4 4", strokeWidth: 2 },
                  [`& .MuiLineElement-series-work-plan-${d}, & .MuiLineElement-root[data-series="work-plan-${d}"]`]: { strokeDasharray: "6 5", strokeWidth: 2 },
                }}
              />
            </Box>
          );
        })}
      </Stack>
    </VCard>
  );
}

export function EngineeringPage() {
  const { health, codes } = useScope();
  const [disc, setDisc] = useState<DrawingDisc>("ME");
  const [sort, setSort] = useState<SortKey>("late");
  // Trend (left, drawing trend + work S-curve) is open by default (owner, Dec 2026). No "Progress vs plan" panel on this page. A project picked in the table narrows the Trend.
  const [showTrend, setShowTrend] = useState(true);
  const [picked, setPicked] = useState<string>();
  const pickedOk = picked && codes.includes(picked) ? picked : undefined;
  const pick = (code: string) => { setPicked(pickedOk === code ? undefined : code); setShowTrend(true); };
  const [docs, setDocs] = useState<{ code?: string; discipline: DrawingDisc; filter: (d: ConzolDoc) => boolean; label: string } | null>(null);

  const rows = health
    .map((h) => {
      const code = h.project.code;
      const per = Object.fromEntries(DRAWING_DISCS.map((d) => [d, drawingStats(code, d)])) as Record<DrawingDisc, ReturnType<typeof drawingStats>>;
      const pl = (d: DrawingDisc) => (per[d].total ? per[d].due / per[d].total : 0);
      return { h, code, per, pl, key: KEY_DRAWINGS.filter((k) => k.projectCode === code && k.discipline === disc), s: per[disc] };
    })
    .sort((a, b) => {
      const by: Record<SortKey, number> = {
        late: b.s.late - a.s.late,
        lateMax: b.s.lateMax - a.s.lateMax,
        overdue: b.s.overdue - a.s.overdue,
        behind: a.s.pctVsPlan - b.s.pctVsPlan,
        code: 0,
      };
      return by[sort] || a.code.localeCompare(b.code);
    });

  const headSx = { fontSize: 11, fontWeight: 600, color: "#fff", bgcolor: "navy.main", whiteSpace: "nowrap", py: 1, borderColor: "rgba(255,255,255,0.18)" } as const;
  return (
    <>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ mb: 1.5 }}>
        <Box>
          <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700 }}>Engineering Phase · แบบก่อสร้างส่งถึงหน้างานทันไหม</Typography>
          <Typography variant="body2" color="text.secondary">Trend ด้านซ้าย = S-curve ความคืบหน้างาน + แบบสะสมเทียบแผน MDL · ใช้ดูว่าหน้างานล่าช้าเพราะแบบช้า หรือแบบยังไม่ final</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant={showTrend ? "outlined" : "contained"} size="small" aria-expanded={showTrend} startIcon={showTrend ? <CloseRoundedIcon /> : <TimelineRoundedIcon />} onClick={() => setShowTrend((v) => !v)} sx={{ fontWeight: 700, px: 2 }}>
            {showTrend ? "Hide Trend" : "Trend"}
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={2}>
        {showTrend ? (
          <Grid size={{ xs: 12, xl: 3.5 }} sx={{ minWidth: 0 }}>
            <TrendCard
              key={pickedOk ?? "all"}
              codes={pickedOk ? [pickedOk] : [...codes]}
              label={pickedOk ? `${pickedOk} ${health.find((h) => h.project.code === pickedOk)?.project.name ?? ""}` : `รวม ${codes.length} โครงการตามตัวกรอง`}
              onClose={() => setShowTrend(false)}
              onAll={pickedOk ? () => setPicked(undefined) : undefined}
            />
          </Grid>
        ) : null}
        <Grid size={{ xs: 12, xl: showTrend ? 8.5 : 12 }} sx={{ minWidth: 0 }}>
      <VCard
        title="Drawings by project" count={rows.length}
        hint={`MDL = แผนส่งแบบ · % ส่งแล้ว / % ตามแผน (ขีดดำ = แผนวันนี้): เขียว = ถึงแผน · เหลือง = ช้ากว่าแผนไม่เกิน ${DRAWING_AMBER_PTS} จุด · แดง = ช้ากว่านั้น · แบบสำคัญ = ส่งแล้ว / ถึงกำหนดตามแผน (แผ่น): เขียว = ครบ · เหลือง = ครึ่งหนึ่งขึ้นไป · แดง = น้อยกว่าครึ่ง · เทา = ยังไม่ถึงแผน · คลิกชื่อโครงการเพื่อดู Trend ของโครงการนั้น`}
        action={
          <Stack direction="row" spacing={1} alignItems="center" useFlexGap sx={{ flexWrap: "wrap" }}>
            <PillTabs label="Key drawings discipline" value={disc} onChange={setDisc} items={DRAWING_DISCS.map((d) => ({ value: d, label: DISC_NAME[d] }))} />
            <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} sx={{ minWidth: 190, "& .MuiInputBase-input, & .MuiInputLabel-root": { fontSize: 11 } }}>
              {SORTS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
            </TextField>
          </Stack>
        }
      >
        <TableContainer sx={{ overflowX: "auto" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headSx}>Project</TableCell>
                <TableCell align="center" sx={headSx}>MDL</TableCell>
                <TableCell sx={headSx}>Submitted / plan (CE · ME · EE)</TableCell>
                <TableCell sx={headSx}>Key drawings · {DISC_NAME[disc]}: {rows[0]?.key.map((k) => k.code).join(" · ")}</TableCell>
                <TableCell align="right" sx={headSx}><Tooltip title="แบบที่มีแผนแต่ยังไม่ได้ส่งตามแผน (เลยวันแผน MDL แล้วยังไม่ submit)"><span>Remaining</span></Tooltip></TableCell>
                <TableCell align="right" sx={headSx}><Tooltip title="แบบที่ส่งแล้วแต่ยังไม่ได้รับอนุมัติ (A / B) ภายในวันครบกำหนด (Due date)"><span>Overdue</span></Tooltip></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.code} hover selected={pickedOk === r.code}>
                  <TableCell>
                    <ButtonBase onClick={() => pick(r.code)} aria-pressed={pickedOk === r.code} sx={{ display: "block", textAlign: "left", borderRadius: 1 }} aria-label={`Trend of ${r.code}`}>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3 }}>{r.code}</Typography>
                      <Typography variant="caption" color="text.secondary">{r.h.project.name}</Typography>
                    </ButtonBase>
                  </TableCell>
                  <TableCell align="center">
                    {r.h.project.mdlSubmitted
                      ? <Typography sx={{ fontWeight: 700, color: "success.dark" }} aria-label="MDL submitted">✓</Typography>
                      : <Typography sx={{ fontSize: 11, fontWeight: 700, color: "error.dark" }}>No MDL</Typography>}
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.25}>
                      {DRAWING_DISCS.map((d) => {
                        const s = r.per[d];
                        return (
                          <Stack key={d} direction="row" spacing={0.75} alignItems="center">
                            <Typography sx={{ fontSize: 12, fontWeight: 700, width: 24 }}>{d}</Typography>
                            <PlanBar pct={s.total ? s.submitted / s.total : 0} plan={r.pl(d)} />
                            <Typography sx={{ fontSize: 12, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                              {Math.round(s.total ? (s.submitted / s.total) * 100 : 0)}%
                              <Box component="span" sx={{ color: "text.secondary" }}>/{Math.round(r.pl(d) * 100)}%</Box>
                            </Typography>
                          </Stack>
                        );
                      })}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>{r.key.map((k) => <KeyChip key={k.code} k={k} />)}</Stack>
                  </TableCell>
                  <TableCell align="right">
                    {r.s.late ? (
                      <ButtonBase onClick={() => setDocs({ code: r.code, discipline: disc, filter: isLateDrawing, label: `${DISC_NAME[disc]} remaining (not submitted on plan)` })} sx={{ borderRadius: 1, px: 0.5 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "error.dark", textDecoration: "underline", textUnderlineOffset: 3 }}>{r.s.late}</Typography>
                      </ButtonBase>
                    ) : <Typography variant="body2" color="text.disabled">0</Typography>}
                  </TableCell>
                  <TableCell align="right">
                    {r.s.overdue ? (
                      <ButtonBase onClick={() => setDocs({ code: r.code, discipline: disc, filter: isOverdueDrawing, label: `${DISC_NAME[disc]} overdue (not approved by due date)` })} sx={{ borderRadius: 1, px: 0.5 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "error.dark", textDecoration: "underline", textUnderlineOffset: 3 }}>{r.s.overdue}</Typography>
                      </ButtonBase>
                    ) : <Typography variant="body2" color="text.disabled">0</Typography>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </VCard>

        </Grid>
      </Grid>
      <DocListDialog open={!!docs} onClose={() => setDocs(null)} projectCode={docs?.code} discipline={docs?.discipline} filter={docs?.filter} label={docs?.label} />
    </>
  );
}
