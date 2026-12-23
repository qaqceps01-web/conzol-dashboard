// Execution · Punchlist: A / B / C counts, how many have closed inspection, and how each project compares.
// Numbers come from metrics.ts (punchRows, punchPortfolioSummary, punchWhere); MOCK until a punch register connects.
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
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
import { CountButton } from "@/components/matrix";
import { VCard } from "@/components/vp-ui";
import {
  fmtDate, punchPortfolioSummary, punchRows, punchWhere,
  type InspectionDisc, type PunchCatCount, type PunchLine,
} from "@/data/metrics";
import { AS_OF } from "@/data/seed";
import { DISCIPLINE_NAME, PUNCH_CATS, type PunchCat, type PunchItem } from "@/data/types";

const H1 = 30;
const headSx = { fontSize: 11, fontWeight: 600, color: "#fff", bgcolor: "navy.main", whiteSpace: "nowrap", py: 1, borderColor: "rgba(255,255,255,0.18)" } as const;
const bodySx = { fontSize: 13 } as const;

const CAT_META: Record<PunchCat, { label: string; desc: string; color: string; bg: string; fg: string }> = {
  A: { label: "Cat A", desc: "ต้องปิดก่อน Commissioning / ความปลอดภัย", color: "error.main", bg: "error.light", fg: "error.dark" },
  B: { label: "Cat B", desc: "ต้องปิดก่อนส่งมอบ (TOC)", color: "warning.main", bg: "warning.light", fg: "warning.dark" },
  C: { label: "Cat C", desc: "จุดเล็กน้อย ปิดหลังส่งมอบได้", color: "grey.500", bg: "grey.100", fg: "text.secondary" },
};

type Sort = "openA" | "openTotal" | "closePct" | "code";
const SORTS: [Sort, string][] = [
  ["openA", "Most Cat A remaining"], ["openTotal", "Most total remaining"], ["closePct", "Lowest pass %"], ["code", "Project (A–Z)"],
];

function PunchListDialog({ open, onClose, title, rows }: { open: boolean; onClose: () => void; title: string; rows: PunchItem[] }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>{title} ({rows.length})</Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseOutlinedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow sx={{ "& th": { whiteSpace: "nowrap" } }}>
              <TableCell>#</TableCell><TableCell>PUNCH ID</TableCell><TableCell>PROJECT</TableCell><TableCell>DISC</TableCell>
              <TableCell>CATEGORY</TableCell><TableCell>RAISED</TableCell><TableCell>STATUS</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((p, i) => (
              <TableRow key={p.id} hover>
                <TableCell>{i + 1}</TableCell>
                <TableCell sx={{ color: "primary.main", fontWeight: 600, whiteSpace: "nowrap" }}>{p.id}</TableCell>
                <TableCell>{p.projectCode}</TableCell>
                <TableCell>{p.discipline}</TableCell>
                <TableCell>
                  <Box component="span" sx={{ px: 0.75, py: 0.2, borderRadius: 1, fontSize: 11, fontWeight: 700, bgcolor: CAT_META[p.category].bg, color: CAT_META[p.category].fg }}>
                    {CAT_META[p.category].label}
                  </Box>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{fmtDate(p.raisedDate)}</TableCell>
                <TableCell>
                  <Box component="span" sx={{ fontWeight: 700, fontSize: 12, color: p.closed ? "success.dark" : "warning.dark" }}>
                    {p.closed ? "Passed" : "Open"}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            {!rows.length ? <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีรายการ Punchlist</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}

export function PunchlistSection() {
  const { codes } = useScope();
  const [sort, setSort] = useState<Sort>("openA");
  const [drill, setDrill] = useState<{ title: string; rows: PunchItem[] } | null>(null);

  const summary = useMemo(() => punchPortfolioSummary(codes), [codes]);
  const { active, notStarted } = useMemo(() => {
    const all = punchRows(codes);
    const act = all.filter((r) => r.total.total > 0);
    const none = all.filter((r) => r.total.total === 0);
    const by: Record<Sort, (a: (typeof act)[number], b: (typeof act)[number]) => number> = {
      openA: (a, b) => b.total.A.open - a.total.A.open || b.total.open - a.total.open,
      openTotal: (a, b) => b.total.open - a.total.open || b.total.A.open - a.total.A.open,
      closePct: (a, b) => (a.total.closePct ?? 1) - (b.total.closePct ?? 1),
      code: () => 0,
    };
    return { active: [...act].sort((a, b) => by[sort](a, b) || a.project.code.localeCompare(b.project.code)), notStarted: none };
  }, [codes, sort]);

  const openDrill = (title: string, q: { codes?: readonly string[]; discipline?: InspectionDisc; category?: PunchCat; closed?: boolean }) =>
    setDrill({ title, rows: punchWhere({ codes: q.codes ?? codes, discipline: q.discipline, category: q.category, closed: q.closed }) });

  const openBars = [...active].filter((r) => r.total.open > 0).sort((a, b) => b.total.open - a.total.open || b.total.A.open - a.total.A.open);
  const openMax = Math.max(1, ...openBars.map((r) => r.total.open));

  const catCells = (c: PunchCatCount, cat: PunchCat, code: string, disc2: InspectionDisc | undefined, label: string) => (
    <>
      <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
        {c.total ? (
          <CountButton v={c.total} text={`${c.closed}/${c.total}`} onClick={() => openDrill(`${label} · ${CAT_META[cat].label}`, { codes: [code], discipline: disc2, category: cat })} />
        ) : <Typography component="span" sx={{ color: "text.disabled", fontSize: 13 }}>–</Typography>}
      </TableCell>
      <TableCell align="center" sx={bodySx}>
        <CountButton
          v={c.open}
          tone={cat === "A" && c.open > 0 ? "error" : undefined}
          onClick={() => openDrill(`${label} · ${CAT_META[cat].label} remaining`, { codes: [code], discipline: disc2, category: cat, closed: false })}
        />
      </TableCell>
    </>
  );

  const progressCell = (l: PunchLine, code: string, disc2: InspectionDisc | undefined, label: string) => {
    const pct = l.closePct == null ? 0 : Math.round(l.closePct * 100);
    return (
      <TableCell sx={{ ...bodySx, borderLeft: 1, borderColor: "divider", minWidth: 140 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ flex: 1, height: 8, borderRadius: 1, bgcolor: "grey.200", overflow: "hidden" }}>
            <Box sx={{ height: "100%", width: `${pct}%`, bgcolor: pct >= 85 ? "success.main" : pct >= 50 ? "primary.main" : "warning.main" }} />
          </Box>
          <CountButton v={l.total} text={`${l.closed}/${l.total} (${pct}%)`} onClick={() => openDrill(`${label} · Punchlist`, { codes: [code], discipline: disc2 })} />
        </Stack>
      </TableCell>
    );
  };

  return (
    <>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mb: 1.5 }}>
        <Box>
          <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700 }}>Punchlist · แยกประเภท A / B / C ตรวจผ่านไปแล้วเท่าไร และค้างอยู่ที่โครงการไหน</Typography>
          <Typography variant="body2" color="text.secondary">
            A = ต้องปิดก่อน Commissioning / Safety · B = ก่อนส่งมอบ (TOC) · C = หลังส่งมอบ · {notStarted.length ? `${notStarted.length} โครงการยังไม่เริ่ม Punch walk · ` : ""}คลิกตัวเลขเพื่อดูรายการ
          </Typography>
        </Box>
        <Chip size="small" variant="outlined" label={`ข้อมูลตัวอย่าง (mock) · ณ ${AS_OF} · รอเชื่อมทะเบียน Punchlist จริง`} sx={{ color: "text.secondary", height: "auto", "& .MuiChip-label": { whiteSpace: "normal", py: 0.4 } }} />
      </Stack>

      <Stack direction="row" spacing={1.5} alignItems="center" useFlexGap sx={{ flexWrap: "wrap", mb: 2 }}>
        <TextField select size="small" label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} sx={{ minWidth: 210, "& .MuiInputBase-input, & .MuiInputLabel-root": { fontSize: 12 } }}>
          {SORTS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
        </TextField>
      </Stack>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, xl: 4 }} sx={{ minWidth: 0 }}>
          <Stack spacing={2}>
            <VCard title="สถานะแยกตามประเภท A / B / C" hint="ตรวจผ่านแล้วกี่รายการจากทั้งหมด และเหลือต้องปิดอีกเท่าไร (รวมทุกโครงการตามตัวกรอง)">
              <Stack spacing={1.75}>
                {PUNCH_CATS.map((cat) => {
                  const c = summary[cat];
                  const m = CAT_META[cat];
                  const pct = c.total ? Math.round((c.closed / c.total) * 100) : 0;
                  return (
                    <Box key={cat}>
                      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.5 }}>
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Box component="span" sx={{ px: 0.75, py: 0.15, borderRadius: 1, fontSize: 11, fontWeight: 700, bgcolor: m.bg, color: m.fg }}>{m.label}</Box>
                          <Typography variant="caption" color="text.secondary">{m.desc}</Typography>
                        </Stack>
                        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{pct}%</Typography>
                      </Stack>
                      <Tooltip title={`ผ่านแล้ว ${c.closed} / ${c.total} · เหลือ ${c.open}`}>
                        <ButtonBase
                          onClick={() => openDrill(`${m.label} · all`, { category: cat })}
                          sx={{ display: "block", width: "100%", height: 10, borderRadius: 1, bgcolor: "grey.200", overflow: "hidden", textAlign: "left" }}
                        >
                          <Box sx={{ height: "100%", width: `${pct}%`, bgcolor: m.color }} />
                        </ButtonBase>
                      </Tooltip>
                      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">
                          ตรวจผ่านแล้ว <b>{c.closed.toLocaleString()}</b> / {c.total.toLocaleString()} รายการ
                        </Typography>
                        <ButtonBase
                          disabled={!c.open}
                          onClick={() => openDrill(`${m.label} · remaining`, { category: cat, closed: false })}
                          sx={{ fontSize: 11, fontWeight: 700, color: cat === "A" && c.open ? "error.dark" : "primary.main", textDecoration: c.open ? "underline" : "none", textUnderlineOffset: 3 }}
                        >
                          {c.open ? `เหลือ ${c.open.toLocaleString()}` : "ปิดครบแล้ว"}
                        </ButtonBase>
                      </Stack>
                    </Box>
                  );
                })}
              </Stack>
            </VCard>

            <VCard title="Punchlist ค้างปิดตามโครงการ" count={openBars.length} hint="แต่ละโครงการเหลือ Punchlist ต้องปิดมากน้อยแค่ไหน แยกสีตาม A / B / C · คลิกแถบสีเพื่อดูรายการ">
              <Stack spacing={1}>
                {openBars.map(({ project: p, total }) => (
                  <Box key={p.code} sx={{ display: "grid", gridTemplateColumns: "76px minmax(0,1fr) 36px", gap: 1, alignItems: "center" }}>
                    <Tooltip title={p.name}><Typography sx={{ fontSize: 12.5, fontWeight: 700 }} noWrap>{p.code}</Typography></Tooltip>
                    <Box sx={{ display: "flex", height: 20, borderRadius: 1, overflow: "hidden", width: `${(total.open / openMax) * 100}%`, minWidth: 6 }}>
                      {PUNCH_CATS.map((cat) => {
                        const n = total[cat].open;
                        if (!n) return null;
                        return (
                          <Tooltip key={cat} title={`${p.code} · ${CAT_META[cat].label} เหลือ ${n}`}>
                            <ButtonBase
                              onClick={() => openDrill(`${p.code} · ${CAT_META[cat].label} remaining`, { codes: [p.code], category: cat, closed: false })}
                              sx={{ flexGrow: n, flexBasis: 0, minWidth: 2, bgcolor: CAT_META[cat].color, color: "#fff", fontSize: 11, fontWeight: 700, "&:hover": { filter: "brightness(0.9)" } }}
                            >
                              {n / openMax >= 0.08 ? n : ""}
                            </ButtonBase>
                          </Tooltip>
                        );
                      })}
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>{total.open}</Typography>
                  </Box>
                ))}
                {!openBars.length ? <Typography variant="body2" color="text.secondary">ไม่มีรายการค้างปิดในตัวกรองนี้</Typography> : null}
                <Stack direction="row" spacing={2} sx={{ pt: 0.5 }}>
                  {PUNCH_CATS.map((cat) => (
                    <Stack key={cat} direction="row" spacing={0.75} alignItems="center">
                      <Box sx={{ width: 9, height: 9, borderRadius: "2px", bgcolor: CAT_META[cat].color }} />
                      <Typography variant="caption" color="text.secondary">{CAT_META[cat].label} (เหลือ)</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Stack>
            </VCard>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, xl: 8 }} sx={{ minWidth: 0 }}>
          <VCard title="Project × discipline · Punchlist A / B / C" count={active.length} hint="ผ่าน/ทั้งหมด = รายการที่ตรวจผ่านแล้วจากทั้งหมด · เหลือ = รายการที่ยังต้องปิด · คลิกตัวเลขเพื่อดูรายการ">
            <Box sx={{ overflow: "auto", maxHeight: "calc(100vh - 240px)" }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell rowSpan={2} sx={{ ...headSx, height: H1 }}>Project / Discipline</TableCell>
                    <TableCell colSpan={2} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>Cat A (Safety)</TableCell>
                    <TableCell colSpan={2} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>Cat B (TOC)</TableCell>
                    <TableCell colSpan={2} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>Cat C (Minor)</TableCell>
                    <TableCell rowSpan={2} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>Passed / Total</TableCell>
                  </TableRow>
                  <TableRow>
                    {PUNCH_CATS.flatMap((cat) => [
                      <TableCell key={`${cat}-pt`} align="center" sx={{ ...headSx, top: H1, borderLeft: 1 }}>Pass / All</TableCell>,
                      <TableCell key={`${cat}-open`} align="center" sx={{ ...headSx, top: H1 }}>Remain</TableCell>,
                    ])}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {active.map(({ project: p, total, byDisc }) => (
                    <Fragment key={p.code}>
                      <TableRow sx={{ bgcolor: "primary.light" }}>
                        <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{p.code} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{p.name}</Box></TableCell>
                        {catCells(total.A, "A", p.code, undefined, p.code)}
                        {catCells(total.B, "B", p.code, undefined, p.code)}
                        {catCells(total.C, "C", p.code, undefined, p.code)}
                        {progressCell(total, p.code, undefined, p.code)}
                      </TableRow>
                      {byDisc.filter((x) => x.total > 0).map((x) => (
                        <TableRow key={x.discipline} hover>
                          <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                          {catCells(x.A, "A", p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                          {catCells(x.B, "B", p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                          {catCells(x.C, "C", p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                          {progressCell(x, p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                        </TableRow>
                      ))}
                    </Fragment>
                  ))}
                  {notStarted.map(({ project: p }) => (
                    <TableRow key={p.code} sx={{ opacity: 0.65 }}>
                      <TableCell sx={{ ...bodySx, fontWeight: 600 }}>{p.code} <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>{p.name}</Box></TableCell>
                      <TableCell colSpan={7} align="center" sx={{ fontSize: 12, color: "text.secondary", borderLeft: 1, borderColor: "divider" }}>ยังไม่เริ่ม Punch walk</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </VCard>
        </Grid>
      </Grid>
      <PunchListDialog open={!!drill} onClose={() => setDrill(null)} title={drill?.title ?? ""} rows={drill?.rows ?? []} />
    </>
  );
}
