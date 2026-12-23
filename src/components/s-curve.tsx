// Work S-curve of one project: work plan and actual (orange), budget used (teal), manpower (purple).
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ChartContainer } from "@mui/x-charts/ChartContainer";
import { ChartsAxisHighlight } from "@mui/x-charts/ChartsAxisHighlight";
import { ChartsGrid } from "@mui/x-charts/ChartsGrid";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { ChartsTooltip } from "@mui/x-charts/ChartsTooltip";
import { ChartsXAxis } from "@mui/x-charts/ChartsXAxis";
import { ChartsYAxis } from "@mui/x-charts/ChartsYAxis";
import { LinePlot } from "@mui/x-charts/LineChart";
import { useMemo } from "react";
import { COMPARE_CHART } from "@/app/theme/theme";
import { fmtDate, fmtMonth, progressCompare, sCurve, type ProjectHealth } from "@/data/metrics";
import { PLAN_NOTE } from "@/data/seed";

export const MOCK_NOTE = "Budget และ Manpower เป็นข้อมูลตัวอย่าง จนกว่าจะเชื่อมแหล่งการเงิน และประวัติ Daily Report";
export const fmtPeople = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v)} คน`);

/** S-curve of one project. One chart: % on the left; manpower (people per day) on its own hidden scale, read on hover. */
export function SCurveChart({ h, height = 182 }: { h: ProjectHealth; height?: number }) {
  const data = sCurve(h.project);
  const labels = data.map((d) => fmtMonth(d.month));
  const res = useMemo(() => new Map(progressCompare([h.project.code]).map((b) => [b.label, b])), [h.project.code]);
  const asOf = [...data].reverse().find((d) => d.actual !== null);
  const fmt = (v: number | null | undefined) => (v == null ? "—" : `${v.toFixed(0)}%`);
  const manpower = labels.map((l) => res.get(l)?.manpower ?? null);
  const lines = [
    { id: "plan", label: "S-curve · แผน", data: data.map((d) => d.plan), color: COMPARE_CHART.work, dashed: true, people: false, now: asOf?.plan ?? null },
    { id: "actual", label: "S-curve · จริง", data: data.map((d) => d.actual), color: COMPARE_CHART.work, dashed: false, people: false, now: asOf?.actual ?? null },
    { id: "spend", label: "Budget · ใช้ไปสะสม *", data: labels.map((l) => res.get(l)?.spend ?? null), color: COMPARE_CHART.spend, dashed: false, people: false, now: asOf ? res.get(fmtMonth(asOf.month))?.spend ?? null : null },
    { id: "manpower", label: "Manpower · คน/วัน *", data: manpower, color: COMPARE_CHART.manpower, dashed: false, people: true, now: asOf ? res.get(fmtMonth(asOf.month))?.manpower ?? null : null },
  ];
  const peopleMax = Math.ceil((Math.max(10, ...manpower.map((v) => v ?? 0)) * 1.15) / 10) * 10;
  return (
    <Box>
      <ChartContainer
        height={height}
        skipAnimation
        margin={{ left: 3, right: 3, top: 8, bottom: 3 }}
        xAxis={[{ id: "period", scaleType: "point", data: labels }]}
        yAxis={[
          { id: "pct", position: "left", width: 40, min: 0, max: 100, valueFormatter: (v: number) => `${v}%` },
          // Manpower: own scale, axis hidden (tick labels do not render); values on hover and in the legend below.
          { id: "people", position: "none", min: 0, max: peopleMax },
        ]}
        series={lines.map((l) => ({
          type: "line" as const, id: l.id, yAxisId: l.people ? "people" : "pct", label: l.label, color: l.color, data: l.data,
          showMark: false, curve: "monotoneX" as const, valueFormatter: l.people ? fmtPeople : fmt,
        }))}
        sx={{ "& .MuiLineElement-root": { strokeWidth: 2 }, '& .MuiLineElement-series-plan, & .MuiLineElement-root[data-series="plan"]': { strokeDasharray: "6 5" } }}
      >
        <ChartsGrid horizontal />
        <LinePlot />
        {asOf ? <ChartsReferenceLine x={fmtMonth(asOf.month)} lineStyle={{ strokeDasharray: "3 4" }} label="as of" labelStyle={{ fontSize: 7.5 }} labelAlign="start" /> : null}
        <ChartsXAxis axisId="period" />
        <ChartsYAxis axisId="pct" />
        <ChartsAxisHighlight x="line" />
        <ChartsTooltip trigger="axis" />
      </ChartContainer>
      <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: "wrap", mt: 0.5 }}>
        {lines.map((l) => (
          <Stack key={l.id} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 13, borderTop: 2, borderStyle: l.dashed ? "dashed" : "solid", borderColor: l.color }} />
            <Typography variant="caption" color="text.secondary">{l.label}</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>{l.people ? fmtPeople(l.now) : fmt(l.now)}</Typography>
          </Stack>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
        Planned handover {fmtDate(h.project.finish)} · {h.behindDays ? `${h.behindDays} days late` : "On plan"} · * {PLAN_NOTE} · {MOCK_NOTE}
      </Typography>
    </Box>
  );
}
