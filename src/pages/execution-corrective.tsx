// Execution · Corrective: which projects have NCR / CAR open or overdue, and what do they cost in money and days?
// After the owner's "Execution Phase" draft (CORRECTIVE tab), without its KPI cards. Counts come from the ConZol register;
// Impact (MB, days) comes from the PDFs by OCR and is SAMPLE data until OCR exists (labelled on screen).
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Fragment, useMemo, useState } from "react";
import { useScope } from "@/app/scope";
import { IssueListDialog } from "@/components/issue-grid";
import { CountButton } from "@/components/matrix";
import { TYPE_COLOR } from "@/components/ui";
import { PillTabs, VCard } from "@/components/vp-ui";
import {
  correctiveOverdue, correctiveRows, fmtMB, issuesWhere,
  type CorrectiveLine, type InspectionDisc, type IssueState,
} from "@/data/metrics";
import { AS_OF } from "@/data/seed";
import { DISCIPLINE_NAME, type Issue, type IssueType } from "@/data/types";

const H1 = 30; // height of the first header row, so the second one can stick right under it
const headSx = { fontSize: 11, fontWeight: 600, color: "#fff", bgcolor: "navy.main", whiteSpace: "nowrap", py: 1, borderColor: "rgba(255,255,255,0.18)" } as const;
const bodySx = { fontSize: 13 } as const;

type Drill = { title: string; rows: Issue[] };
type Show = "total" | "open" | "overdue";
const SHOW_LABEL: Record<Show, string> = { total: "Total", open: "On process", overdue: "Overdue" };
type Sort = "overdue" | "cost" | "code";
const SORTS: [Sort, string][] = [["overdue", "Most overdue"], ["cost", "Highest cost impact"], ["code", "Project (A–Z)"]];

/** A segment of a project bar. Width = number of documents. */
function Seg({ type, n, share, onClick, label }: { type: IssueType; n: number; share: number; onClick: () => void; label: string }) {
  return (
    <Tooltip title={label}>
      <ButtonBase onClick={onClick} aria-label={label} sx={{ flexGrow: n, flexBasis: 0, minWidth: 2, bgcolor: TYPE_COLOR[type], color: "#fff", fontSize: 11, fontWeight: 700, "&:hover": { filter: "brightness(0.9)" } }}>
        {share >= 0.06 ? n : ""}
      </ButtonBase>
    </Tooltip>
  );
}

export function CorrectiveSection() {
  const { codes } = useScope();
  const [show, setShow] = useState<Show>("total");
  const [impact, setImpact] = useState<"cost" | "days">("cost");
  const [sort, setSort] = useState<Sort>("overdue");
  const [drill, setDrill] = useState<Drill | null>(null);

  const { rows, hidden } = useMemo(() => {
    const all = correctiveRows(codes);
    // Projects with no NCR / CAR in this filter are hidden (a wall of zeros says nothing); the count stays visible.
    const r = all.filter((x) => x.total.ncr.total + x.total.car.total > 0);
    const by: Record<Sort, (a: (typeof r)[number], b: (typeof r)[number]) => number> = {
      overdue: (a, b) => correctiveOverdue(b.total) - correctiveOverdue(a.total),
      cost: (a, b) => b.total.costMB - a.total.costMB,
      code: () => 0,
    };
    return { rows: [...r].sort((a, b) => by[sort](a, b) || a.project.code.localeCompare(b.project.code)), hidden: all.length - r.length };
  }, [codes, sort]);

  const open = (title: string, code: string | undefined, types: IssueType[], discipline: InspectionDisc | undefined, state: IssueState) =>
    setDrill({ title, rows: issuesWhere({ codes: code ? [code] : codes, types, discipline, state }).filter((i) => i.discipline === "CE" || i.discipline === "ME" || i.discipline === "EE") });
  const stateOf = (s: Show): IssueState => (s === "total" ? "all" : s);
  const countOf = (l: CorrectiveLine, t: "ncr" | "car", s: Show) => (s === "total" ? l[t].total : s === "open" ? l[t].open : l[t].overdue);

  // Left charts: one bar per project, longest first (what is asked: where is the most?)
  const bars = rows.filter((r) => countOf(r.total, "ncr", show) + countOf(r.total, "car", show) > 0).sort((a, b) => countOf(b.total, "ncr", show) + countOf(b.total, "car", show) - countOf(a.total, "ncr", show) - countOf(a.total, "car", show));
  const barMax = Math.max(1, ...bars.map((r) => countOf(r.total, "ncr", show) + countOf(r.total, "car", show)));
  const impactBars = rows.filter((r) => (impact === "cost" ? r.total.costMB : r.total.delayDays) > 0).sort((a, b) => (impact === "cost" ? b.total.costMB - a.total.costMB : b.total.delayDays - a.total.delayDays));
  const impactVal = (l: CorrectiveLine) => (impact === "cost" ? l.costMB : l.delayDays);
  const impactMax = Math.max(0.0001, ...impactBars.map((r) => impactVal(r.total)));
  const impactText = (v: number) => (impact === "cost" ? `${fmtMB(v)} MB` : `${v} d`);

  const lineCells = (l: CorrectiveLine, code: string, disc2: InspectionDisc | undefined, label: string) => {
    const cell = (t: "NCR" | "CAR", key: "total" | "open" | "closed" | "overdue", first?: boolean) => {
      const v = l[t === "NCR" ? "ncr" : "car"][key];
      return (
        <TableCell align="center" sx={{ ...bodySx, ...(first ? { borderLeft: 1, borderColor: "divider" } : {}) }}>
          <CountButton v={v} tone={key === "overdue" ? "error" : undefined} onClick={() => open(`${label} · ${t} ${key === "open" ? "on process" : key}`, code, [t], disc2, key === "total" ? "all" : key)} />
        </TableCell>
      );
    };
    return (
      <>
        {(["NCR", "CAR"] as const).map((t) => (
          <Fragment key={t}>{cell(t, "total", true)}{cell(t, "open")}{cell(t, "closed")}{cell(t, "overdue")}</Fragment>
        ))}
        <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
          <CountButton v={l.ncr.total + l.car.total} text={`${fmtMB(l.costMB)} MB`} onClick={() => open(`${label} · NCR + CAR impact`, code, ["NCR", "CAR"], disc2, "all")} />
        </TableCell>
        <TableCell align="center" sx={bodySx}>
          <CountButton v={l.delayDays} text={`${l.delayDays} d`} onClick={() => open(`${label} · NCR + CAR impact`, code, ["NCR", "CAR"], disc2, "all")} />
        </TableCell>
      </>
    );
  };

  return (
    <>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mb: 1.5 }}>
        <Box>
          <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700 }}>NCR / CAR · อยู่ที่โครงการไหน ค้างเท่าไร เสียหายแค่ไหน</Typography>
          <Typography variant="body2" color="text.secondary">
            {hidden ? `ซ่อน ${hidden} โครงการที่ไม่มี NCR / CAR ในตัวกรองนี้ · ` : ""}ตัวเลขทุกช่องคลิกดูรายการเอกสารได้ · Closed = ปิดแล้วหรือถูกยกเลิก · Overdue = ค้างและเลยกำหนดตอบ (เป็นส่วนหนึ่งของ On process) · แสดงเฉพาะ CE / ME / EE
          </Typography>
        </Box>
        <Chip size="small" variant="outlined" label={`ข้อมูลตัวอย่าง (mock) · ณ ${AS_OF} · Impact ต้องอ่านจาก PDF ด้วย OCR ยังไม่มีข้อมูลจริง`} sx={{ color: "text.secondary", height: "auto", "& .MuiChip-label": { whiteSpace: "normal", py: 0.4 } }} />
      </Stack>

      <Stack direction="row" spacing={1.5} alignItems="center" useFlexGap sx={{ flexWrap: "wrap", mb: 2 }}>
        <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} sx={{ minWidth: 190, "& .MuiInputBase-input, & .MuiInputLabel-root": { fontSize: 12 } }}>
          {SORTS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
        </TextField>
      </Stack>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, xl: 3.5 }} sx={{ minWidth: 0 }}>
          <Stack spacing={2}>
            <VCard
              title="NCR + CAR ต่อโครงการ" count={bars.length}
              hint="โครงการไหนมีเอกสารไม่สอดคล้องมากที่สุด · ความยาวแท่ง = จำนวนเอกสาร · คลิกแท่งเพื่อดูรายการ"
              action={<PillTabs label="Count" value={show} onChange={setShow} items={(Object.keys(SHOW_LABEL) as Show[]).map((k) => ({ value: k, label: SHOW_LABEL[k] }))} />}
            >
              <Stack spacing={1}>
                {bars.map(({ project: p, total }) => {
                  const n = countOf(total, "ncr", show), c = countOf(total, "car", show);
                  return (
                    <Box key={p.code} sx={{ display: "grid", gridTemplateColumns: "76px minmax(0,1fr) 28px", gap: 1, alignItems: "center" }}>
                      <Tooltip title={p.name}><Typography sx={{ fontSize: 12.5, fontWeight: 700 }} noWrap>{p.code}</Typography></Tooltip>
                      <Box sx={{ display: "flex", height: 20, borderRadius: 1, overflow: "hidden", width: `${((n + c) / barMax) * 100}%`, minWidth: n + c ? 6 : 0 }}>
                        {n ? <Seg type="NCR" n={n} share={n / barMax} label={`${p.code} · NCR ${SHOW_LABEL[show]} ${n}`} onClick={() => open(`${p.code} · NCR ${SHOW_LABEL[show]}`, p.code, ["NCR"], undefined, stateOf(show))} /> : null}
                        {c ? <Seg type="CAR" n={c} share={c / barMax} label={`${p.code} · CAR ${SHOW_LABEL[show]} ${c}`} onClick={() => open(`${p.code} · CAR ${SHOW_LABEL[show]}`, p.code, ["CAR"], undefined, stateOf(show))} /> : null}
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{n + c || ""}</Typography>
                    </Box>
                  );
                })}
                <Stack direction="row" spacing={2} sx={{ pt: 0.5 }}>
                  {(["NCR", "CAR"] as const).map((t) => (
                    <Stack key={t} direction="row" spacing={0.75} alignItems="center">
                      <Box sx={{ width: 9, height: 9, borderRadius: "2px", bgcolor: TYPE_COLOR[t] }} />
                      <Typography variant="caption" color="text.secondary">{t}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Stack>
            </VCard>

            <VCard
              title="Impact ของ NCR + CAR" count={impactBars.length}
              hint="เสียเงินหรือเสียเวลามากที่สุดที่โครงการไหน · * ข้อมูลตัวอย่าง รอ OCR อ่านจาก PDF · คนละหน่วย จึงแยกเป็นสองมุมมอง ไม่รวมกัน"
              action={<PillTabs label="Impact" value={impact} onChange={setImpact} items={[{ value: "cost", label: "Cost (MB)" }, { value: "days", label: "Time (days)" }]} />}
            >
              <Stack spacing={1}>
                {impactBars.map(({ project: p, total }) => (
                  <Box key={p.code} sx={{ display: "grid", gridTemplateColumns: "76px minmax(0,1fr) 64px", gap: 1, alignItems: "center" }}>
                    <Tooltip title={p.name}><Typography sx={{ fontSize: 12.5, fontWeight: 700 }} noWrap>{p.code}</Typography></Tooltip>
                    <Tooltip title={`${p.code} · ${impactText(impactVal(total))}`}>
                      <ButtonBase onClick={() => open(`${p.code} · NCR + CAR impact`, p.code, ["NCR", "CAR"], undefined, "all")} aria-label={`${p.code} impact ${impactText(impactVal(total))}`} sx={{ display: "block", height: 18, textAlign: "left", borderRadius: 1, bgcolor: "grey.100", overflow: "hidden" }}>
                        <Box sx={{ height: "100%", width: `${(impactVal(total) / impactMax) * 100}%`, bgcolor: "navy.main" }} />
                      </ButtonBase>
                    </Tooltip>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>{impactText(impactVal(total))}</Typography>
                  </Box>
                ))}
              </Stack>
            </VCard>

          </Stack>
        </Grid>

        <Grid size={{ xs: 12, xl: 8.5 }} sx={{ minWidth: 0 }}>
          <VCard title="Project × discipline · NCR และ CAR" count={rows.length} hint="On process = ยังไม่ปิด · Overdue เป็นส่วนหนึ่งของ On process · Impact = ค่าใช้จ่าย (MB) และวันที่เสีย รวม NCR + CAR (ข้อมูลตัวอย่าง)">
            <Box sx={{ overflow: "auto", maxHeight: "calc(100vh - 240px)" }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell rowSpan={2} sx={{ ...headSx, height: H1 }}>Project / Discipline</TableCell>
                    <TableCell colSpan={4} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>NCR</TableCell>
                    <TableCell colSpan={4} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>CAR</TableCell>
                    <TableCell colSpan={2} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>Impact (NCR + CAR)*</TableCell>
                  </TableRow>
                  <TableRow>
                    {["Total", "On process", "Closed", "Overdue", "Total", "On process", "Closed", "Overdue"].map((h, i) => (
                      <TableCell key={i} align="center" sx={{ ...headSx, top: H1, ...(i % 4 === 0 ? { borderLeft: 1 } : {}) }}>{h}</TableCell>
                    ))}
                    <TableCell align="center" sx={{ ...headSx, top: H1, borderLeft: 1 }}>Budget</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Time</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map(({ project: p, total, byDisc }) => (
                    <Fragment key={p.code}>
                      <TableRow sx={{ bgcolor: "primary.light" }}>
                        <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{p.code} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{p.name}</Box></TableCell>
                        {lineCells(total, p.code, undefined, p.code)}
                      </TableRow>
                      {byDisc.filter((x) => x.ncr.total + x.car.total > 0).map((x) => (
                        <TableRow key={x.discipline} hover>
                          <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                          {lineCells(x, p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                        </TableRow>
                      ))}
                    </Fragment>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </VCard>
        </Grid>
      </Grid>
      <IssueListDialog open={!!drill} onClose={() => setDrill(null)} title={drill?.title ?? ""} rows={drill?.rows ?? []} />
    </>
  );
}
