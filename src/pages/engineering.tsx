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
import { DeltaPill, PillTabs, VCard } from "@/components/vp-ui";
import { DRAWING_DISCS, type DrawingDisc, drawingStats, drawingTrend, fmtDate, fmtMonth, isDrawing, isLateDrawing, progressCompare } from "@/data/metrics";
import { KEY_DRAWINGS } from "@/data/seed";
import type { ConzolDoc, KeyDrawing } from "@/data/types";

const DISC_NAME: Record<DrawingDisc, string> = { CE: "Civil Drw", ME: "Mechanical Drw", EE: "Electrical Drw" };
const LINE = { plan: "#98A2B3", submitted: "#6D28D9", ifc: "#16A34A" } as const;

type SortKey = "late" | "lateMax" | "notFinal" | "behind" | "code";
const SORTS: [SortKey, string][] = [
  ["late", "Most late drawings"], ["lateMax", "Longest late"], ["notFinal", "Most not-final on site"], ["behind", "Furthest behind MDL"], ["code", "Project (A–Z)"],
];

const KEY_TONE: Record<KeyDrawing["state"], { bg: string; fg: string }> = {
  g: { bg: "success.light", fg: "success.dark" },
  a: { bg: "warning.light", fg: "warning.dark" },
  r: { bg: "error.light", fg: "error.dark" },
  n: { bg: "grey.100", fg: "text.secondary" },
};
const keyLabel = (k: KeyDrawing) => (k.state === "r" ? `${k.lateDays} d` : k.state === "a" ? "not final" : k.state === "g" ? "IFC" : fmtDate(k.planDate).slice(0, 6));
const keyTip = (k: KeyDrawing) =>
  `${k.name} · แผน ${fmtDate(k.planDate)} · ${k.state === "g" ? "IFC แล้ว" : k.state === "a" ? "ส่งแล้วแต่ยังไม่ final" : k.state === "r" ? `ช้า ${k.lateDays} วัน` : "ยังไม่ถึงแผน"}`;

function KeyChip({ k }: { k: KeyDrawing }) {
  const t = KEY_TONE[k.state];
  return (
    <Tooltip title={keyTip(k)}>
      <Box sx={{ bgcolor: t.bg, color: t.fg, borderRadius: 1, px: 0.75, py: 0.25, minWidth: 54, textAlign: "center", lineHeight: 1.2 }}>
        <Box sx={{ fontSize: 12, fontWeight: 700 }}>{k.code}</Box>
        <Box sx={{ fontSize: 10.5, fontWeight: 600 }}>{keyLabel(k)}</Box>
      </Box>
    </Tooltip>
  );
}

/** Submitted % of the MDL with the plan marked as a red tick. */
function PlanBar({ pct, plan }: { pct: number; plan: number }) {
  return (
    <Box sx={{ position: "relative", width: 96, height: 9, bgcolor: "grey.200", borderRadius: 1, flexShrink: 0 }} aria-hidden>
      <Box sx={{ width: `${Math.min(100, pct * 100)}%`, height: "100%", bgcolor: "text.primary", borderRadius: 1 }} />
      <Box sx={{ position: "absolute", top: -3, bottom: -3, left: `${Math.min(100, plan * 100)}%`, width: 2, bgcolor: "error.main" }} />
    </Box>
  );
}

function TrendCard({ codes, label, onClose, onAll }: { codes: string[]; label: string; onClose: () => void; onAll?: () => void }) {
  const byLabel = useMemo(() => new Map(progressCompare(codes).map((b) => [b.label, b.work])), [codes.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <VCard
      title="Trend แบบ + S-curve งาน เทียบแผน"
      hint={<>{label} · ส้ม = งาน (ประ = แผน, ทึบ = จริง) · เทา = แผน MDL · ม่วง = แบบส่งแล้ว · เขียว = IFC · * แผนงานเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning</>}
      action={
        <Stack direction="row" spacing={0.5}>
          {onAll ? <Button size="small" onClick={onAll}>All projects</Button> : null}
          <Button size="small" onClick={onClose} startIcon={<CloseRoundedIcon />}>Close</Button>
        </Stack>
      }
    >
      <Stack spacing={2}>
        {DRAWING_DISCS.map((d) => {
          const rows = drawingTrend(codes, d);
          const now = [...rows].reverse().find((r) => r.submitted !== null)!;
          // Work S-curve (same for every discipline: work progress is not split by discipline), matched to the month axis by label.
          const work = rows.map((r) => byLabel.get(fmtMonth(r.month)));
          const workNow = byLabel.get(fmtMonth(now.month));
          return (
            <Box key={d}>
              <Stack direction="row" spacing={1} alignItems="baseline" useFlexGap sx={{ flexWrap: "wrap" }}>
                <Typography sx={{ fontSize: 18, fontWeight: 700 }}>{d}</Typography>
                <Typography variant="body2" color="text.secondary">
                  ส่งแล้ว {Math.round(now.submitted!)}% · IFC {Math.round(now.ifc!)}% · แผน {Math.round(now.plan)}%
                  {workNow ? ` · งาน ${Math.round(workNow.actual ?? 0)}% (แผน ${Math.round(workNow.plan)}%)` : ""}
                </Typography>
                <Box sx={{ flex: 1 }} />
                <DeltaPill value={Math.round(now.submitted! - now.plan)} unit="%" />
              </Stack>
              <LineChart
                height={170}
                xAxis={[{ scaleType: "point", data: rows.map((r) => fmtMonth(r.month)), tickLabelInterval: (_v, i) => i % 3 === 0 }]}
                yAxis={[{ min: 0, max: 100, valueFormatter: (v: number) => `${v}%` }]}
                series={[
                  { data: rows.map((r) => r.plan), label: "Plan (MDL)", color: LINE.plan, showMark: false, valueFormatter: (v) => (v == null ? "—" : `${v}%`) },
                  { data: rows.map((r) => r.submitted), label: "Submitted", color: LINE.submitted, showMark: false, valueFormatter: (v) => (v == null ? "—" : `${v}%`) },
                  { data: rows.map((r) => r.ifc), label: "IFC", color: LINE.ifc, showMark: false, valueFormatter: (v) => (v == null ? "—" : `${v}%`) },
                  { id: `work-plan-${d}`, data: work.map((w) => w?.plan ?? null), label: "Work plan", color: COMPARE_CHART.work, showMark: false, valueFormatter: (v) => (v == null ? "—" : `${Math.round(v)}%`) },
                  { id: `work-actual-${d}`, data: work.map((w) => w?.actual ?? null), label: "Work actual", color: COMPARE_CHART.work, showMark: false, valueFormatter: (v) => (v == null ? "—" : `${Math.round(v)}%`) },
                ]}
                margin={{ left: 8, right: 8, top: 8, bottom: 8 }}
                sx={{
                  "& .MuiLineElement-root": { strokeWidth: 2.5 },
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
        notFinal: b.s.toSite - a.s.toSite,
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
          <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700 }}>Engineering · แบบก่อสร้างส่งถึงหน้างานทันไหม</Typography>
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
        hint="MDL = แผนส่งแบบ · % ส่งแล้ว/แผน = แบบที่ส่งแล้วเทียบแบบที่ถึงกำหนดตาม MDL (ขีดแดง = แผน) · แบบสำคัญ: เขียว = IFC · เหลือง = ส่งแล้วแต่ยังไม่ final · แดง = ช้า (วัน) · เทา = ยังไม่ถึงแผน · คลิกชื่อโครงการเพื่อดู Trend ของโครงการนั้น"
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
                <TableCell align="right" sx={headSx}>Late (drawings)</TableCell>
                <TableCell align="right" sx={headSx}>Not final on site</TableCell>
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
                      <ButtonBase onClick={() => setDocs({ code: r.code, discipline: disc, filter: isLateDrawing, label: `${DISC_NAME[disc]} late vs MDL` })} sx={{ flexDirection: "column", alignItems: "flex-end", borderRadius: 1, px: 0.5 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "error.dark", textDecoration: "underline", textUnderlineOffset: 3 }}>{r.s.late}</Typography>
                        <Typography variant="caption" color="text.secondary">สูงสุด {r.s.lateMax} วัน</Typography>
                      </ButtonBase>
                    ) : <Typography variant="body2" color="text.disabled">0</Typography>}
                  </TableCell>
                  <TableCell align="right">
                    {r.s.toSite ? (
                      <ButtonBase onClick={() => setDocs({ code: r.code, discipline: disc, filter: (d) => isDrawing(d) && !!d.toSite, label: `${DISC_NAME[disc]} used on site, not IFC` })} sx={{ borderRadius: 1, px: 0.5 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "warning.dark", textDecoration: "underline", textUnderlineOffset: 3 }}>{r.s.toSite}</Typography>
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
