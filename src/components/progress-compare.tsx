// Work progress vs document progress as S-curves on one % scale (Document Status page, both charts).
// Numbers come from metrics.progressCompare().
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { BarPlot } from "@mui/x-charts/BarChart";
import { ChartContainer } from "@mui/x-charts/ChartContainer";
import { ChartsAxisHighlight } from "@mui/x-charts/ChartsAxisHighlight";
import { ChartsGrid } from "@mui/x-charts/ChartsGrid";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { ChartsTooltip } from "@mui/x-charts/ChartsTooltip";
import { ChartsXAxis } from "@mui/x-charts/ChartsXAxis";
import { ChartsYAxis } from "@mui/x-charts/ChartsYAxis";
import { LinePlot } from "@mui/x-charts/LineChart";
import { useCallback, useMemo, useState } from "react";
import { COMPARE_CHART } from "@/app/theme/theme";
import { DocListDialog } from "@/components/detail";
import { MOCK_NOTE, SCurveChart, fmtPeople } from "@/components/s-curve";
import { SeriesFilter, type SeriesOption } from "@/components/series-filter";
import { VCard } from "@/components/vp-ui";
import { progressCompare, type CompareBucket, type ProjectHealth } from "@/data/metrics";
import type { ConzolDoc } from "@/data/types";

const pct = (v: number | null) => (v == null ? "—" : `${v.toFixed(0)}%`);
const fmtRfi = (v: number | null) => (v == null ? "—" : `${v.toLocaleString()} RFI`);
/** Difference in percentage points, from the rounded values shown on screen. */
const gap = (a: number | null, b: number | null) => (a == null || b == null ? null : Math.round(a) - Math.round(b));
const signed = (v: number | null) => (v == null ? "—" : v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
const gapColor = (v: number | null) => (v == null || v === 0 ? "text.secondary" : v > 0 ? "success.dark" : "error.dark");
const behind = (v: number) => (v === 0 ? "On plan" : v > 0 ? `${v}% ahead of plan` : `${-v}% behind plan`);

/** The same switch on both charts: filled = off (press to compare), outlined = comparing (press to close). */
export function CompareButton({ on, disabled, onClick }: { on: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <Button variant={on ? "outlined" : "contained"} aria-pressed={on} disabled={disabled} onClick={onClick} startIcon={on ? <CloseRoundedIcon /> : <TimelineRoundedIcon />} sx={{ fontWeight: 700, px: 2 }}>
      {on ? "ปิดการเทียบ" : "เทียบ S-Curve งาน กับ Progress RFI"}
    </Button>
  );
}

const COMPARE_HINT = <><b>น้ำเงิน = RFI</b> · <b>ส้ม = งาน</b> · <b>เขียวอมฟ้า = Budget ที่ใช้ไป</b> · <b>ม่วง = Manpower</b> (ดูค่าที่ชี้หรือในตาราง) · เส้นประ = แผน · เส้นทึบ = จริง · แท่ง = RFI รายเดือน (แกนขวา)</>;

/** Work S-curve of one project, with its own switch to add the document curves. */
export function SCurveCard({ h }: { h: ProjectHealth }) {
  const [on, setOn] = useState(false);
  return (
    <VCard
      title={`Progress (S-curve) · ${h.project.code}`}
      hint={on ? <>{COMPARE_HINT}<br />RFI นับเฉพาะที่มีแผน · แผนงานเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning · * {MOCK_NOTE}</> : <>ความคืบหน้างาน (ส้ม) เทียบแผน + Budget ที่ใช้ไป + Manpower · แผนเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning · * {MOCK_NOTE}</>}
      action={<CompareButton on={on} onClick={() => setOn((v) => !v)} />}
    >
      {on ? <ProgressCompare codes={[h.project.code]} curvesOnly /> : <SCurveChart h={h} />}
    </VCard>
  );
}

/** `curvesOnly` = the four S-curves without the monthly bars and the table. */
export function ProgressCompare({ codes, curvesOnly }: { codes: string[]; curvesOnly?: boolean }) {
  const data = useMemo(() => progressCompare(codes), [codes.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [dialog, setDialog] = useState<{ filter: (d: ConzolDoc) => boolean; title: string } | null>(null);
  const [shown, setShown] = useState<string[]>([
    ...(curvesOnly ? [] : ["per-plan", "per-submitted"]),
    "docs-plan", "docs-actual", "work-plan", "work-actual", "spend", "manpower",
  ]);
  // Long timelines: open the table with the current month in view.
  const showCurrent = useCallback((cell: HTMLTableCellElement | null) => {
    const box = cell?.closest<HTMLElement>("[data-scroll]");
    if (cell && box) box.scrollLeft = cell.offsetLeft - box.clientWidth * 0.7;
  }, []);

  const now = data.find((b) => b.current);
  if (!now) return <Typography color="text.secondary" sx={{ py: 4 }}>ไม่มีข้อมูลตามตัวกรอง</Typography>;
  const workGap = gap(now.work.actual, now.work.plan)!;
  const docGap = gap(now.docs.actual, now.docs.plan)!;
  const peopleMax = Math.ceil((Math.max(10, ...data.map((b) => b.manpower ?? 0)) * 1.15) / 10) * 10;

  const bars = [
    { id: "per-plan", label: "RFI รายเดือน · แผน", color: COMPARE_CHART.bar.plan, data: data.map((b) => b.per.plan) },
    { id: "per-submitted", label: "RFI รายเดือน · ส่งจริง", color: COMPARE_CHART.bar.submitted, data: data.map((b) => b.per.submitted) },
  ];
  const lines: { id: string; label: string; color: string; dashed: boolean; now: number | null; data: (number | null)[]; people?: boolean }[] = [
    { id: "docs-plan", label: "RFI · แผน", color: COMPARE_CHART.docs, dashed: true, now: now.docs.plan, data: data.map((b) => b.docs.plan) },
    { id: "docs-actual", label: "RFI · ส่งจริง", color: COMPARE_CHART.docs, dashed: false, now: now.docs.actual, data: data.map((b) => b.docs.actual) },
    { id: "work-plan", label: "งาน · แผน", color: COMPARE_CHART.work, dashed: true, now: now.work.plan, data: data.map((b) => b.work.plan) },
    { id: "work-actual", label: "งาน · จริง", color: COMPARE_CHART.work, dashed: false, now: now.work.actual, data: data.map((b) => b.work.actual) },
    { id: "spend", label: "Budget · ใช้ไปสะสม (% ของงบ) *", color: COMPARE_CHART.spend, dashed: false, now: now.spend, data: data.map((b) => b.spend), people: false },
    { id: "manpower", label: "Manpower · คน/วัน *", color: COMPARE_CHART.manpower, dashed: false, now: now.manpower, data: data.map((b) => b.manpower), people: true },
  ];
  const filterItems: SeriesOption[] = [
    ...(curvesOnly ? [] : bars.map((b) => ({ id: b.id, label: b.label, color: b.color, kind: "bar" as const }))),
    ...lines.map((l) => ({ id: l.id, label: l.label, color: l.color, kind: "line" as const })),
  ];
  const visibleBars = curvesOnly ? [] : bars.filter((b) => shown.includes(b.id));
  const visibleLines = lines.filter((l) => shown.includes(l.id));

  const openDocs = (b: CompareBucket, actual: boolean) =>
    setDialog({
      title: `RFI ${actual ? "submitted" : "planned"} cumulative to ${b.label}`,
      filter: (d) => codes.includes(d.projectCode) && d.docType === "RFI" && !!d.planDate && (actual ? !!d.submitDate && d.submitDate <= b.to : d.planDate <= b.to),
    });

  const cellSx = { px: 0.75, py: 0.5, fontSize: 9, fontVariantNumeric: "tabular-nums", borderRight: 1, borderRightColor: "divider", minWidth: 36 } as const;
  const stickySx = { ...cellSx, position: "sticky", zIndex: 1, bgcolor: "background.paper", whiteSpace: "nowrap" } as const;
  const headSx = { ...cellSx, bgcolor: "navy.main", color: "#fff", fontWeight: 700, fontSize: 8, borderRightColor: "rgba(255,255,255,0.18)", whiteSpace: "nowrap" } as const;

  const link = (b: CompareBucket, v: number | null, actual: boolean) =>
    v == null ? <Box component="span" sx={{ color: "text.disabled" }}>—</Box> : (
      <ButtonBase onClick={() => openDocs(b, actual)} sx={{ fontSize: 9, fontWeight: 700, color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, borderRadius: 1, px: 0.25 }}>{pct(v)}</ButtonBase>
    );
  const delta = (v: number | null) => <Box component="span" sx={{ fontWeight: 700, color: gapColor(v) }}>{signed(v)}</Box>;
  const rows: { group: string; color?: string; items: { label: string; cell: (b: CompareBucket) => React.ReactNode }[] }[] = [
    { group: "งาน", color: COMPARE_CHART.work, items: [
      { label: "แผน", cell: (b) => pct(b.work.plan) },
      { label: "จริง", cell: (b) => pct(b.work.actual) },
      { label: "Ahead / behind", cell: (b) => delta(gap(b.work.actual, b.work.plan)) },
    ] },
    { group: "RFI", color: COMPARE_CHART.docs, items: [
      { label: "แผน", cell: (b) => link(b, b.docs.plan, false) },
      { label: "ส่งจริง", cell: (b) => link(b, b.docs.actual, true) },
      { label: "Ahead / behind", cell: (b) => delta(gap(b.docs.actual, b.docs.plan)) },
    ] },
    { group: "Budget *", color: COMPARE_CHART.spend, items: [{ label: "ใช้ไป % งบ", cell: (b) => pct(b.spend) }] },
    { group: "Manpower *", color: COMPARE_CHART.manpower, items: [{ label: "คน / วัน", cell: (b) => (b.manpower == null ? "—" : b.manpower.toLocaleString()) }] },
  ];

  return (
    <>
      <Stack direction="row" spacing={2} useFlexGap alignItems="center" justifyContent="space-between" sx={{ flexWrap: "wrap", mb: 1 }}>
        <Stack direction="row" spacing={3} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>ณ วันนี้</Typography>
          <Typography variant="body2"><Box component="b" sx={{ color: COMPARE_CHART.work }}>งาน {pct(now.work.actual)}</Box> · {behind(workGap)}</Typography>
          <Typography variant="body2"><Box component="b" sx={{ color: COMPARE_CHART.docs }}>RFI {pct(now.docs.actual)}</Box> · {behind(docGap)}</Typography>
          <Typography variant="body2"><Box component="b" sx={{ color: COMPARE_CHART.spend }}>Budget ใช้ไป {pct(now.spend)}</Box> · Manpower {now.manpower?.toLocaleString() ?? "—"} คน/วัน *</Typography>
        </Stack>
        <SeriesFilter items={filterItems} value={shown} onApply={setShown} />
      </Stack>

      <Box sx={{ overflowX: "auto" }}><Box sx={{ minWidth: 490 }}>
        <ChartContainer
          key={visibleBars.length ? "bars" : "lines"}
          height={curvesOnly ? 320 : 400}
          skipAnimation
          margin={{ left: 3, right: 3, top: 11, bottom: 3 }}
          xAxis={[{ id: "period", scaleType: "band", data: data.map((b) => b.label), categoryGapRatio: 0.35, barGapRatio: 0.08 }]}
          yAxis={[
            { id: "pct", position: "left", width: 60, min: 0, max: 100, label: "Cumulative (%)", valueFormatter: (v: number) => `${v}%` },
            // Head room keeps the monthly bars in the lower part, under the curves.
            ...(visibleBars.length ? [{ id: "per", position: "right" as const, width: 43, min: 0, max: Math.max(4, ...data.map((b) => Math.max(b.per.plan, b.per.submitted ?? 0))) * 2, label: "Monthly (RFI)" }] : []),
            // Manpower has its own scale (no visible axis yet: its tick labels do not render in this chart). Read values on hover or in the table.
            { id: "people", position: "none" as const, min: 0, max: peopleMax },
          ]}
          series={[
            ...visibleBars.map((b) => ({ type: "bar" as const, id: b.id, yAxisId: "per", label: b.label, color: b.color, data: b.data, valueFormatter: fmtRfi })),
            ...visibleLines.map((l) => ({ type: "line" as const, id: l.id, yAxisId: l.people ? "people" : "pct", label: l.label, color: l.color, data: l.data, curve: "monotoneX" as const, valueFormatter: l.people ? fmtPeople : pct })),
          ]}
          sx={{
            "& .MuiBarElement-root": { fillOpacity: 0.3 },
            "& .MuiLineElement-root": { strokeWidth: 3 },
            '& .MuiLineElement-series-docs-plan, & .MuiLineElement-root[data-series="docs-plan"], & .MuiLineElement-series-work-plan, & .MuiLineElement-root[data-series="work-plan"]': { strokeDasharray: "6 5", strokeWidth: 2 },
          }}
        >
          <ChartsGrid horizontal />
          <BarPlot />
          <LinePlot />
          <ChartsReferenceLine x={now.label} lineStyle={{ strokeDasharray: "3 4" }} label="This month" labelStyle={{ fontSize: 7.5 }} labelAlign="start" />
          <ChartsXAxis axisId="period" />
          <ChartsYAxis axisId="pct" />
          {visibleBars.length ? <ChartsYAxis axisId="per" /> : null}
          <ChartsAxisHighlight x="band" />
          <ChartsTooltip trigger="axis" />
        </ChartContainer>
      </Box></Box>

      <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: "wrap", mt: 1, mb: 1.5 }}>
        {visibleBars.map((b) => (
          <Stack key={b.id} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: b.color, opacity: 0.35 }} />
            <Typography variant="caption" color="text.secondary">{b.label}</Typography>
          </Stack>
        ))}
        {visibleLines.map((l) => (
          <Stack key={l.id} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 15, borderTop: "2px", borderStyle: l.dashed ? "dashed" : "solid", borderColor: l.color }} />
            <Typography variant="caption" color="text.secondary">{l.label}</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>{l.people ? fmtPeople(l.now) : pct(l.now)}</Typography>
          </Stack>
        ))}
      </Stack>

      <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 1 }}>* {MOCK_NOTE}</Typography>
      {curvesOnly ? null : (
      <Box data-scroll sx={{ overflowX: "auto", border: 1, borderColor: "divider", position: "relative" }}>
        <Table size="small" aria-label="Work, RFI, budget and manpower per month">
          <TableHead>
            <TableRow>
              <TableCell colSpan={2} sx={{ ...headSx, position: "sticky", left: 0, zIndex: 2 }} />
              {data.map((b) => <TableCell key={b.label} ref={b.current ? showCurrent : undefined} align="center" sx={{ ...headSx, bgcolor: b.current ? "primary.main" : "navy.main" }}>{b.label}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((g) => g.items.map((item, i) => (
              <TableRow key={g.group + item.label}>
                {i === 0 ? <TableCell rowSpan={g.items.length} sx={{ ...stickySx, left: 0, fontWeight: 700, width: 78, minWidth: 78, color: g.color }}>{g.group}</TableCell> : null}
                <TableCell sx={{ ...stickySx, left: 78, color: "text.secondary", width: 67, minWidth: 67 }}>{item.label}</TableCell>
                {data.map((b) => <TableCell key={b.label} align="right" sx={cellSx}>{item.cell(b)}</TableCell>)}
              </TableRow>
            )))}
          </TableBody>
        </Table>
      </Box>
      )}
      <DocListDialog open={!!dialog} onClose={() => setDialog(null)} filter={dialog?.filter} label={dialog?.title} projectCode={codes.length === 1 ? codes[0] : undefined} />
    </>
  );
}
