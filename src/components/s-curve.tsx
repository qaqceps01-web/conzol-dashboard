import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { LineChart } from "@mui/x-charts/LineChart";
import { CHART_PLAN, CHART_SERIES } from "@/app/theme/theme";
import { fmtDate, fmtMonth, sCurve, type ProjectHealth } from "@/data/metrics";

/** S-curve of one project: plan and actual. */
export function SCurveChart({ h, height = 182 }: { h: ProjectHealth; height?: number }) {
  const data = sCurve(h.project);
  const labels = data.map((d) => fmtMonth(d.month));
  const asOf = [...data].reverse().find((d) => d.actual !== null);
  const fmt = (v: number | null | undefined) => (v == null ? "—" : `${v.toFixed(0)}%`);
  const lines = [
    { id: "plan", label: "แผน", data: data.map((d) => d.plan), color: CHART_PLAN, now: asOf?.plan },
    { id: "actual", label: "งานจริง", data: data.map((d) => d.actual), color: CHART_SERIES[0], now: asOf?.actual },
  ];
  return (
    <Box>
      <LineChart
        height={height}
        skipAnimation
        hideLegend
        margin={{ left: 3, right: 17, top: 8, bottom: 3 }}
        xAxis={[{ scaleType: "point", data: labels }]}
        yAxis={[{ width: 31, min: 0, max: 100, valueFormatter: (v: number) => `${v}%` }]}
        series={lines.map((l) => ({ id: l.id, label: l.label, data: l.data, color: l.color, showMark: false, valueFormatter: (v: number | null) => fmt(v) }))}
        grid={{ horizontal: true }}
        sx={{ "& .MuiLineElement-root": { strokeWidth: 2 } }}
      >
        {asOf ? <ChartsReferenceLine x={fmtMonth(asOf.month)} lineStyle={{ strokeDasharray: "3 4" }} label="as of" labelStyle={{ fontSize: 7.5 }} labelAlign="start" /> : null}
      </LineChart>
      <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: "wrap", mt: 0.5 }}>
        {lines.map((l) => (
          <Stack key={l.id} direction="row" spacing={0.75} alignItems="center">
            <Box sx={{ width: 13, borderTop: 2, borderColor: l.color }} />
            <Typography variant="caption" color="text.secondary">{l.label}</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>{fmt(l.now)}</Typography>
          </Stack>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
        วันส่งมอบตามแผน {fmtDate(h.project.finish)} · {h.behindDays ? `ช้ากว่าแผน ${h.behindDays} วัน` : "ตามแผน"} · * แผนเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning
      </Typography>
    </Box>
  );
}
