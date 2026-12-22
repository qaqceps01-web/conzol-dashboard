// Execution · Change: FCR / DCR / ECN / VO by project and discipline — how many, what is open/overdue,
// and what do they cost in money (MB) and delay (days)? Numbers come from metrics.ts (changeRows).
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
  changeRows, fmtMB, issuesWhere,
  type ChangeLine, type InspectionDisc, type IssueState,
} from "@/data/metrics";
import { AS_OF } from "@/data/seed";
import { CHANGE_TYPES, DISCIPLINE_NAME, type Issue, type IssueType } from "@/data/types";

const H1 = 30;
const headSx = { fontSize: 11, fontWeight: 600, color: "#fff", bgcolor: "navy.main", whiteSpace: "nowrap", py: 1, borderColor: "rgba(255,255,255,0.18)" } as const;
const bodySx = { fontSize: 13 } as const;

type Drill = { title: string; rows: Issue[] };
type Show = "total" | "open" | "overdue";
const SHOW_LABEL: Record<Show, string> = { total: "Total", open: "On process", overdue: "Overdue" };
type Sort = "overdue" | "cost" | "days" | "code";
const SORTS: [Sort, string][] = [
  ["overdue", "Most overdue"], ["cost", "Highest cost impact"], ["days", "Most delay days"], ["code", "Project (A–Z)"],
];
type ChangeKey = "fcr" | "dcr" | "ecn" | "vo";
const CHANGE_COLS: { key: ChangeKey; type: IssueType }[] = [
  { key: "fcr", type: "FCR" }, { key: "dcr", type: "DCR" }, { key: "ecn", type: "ECN" }, { key: "vo", type: "VO" },
];

function Seg({ type, n, share, onClick, label }: { type: IssueType; n: number; share: number; onClick: () => void; label: string }) {
  return (
    <Tooltip title={label}>
      <ButtonBase onClick={onClick} aria-label={label} sx={{ flexGrow: n, flexBasis: 0, minWidth: 2, bgcolor: TYPE_COLOR[type], color: "#fff", fontSize: 11, fontWeight: 700, "&:hover": { filter: "brightness(0.9)" } }}>
        {share >= 0.06 ? n : ""}
      </ButtonBase>
    </Tooltip>
  );
}

export function ChangeSection() {
  const { codes } = useScope();
  const [show, setShow] = useState<Show>("total");
  const [impact, setImpact] = useState<"cost" | "days">("cost");
  const [sort, setSort] = useState<Sort>("overdue");
  const [drill, setDrill] = useState<Drill | null>(null);

  const { rows, hidden } = useMemo(() => {
    const all = changeRows(codes);
    const r = all.filter((x) => x.total.total > 0);
    const by: Record<Sort, (a: (typeof r)[number], b: (typeof r)[number]) => number> = {
      overdue: (a, b) => b.total.overdue - a.total.overdue || b.total.open - a.total.open,
      cost: (a, b) => b.total.costMB - a.total.costMB,
      days: (a, b) => b.total.delayDays - a.total.delayDays,
      code: () => 0,
    };
    return { rows: [...r].sort((a, b) => by[sort](a, b) || a.project.code.localeCompare(b.project.code)), hidden: all.length - r.length };
  }, [codes, sort]);

  const open = (title: string, code: string | undefined, types: IssueType[], discipline: InspectionDisc | undefined, state: IssueState) =>
    setDrill({ title, rows: issuesWhere({ codes: code ? [code] : codes, types, discipline, state }).filter((i) => i.discipline === "CE" || i.discipline === "ME" || i.discipline === "EE") });
  const stateOf = (s: Show): IssueState => (s === "total" ? "all" : s);
  const countOf = (l: ChangeLine, k: ChangeKey, s: Show) => (s === "total" ? l[k].total : s === "open" ? l[k].open : l[k].overdue);
  const sumOf = (l: ChangeLine, s: Show) => CHANGE_COLS.reduce((acc, c) => acc + countOf(l, c.key, s), 0);

  const bars = rows.filter((r) => sumOf(r.total, show) > 0).sort((a, b) => sumOf(b.total, show) - sumOf(a.total, show));
  const barMax = Math.max(1, ...bars.map((r) => sumOf(r.total, show)));
  const impactBars = rows
    .filter((r) => (impact === "cost" ? r.total.costMB : r.total.delayDays) > 0)
    .sort((a, b) => (impact === "cost" ? b.total.costMB - a.total.costMB : b.total.delayDays - a.total.delayDays));
  const impactVal = (l: ChangeLine) => (impact === "cost" ? l.costMB : l.delayDays);
  const impactMax = Math.max(0.0001, ...impactBars.map((r) => impactVal(r.total)));
  const impactText = (v: number) => (impact === "cost" ? `${fmtMB(v)} MB` : `${v} d`);

  const lineCells = (l: ChangeLine, code: string, disc2: InspectionDisc | undefined, label: string) => (
    <>
      {CHANGE_COLS.map(({ key, type }) => (
        <Fragment key={type}>
          <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
            <CountButton v={l[key].total} onClick={() => open(`${label} · ${type} total`, code, [type], disc2, "all")} />
          </TableCell>
          <TableCell align="center" sx={bodySx}>
            <CountButton v={l[key].open} onClick={() => open(`${label} · ${type} on process`, code, [type], disc2, "open")} />
          </TableCell>
          <TableCell align="center" sx={bodySx}>
            <CountButton v={l[key].overdue} tone="error" onClick={() => open(`${label} · ${type} overdue`, code, [type], disc2, "overdue")} />
          </TableCell>
        </Fragment>
      ))}
      <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
        <CountButton v={l.total} text={`${fmtMB(l.costMB)} MB`} onClick={() => open(`${label} · Change impact`, code, [...CHANGE_TYPES], disc2, "all")} />
      </TableCell>
      <TableCell align="center" sx={bodySx}>
        <CountButton v={l.delayDays} text={`${l.delayDays} d`} onClick={() => open(`${label} · Change impact`, code, [...CHANGE_TYPES], disc2, "all")} />
      </TableCell>
    </>
  );

  return (
    <>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mb: 1.5 }}>
        <Box>
          <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700 }}>Change · FCR / DCR / ECN / VO มีเท่าไร และกระทบเงิน–เวลาแค่ไหน</Typography>
          <Typography variant="body2" color="text.secondary">
            {hidden ? `ซ่อน ${hidden} โครงการที่ไม่มีเอกสาร Change ในตัวกรองนี้ · ` : ""}FCR = เปลี่ยนจากหน้างาน · DCR = ก่อสร้างขอเปลี่ยนแบบ · ECN = วิศวกรรมออก Rev ใหม่ · VO = Owner เปลี่ยนขอบเขต · คลิกตัวเลขเพื่อดูรายการ
          </Typography>
        </Box>
        <Chip size="small" variant="outlined" label={`ข้อมูลตัวอย่าง (mock) · ณ ${AS_OF} · Impact ต้องอ่านจาก PDF ด้วย OCR`} sx={{ color: "text.secondary", height: "auto", "& .MuiChip-label": { whiteSpace: "normal", py: 0.4 } }} />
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
              title="เอกสาร Change ต่อโครงการ" count={bars.length}
              hint="โครงการไหนมีการเปลี่ยนแปลงมากที่สุด · ความยาวแท่ง = จำนวนเอกสาร · คลิกแท่งเพื่อดูรายการ"
              action={<PillTabs label="Count" value={show} onChange={setShow} items={(Object.keys(SHOW_LABEL) as Show[]).map((k) => ({ value: k, label: SHOW_LABEL[k] }))} />}
            >
              <Stack spacing={1}>
                {bars.map(({ project: p, total }) => {
                  const s = sumOf(total, show);
                  return (
                    <Box key={p.code} sx={{ display: "grid", gridTemplateColumns: "76px minmax(0,1fr) 28px", gap: 1, alignItems: "center" }}>
                      <Tooltip title={p.name}><Typography sx={{ fontSize: 12.5, fontWeight: 700 }} noWrap>{p.code}</Typography></Tooltip>
                      <Box sx={{ display: "flex", height: 20, borderRadius: 1, overflow: "hidden", width: `${(s / barMax) * 100}%`, minWidth: s ? 6 : 0 }}>
                        {CHANGE_COLS.map(({ key, type }) => {
                          const n = countOf(total, key, show);
                          return n ? <Seg key={type} type={type} n={n} share={n / barMax} label={`${p.code} · ${type} ${SHOW_LABEL[show]} ${n}`} onClick={() => open(`${p.code} · ${type} ${SHOW_LABEL[show]}`, p.code, [type], undefined, stateOf(show))} /> : null;
                        })}
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{s || ""}</Typography>
                    </Box>
                  );
                })}
                {!bars.length ? <Typography variant="body2" color="text.secondary">ไม่มีเอกสารในตัวกรองนี้</Typography> : null}
                <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap", pt: 0.5 }}>
                  {CHANGE_TYPES.map((t) => (
                    <Stack key={t} direction="row" spacing={0.75} alignItems="center">
                      <Box sx={{ width: 9, height: 9, borderRadius: "2px", bgcolor: TYPE_COLOR[t] }} />
                      <Typography variant="caption" color="text.secondary">{t}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Stack>
            </VCard>

            <VCard
              title="Impact ของ Change (FCR+DCR+ECN+VO)" count={impactBars.length}
              hint="โครงการไหนมีต้นทุนหรือเวลากระทบจากการเปลี่ยนแปลงมากที่สุด · * ข้อมูลตัวอย่าง รอ OCR"
              action={<PillTabs label="Impact" value={impact} onChange={setImpact} items={[{ value: "cost", label: "Cost (MB)" }, { value: "days", label: "Time (days)" }]} />}
            >
              <Stack spacing={1}>
                {impactBars.map(({ project: p, total }) => (
                  <Box key={p.code} sx={{ display: "grid", gridTemplateColumns: "76px minmax(0,1fr) 64px", gap: 1, alignItems: "center" }}>
                    <Tooltip title={p.name}><Typography sx={{ fontSize: 12.5, fontWeight: 700 }} noWrap>{p.code}</Typography></Tooltip>
                    <Tooltip title={`${p.code} · ${impactText(impactVal(total))}`}>
                      <ButtonBase onClick={() => open(`${p.code} · Change impact`, p.code, [...CHANGE_TYPES], undefined, "all")} aria-label={`${p.code} change impact ${impactText(impactVal(total))}`} sx={{ display: "block", height: 18, textAlign: "left", borderRadius: 1, bgcolor: "grey.100", overflow: "hidden" }}>
                        <Box sx={{ height: "100%", width: `${(impactVal(total) / impactMax) * 100}%`, bgcolor: "navy.main" }} />
                      </ButtonBase>
                    </Tooltip>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>{impactText(impactVal(total))}</Typography>
                  </Box>
                ))}
                {!impactBars.length ? <Typography variant="body2" color="text.secondary">ไม่มีผลกระทบในตัวกรองนี้</Typography> : null}
              </Stack>
            </VCard>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, xl: 8.5 }} sx={{ minWidth: 0 }}>
          <VCard title="Project × discipline · FCR / DCR / ECN / VO" count={rows.length} hint="Total = ทั้งหมด · Open = ยังไม่ปิด · OD = เลยกำหนด (ส่วนหนึ่งของ Open) · Impact = ค่าใช้จ่าย (MB) และวันที่เสียรวมทุกเอกสาร Change">
            <Box sx={{ overflow: "auto", maxHeight: "calc(100vh - 240px)" }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell rowSpan={2} sx={{ ...headSx, height: H1 }}>Project / Discipline</TableCell>
                    {CHANGE_COLS.map(({ type }) => (
                      <TableCell key={type} colSpan={3} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>{type}</TableCell>
                    ))}
                    <TableCell colSpan={2} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>Impact (Change)*</TableCell>
                  </TableRow>
                  <TableRow>
                    {CHANGE_COLS.flatMap(({ type }) => (
                      ["Total", "Open", "OD"].map((h, i) => (
                        <TableCell key={`${type}-${h}`} align="center" sx={{ ...headSx, top: H1, ...(i === 0 ? { borderLeft: 1 } : {}) }}>{h}</TableCell>
                      ))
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
                      {byDisc.filter((x) => x.total > 0).map((x) => (
                        <TableRow key={x.discipline} hover>
                          <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                          {lineCells(x, p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                        </TableRow>
                      ))}
                    </Fragment>
                  ))}
                  {!rows.length ? <TableRow><TableCell colSpan={15} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีเอกสาร Change ในตัวกรองนี้</TableCell></TableRow> : null}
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
