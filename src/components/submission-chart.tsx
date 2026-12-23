// Document submission chart + table (Document Status page), after the owner's ConZol chart:
// bars = documents per week/month (right axis), lines = cumulative (left axis). Numbers come from metrics.ts.
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import InputAdornment from "@mui/material/InputAdornment";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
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
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { SUBMIT_CHART } from "@/app/theme/theme";
import { DocListDialog } from "@/components/detail";
import { ProjectFilter } from "@/components/project-filter";
import { CompareButton, ProgressCompare } from "@/components/progress-compare";
import { PillTabs, VCard } from "@/components/vp-ui";
import {
  FLOW_DATE, FLOW_HELP, FLOW_KEYS, PLAN_SCOPE_LABEL, TREND_RANGES, flowAxis, inPlanScope, planScopeCounts, submissionFlow, submissionHeadline,
  type DocBucket, type FlowKey, type PlanScope, type TrendRange,
} from "@/data/metrics";
import type { ConzolDoc, Project } from "@/data/types";

const NAME: Record<FlowKey, string> = { plan: "Submit (plan)", submitted: "Submit (actual)", approved: "Approved" };
const fmt = (v: number | null) => (v == null ? "—" : v.toLocaleString());
/** Row name with its Thai definition on hover (dotted underline = hover for help). */
const Help = ({ title, children }: { title: string; children: string }) => (
  <Tooltip title={title} placement="right">
    <Box component="span" sx={{ cursor: "help", textDecoration: "underline dotted", textUnderlineOffset: 3 }}>{children}</Box>
  </Tooltip>
);

export function SubmissionChart({ codes, planScope, label, picked, projects, onPick }: {
  codes: string[]; planScope: PlanScope;
  /** Set when the chart is narrowed: a project code, or "n โครงการ". */
  label?: string;
  /** Projects chosen for this chart (empty = all), and those offered to choose from. */
  picked: string[]; projects: Project[]; onPick: (codes: string[]) => void;
}) {
  const [range, setRange] = useState<TrendRange>("3m");
  const [dialog, setDialog] = useState<{ bucket?: DocBucket; filter?: (d: ConzolDoc) => boolean; title: string } | null>(null);
  const [withWork, setWithWork] = useState(false);
  const [allChosen, setAllChosen] = useState(false);
  const [asking, setAsking] = useState(false);
  // Ask which project before comparing, unless projects are already chosen or "all" was chosen on purpose.
  const narrowed = picked.length > 0 || codes.length === 1;
  // Documents without a plan date cannot be compared with a plan.
  const compare = withWork && planScope !== "unplanned" && (narrowed || allChosen);
  const stopCompare = () => { setWithWork(false); setAllChosen(false); };
  const toggleCompare = () => {
    if (compare) stopCompare();
    else if (narrowed) setWithWork(true);
    else setAsking(true);
  };
  const choose = (code?: string) => {
    setAsking(false);
    setWithWork(true);
    setAllChosen(!code);
    if (code) onPick([code]);
  };
  // From the filter: an open comparison stays open on the new choice.
  const applyFilter = (next: string[]) => {
    if (!compare) stopCompare();
    else setAllChosen(!next.length);
    onPick(next);
  };
  const key = codes.join() + planScope;
  const data = useMemo(() => submissionFlow(codes, range, planScope), [key, range]); // eslint-disable-line react-hooks/exhaustive-deps
  const head = useMemo(() => submissionHeadline(codes, planScope), [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const unit = "Weekly";
  // Axis limits come from the full history, so a range button never rescales the bars.
  const axis = useMemo(() => flowAxis(submissionFlow(codes, "all", planScope)), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  // Long ranges: label about 17 weeks, and open the table at the latest weeks.
  const labelEvery = Math.max(1, Math.ceil(data.length / 17));
  const tableBox = useRef<HTMLDivElement>(null);
  useEffect(() => { if (tableBox.current) tableBox.current.scrollLeft = tableBox.current.scrollWidth; }, [data]);
  // Documents without a plan date have no plan series to draw.
  const keys = planScope === "unplanned" ? FLOW_KEYS.filter((k) => k !== "plan") : FLOW_KEYS;
  const current = data.find((b) => b.current)?.label;
  const keep = (d: ConzolDoc) => codes.includes(d.projectCode) && inPlanScope(planScope)(d);
  const suffix = planScope === "all" ? "" : ` · ${PLAN_SCOPE_LABEL[planScope]}`;
  const openPeriod = (k: FlowKey, after: string, to: string, period: string) =>
    setDialog({ title: `${NAME[k]} · ${period}${suffix}`, filter: (d) => { const x = FLOW_DATE[k](d); return keep(d) && !!x && x > after && x <= to; } });
  const openBucket = (bucket: DocBucket, title: string) => setDialog({ bucket, filter: keep, title: `${title}${suffix}` });

  const cellSx = { px: 0.75, py: 0.5, fontSize: 9, fontVariantNumeric: "tabular-nums", borderRight: 1, borderRightColor: "divider", minWidth: 39 } as const;
  const stickySx = { ...cellSx, position: "sticky", zIndex: 1, bgcolor: "background.paper", whiteSpace: "nowrap" } as const;
  const headSx = { ...cellSx, bgcolor: "navy.main", color: "#fff", fontWeight: 700, fontSize: 8, borderRightColor: "rgba(255,255,255,0.18)" } as const;

  return (
    <VCard
      title={label ? `Document Submission Plan & Progress · ${label}` : "Document Submission Plan & Progress"}
      hint={compare
        ? <>กราฟสะสมเป็น % · <b>น้ำเงิน = RFI</b> · <b>ส้ม = S-curve (ความคืบหน้างาน)</b> · <b>เขียวอมฟ้า = Budget ที่ใช้ไป</b> · เส้นประ = แผน · เส้นทึบ = จริง · ม่วง = Manpower (ดูค่าที่ชี้หรือในตาราง) · แท่ง = RFI รายเดือน (แกนขวา)<br />เทียบกับ RFI เพราะสะท้อนเงินและความคืบหน้างานได้ตรงที่สุด · RFI นับเฉพาะที่มีแผน · S-curve ถ่วงน้ำหนักตามงบโครงการ · แผนงานเป็นข้อมูลตัวอย่างจนกว่าจะมีโมดูล Planning</>
        : planScope === "unplanned"
        ? <>เอกสารที่ <b>ไม่มี plan date</b> ใน ConZol · แท่ง = จำนวนในช่วงนั้น · เส้น = สะสม · คลิกตัวเลขในตารางเพื่อดูรายการ</>
        : <>ส่งแล้ว <b>{(head.pct * 100).toFixed(0)}%</b> ของเอกสารที่ถึงกำหนดส่งแล้ว ({head.submitted.toLocaleString()}/{head.due.toLocaleString()}) · แท่ง = จำนวนในช่วงนั้น · เส้น = สะสม · คลิกตัวเลขในตารางเพื่อดูรายการ{planScope === "all" ? <><br />Submit (actual) แบบ All รวมเอกสาร No plan date ด้วย · เทียบกับแผนตรง ๆ ให้เลือก With plan</> : null}</>}
      action={
        <Stack direction="row" spacing={1} alignItems="center" useFlexGap sx={{ flexWrap: "wrap" }}>
          {label ? <Button size="small" onClick={() => { stopCompare(); onPick([]); }} startIcon={<CloseRoundedIcon />}>ดูทุกโครงการ</Button> : null}
          <ProjectFilter projects={projects} value={picked} count={(code) => planScopeCounts([code])[planScope]} onApply={applyFilter} />
          <CompareButton on={compare} disabled={planScope === "unplanned"} onClick={toggleCompare} />
          {compare ? null : <PillTabs label="Time range" value={range} onChange={setRange} items={TREND_RANGES.map(([v, l]) => ({ value: v, label: l }))} />}
        </Stack>
      }
    >
      {compare ? <ProgressCompare codes={codes} /> : (<>
      {/* Narrow screens scroll the plot instead of squeezing the period labels into each other. */}
      <Box sx={{ overflowX: "auto" }}><Box sx={{ minWidth: 490 }}>
      <ChartContainer
        key={range}
        height={266}
        skipAnimation
        margin={{ left: 3, right: 3, top: 11, bottom: 3 }}
        xAxis={[{ id: "period", scaleType: "band", data: data.map((b) => b.label), categoryGapRatio: 0.35, barGapRatio: 0.08, tickLabelInterval: (_: unknown, i: number) => i % labelEvery === 0 }]}
        yAxis={[
          { id: "cum", position: "left", width: 53, min: 0, max: axis.cum.max, tickInterval: axis.cum.ticks, label: "Cumulative (docs)" },
          { id: "per", position: "right", width: 43, min: 0, max: axis.per.max, tickInterval: axis.per.ticks, label: `${unit} (docs)` },
        ]}
        series={[
          ...keys.map((k) => ({ type: "bar" as const, id: `per-${k}`, yAxisId: "per", label: `${NAME[k]} ${unit}`, color: SUBMIT_CHART.bar[k], data: data.map((b) => b.per[k]), valueFormatter: fmt })),
          ...keys.map((k) => ({ type: "line" as const, id: `cum-${k}`, yAxisId: "cum", label: `${NAME[k]} Cumulative`, color: SUBMIT_CHART.line[k], data: data.map((b) => b.cum[k]), curve: "monotoneX" as const, valueFormatter: fmt })),
        ]}
        sx={{
          "& .MuiLineElement-root": { strokeWidth: 2.5 },
          '& .MuiLineElement-series-cum-plan, & .MuiLineElement-root[data-series="cum-plan"]': { strokeDasharray: "4 4" },
        }}
      >
        <ChartsGrid horizontal />
        <BarPlot />
        <LinePlot />
        {current ? <ChartsReferenceLine x={current} lineStyle={{ strokeDasharray: "3 4" }} label="This week" labelStyle={{ fontSize: 7.5 }} labelAlign="start" /> : null}
        <ChartsAxisHighlight x="band" />
        <ChartsXAxis axisId="period" />
        <ChartsYAxis axisId="cum" />
        <ChartsYAxis axisId="per" />
        <ChartsTooltip trigger="axis" />
      </ChartContainer>
      </Box></Box>

      <Stack direction={{ xs: "column", md: "row" }} spacing={1} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mt: 1, mb: 1.5 }}>
        <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          {(["bar", "line"] as const).flatMap((kind) => keys.map((k) => (
            <Stack key={kind + k} direction="row" spacing={0.75} alignItems="center">
              <Box sx={kind === "bar" ? { width: 7, height: 7, borderRadius: "2px", bgcolor: SUBMIT_CHART.bar[k] } : { width: 11, height: 2, borderRadius: 1, bgcolor: SUBMIT_CHART.line[k] }} />
              <Typography variant="caption" color="text.secondary">{NAME[k]} {kind === "bar" ? unit : "Cumulative"}</Typography>
            </Stack>
          )))}
        </Stack>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, "& .MuiButton-root": { whiteSpace: "nowrap" } }}>
          <Button size="small" color="error" variant="outlined" disabled={!head.overdue} onClick={() => openBucket("overdue", "Overdue")}>Overdue {head.overdue}</Button>
          <Button size="small" variant="outlined" disabled={!head.remaining} onClick={() => openBucket("remaining", "Not yet submitted (plan passed)")}>Not submitted {head.remaining}</Button>
        </Stack>
      </Stack>

      <Box ref={tableBox} sx={{ overflowX: "auto", border: 1, borderColor: "divider" }}>
        <Table size="small" aria-label={`Documents per period and cumulative (${unit})`}>
          <TableHead>
            <TableRow>
              <TableCell colSpan={2} sx={{ ...headSx, position: "sticky", left: 0, zIndex: 2 }} />
              {data.map((b) => <TableCell key={b.label} align="center" sx={{ ...headSx, bgcolor: b.current ? "primary.main" : "navy.main", whiteSpace: "nowrap" }}>{b.label}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {keys.map((k) => (
              <Fragment key={k}>
                <TableRow>
                  <TableCell rowSpan={2} sx={{ ...stickySx, left: 0, fontWeight: 700, width: 78, minWidth: 78 }}><Help title={FLOW_HELP[k]}>{NAME[k]}</Help></TableCell>
                  <TableCell sx={{ ...stickySx, left: 78, color: "text.secondary" }}><Help title={FLOW_HELP.weekly}>{unit}</Help></TableCell>
                  {data.map((b) => (
                    <TableCell key={b.label} align="right" sx={cellSx}>
                      {b.per[k] ? (
                        <ButtonBase onClick={() => openPeriod(k, b.after, b.to, b.label)} sx={{ fontSize: 9, fontWeight: 700, color: "primary.main", textDecoration: "underline", textUnderlineOffset: 3, borderRadius: 1, px: 0.25 }}>
                          {fmt(b.per[k])}
                        </ButtonBase>
                      ) : <Box component="span" sx={{ color: "text.disabled" }}>{fmt(b.per[k])}</Box>}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow sx={{ "& td": { bgcolor: "grey.50" } }}>
                  <TableCell sx={{ ...stickySx, left: 78, color: "text.secondary", bgcolor: "grey.50" }}><Help title={FLOW_HELP.cumulative}>Cumulative</Help></TableCell>
                  {data.map((b) => <TableCell key={b.label} align="right" sx={cellSx}>{fmt(b.cum[k])}</TableCell>)}
                </TableRow>
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </Box>
      </>)}
      {asking ? <ProjectPickDialog projects={projects} onPick={choose} onClose={() => setAsking(false)} /> : null}
      <DocListDialog
        open={!!dialog} onClose={() => setDialog(null)} bucket={dialog?.bucket} filter={dialog?.filter} label={dialog?.title}
        projectCode={codes.length === 1 ? codes[0] : undefined}
      />
    </VCard>
  );
}

/** "Which project?" with a search box. Mounted only while asking, so the search starts empty every time. */
function ProjectPickDialog({ projects, onPick, onClose }: { projects: Project[]; onPick: (code?: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();
  const found = projects.filter((p) => [p.code, p.name, p.plant, p.category, p.pm].some((v) => v.toLowerCase().includes(q)));
  return (
    // Fixed height, so the dialog does not jump while the list is filtered.
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="compare-pick" slotProps={{ paper: { sx: { height: "min(532px, calc(100% - 45px))" } }, transition: { onEntered: () => input.current?.focus() } }}>
      <DialogTitle id="compare-pick">ต้องการเทียบโครงการไหน?</DialogTitle>
      <Box sx={{ px: 3, pb: 1.5 }}>
        <TextField
          inputRef={input} fullWidth size="small" value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && q && found[0]) onPick(found[0].code); }}
          placeholder="ค้นหารหัส ชื่อโครงการ โรงงาน หรือ PM"
          inputProps={{ "aria-label": "Search projects" }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> }}
        />
      </Box>
      <DialogContent dividers sx={{ p: 0 }}>
        <List dense disablePadding>
          {found.map((p) => (
            <ListItemButton key={p.code} onClick={() => onPick(p.code)} sx={{ py: 1, px: 3, gap: 1.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 59 }}>{p.code}</Typography>
              <Typography variant="body2" color="text.secondary">{p.name}</Typography>
            </ListItemButton>
          ))}
        </List>
        {found.length ? null : <Typography variant="body2" color="text.secondary" sx={{ px: 3, py: 3 }}>ไม่พบโครงการที่ตรงกับ “{query}”</Typography>}
      </DialogContent>
      <ListItemButton onClick={() => onPick()} sx={{ py: 1.25, px: 3, flexGrow: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, color: "primary.main" }}>ดูรวมทุกโครงการ</Typography>
      </ListItemButton>
    </Dialog>
  );
}
