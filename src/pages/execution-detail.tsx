// Execution · Detail: 1 dedicated page with uniform Project × Discipline tables for all 4 Execution families:
//   Control (ITP / RFI) · Quality (NCR / CAR) · Change (FCR / DCR / ECN / VO) · Punchlist (A / B / C).
// Every table follows the same sticky navy header + Project parent / CE-ME-EE child layout, with click-to-drill-down.
import AppsRoundedIcon from "@mui/icons-material/AppsRounded";
import ChecklistRtlRoundedIcon from "@mui/icons-material/ChecklistRtlRounded";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { Fragment, useMemo, useState, type ReactNode } from "react";
import { useScope } from "@/app/scope";
import { InspectionListDialog } from "@/components/inspection-ui";
import { IssueListDialog } from "@/components/issue-grid";
import { CountButton } from "@/components/matrix";
import { VCard } from "@/components/vp-ui";
import { INSPECTION } from "@/data/inspection";
import {
  changeRows, contractorFollowUp, correctiveOverdue, correctiveRows, fmtDate, fmtMB,
  inspectionMatrixByDiscipline, issuesWhere, punchRows, punchWhere, scopeInspection,
  type ChangeLine, type CorrectiveLine, type InspectionDisc, type InspectionLine, type InspectionQuery,
  type IssueState, type PunchCatCount, type PunchLine,
} from "@/data/metrics";
import { AS_OF } from "@/data/seed";
import { CHANGE_TYPES, DISCIPLINE_NAME, PUNCH_CATS, type Issue, type IssueType, type PunchCat, type PunchItem } from "@/data/types";

const H1 = 30;
const headSx = { fontSize: 11, fontWeight: 600, color: "#fff", bgcolor: "navy.main", whiteSpace: "nowrap", py: 1, borderColor: "rgba(255,255,255,0.18)" } as const;
const bodySx = { fontSize: 13 } as const;
const Dash = () => <Typography component="span" sx={{ color: "text.disabled", fontSize: 13 }}>–</Typography>;

type Family = "all" | "control" | "quality" | "change" | "punchlist";
const FAMILY_META: { value: Family; label: string; sub?: string; icon: ReactNode }[] = [
  { value: "all", label: "All", icon: <AppsRoundedIcon sx={{ fontSize: 16 }} /> },
  { value: "control", label: "Control", sub: "ITP / RFI", icon: <FactCheckOutlinedIcon sx={{ fontSize: 16 }} /> },
  { value: "quality", label: "Quality", sub: "NCR / CAR", icon: <ReportProblemOutlinedIcon sx={{ fontSize: 16 }} /> },
  { value: "change", label: "Change", sub: "FCR / DCR / ECN / VO", icon: <SwapHorizRoundedIcon sx={{ fontSize: 16 }} /> },
  { value: "punchlist", label: "Punchlist", sub: "A / B / C", icon: <ChecklistRtlRoundedIcon sx={{ fontSize: 16 }} /> },
];

type ChangeKey = "fcr" | "dcr" | "ecn" | "vo";
const CHANGE_COLS: { key: ChangeKey; type: IssueType }[] = [
  { key: "fcr", type: "FCR" }, { key: "dcr", type: "DCR" }, { key: "ecn", type: "ECN" }, { key: "vo", type: "VO" },
];

const CAT_BADGE: Record<PunchCat, { label: string; bg: string; fg: string }> = {
  A: { label: "Cat A", bg: "error.light", fg: "error.dark" },
  B: { label: "Cat B", bg: "warning.light", fg: "warning.dark" },
  C: { label: "Cat C", bg: "grey.100", fg: "text.secondary" },
};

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
                  <Box component="span" sx={{ px: 0.75, py: 0.2, borderRadius: 1, fontSize: 11, fontWeight: 700, bgcolor: CAT_BADGE[p.category].bg, color: CAT_BADGE[p.category].fg }}>
                    {CAT_BADGE[p.category].label}
                  </Box>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{fmtDate(p.raisedDate)}</TableCell>
                <TableCell>
                  <Box component="span" sx={{ fontWeight: 700, fontSize: 12, color: p.passed ? "success.dark" : "warning.dark" }}>
                    {p.passed ? "Passed" : "Open"}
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

function InlinePctBar({ pct, color = "#5CA941" }: { pct: number | null; color?: string }) {
  if (pct === null) return <Dash />;
  const rounded = Math.round(pct * 100);
  return (
    <Box sx={{ position: "relative", minWidth: 58, height: 18, bgcolor: "grey.100", borderRadius: 0.5, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Box sx={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.min(100, rounded)}%`, bgcolor: color, opacity: 0.85 }} />
      <Typography sx={{ position: "relative", fontSize: 11, fontWeight: 700, color: rounded >= 55 ? "#fff" : "text.primary", fontVariantNumeric: "tabular-nums" }}>
        {rounded}%
      </Typography>
    </Box>
  );
}

export function ExecutionDetail() {
  const { codes, inScope } = useScope();
  const [family, setFamily] = useState<Family>("all");
  const [inspDrill, setInspDrill] = useState<InspectionQuery | null>(null);
  const [issueDrill, setIssueDrill] = useState<{ title: string; rows: Issue[] } | null>(null);
  const [punchDrill, setPunchDrill] = useState<{ title: string; rows: PunchItem[] } | null>(null);

  const show = (f: Exclude<Family, "all">) => family === "all" || family === f;

  // 1. Control · ITP / RFI (Project × Discipline + Follow-up by contractor)
  const insp = useMemo(() => scopeInspection(INSPECTION, inScope), [inScope]);
  const inspRows = useMemo(
    () => inspectionMatrixByDiscipline(insp).filter((r) => r.total.results.total > 0),
    [insp],
  );
  const followUp = useMemo(() => contractorFollowUp(insp), [insp]);

  // 2. Quality · NCR / CAR (Project × Discipline)
  const qRows = useMemo(
    () => correctiveRows(codes)
      .filter((x) => x.total.ncr.total + x.total.car.total > 0)
      .sort((a, b) => correctiveOverdue(b.total) - correctiveOverdue(a.total) || b.total.costMB - a.total.costMB),
    [codes],
  );

  // 3. Change · FCR / DCR / ECN / VO (Project × Discipline)
  const cRows = useMemo(
    () => changeRows(codes)
      .filter((x) => x.total.total > 0)
      .sort((a, b) => b.total.overdue - a.total.overdue || b.total.costMB - a.total.costMB),
    [codes],
  );

  // 4. Punchlist · A / B / C (Project × Discipline)
  const { pActive, pNotStarted } = useMemo(() => {
    const all = punchRows(codes);
    return {
      pActive: all.filter((r) => r.total.total > 0).sort((a, b) => b.total.A.open - a.total.A.open || b.total.open - a.total.open),
      pNotStarted: all.filter((r) => r.total.total === 0),
    };
  }, [codes]);

  const openIssue = (title: string, code: string, types: IssueType[], discipline: InspectionDisc | undefined, state: IssueState) =>
    setIssueDrill({ title, rows: issuesWhere({ codes: [code], types, discipline, state }).filter((i) => i.discipline === "CE" || i.discipline === "ME" || i.discipline === "EE") });

  const openPunch = (title: string, code: string, discipline: InspectionDisc | undefined, category?: PunchCat, passed?: boolean) =>
    setPunchDrill({ title, rows: punchWhere({ codes: [code], discipline, category, passed }) });

  const inspCells = (l: InspectionLine, q: InspectionQuery) => {
    const itp: InspectionQuery = { ...q, kind: "ITP" };
    const rfi: InspectionQuery = { ...q, kind: "RFI" };
    const itpDonePct = l.itp ? l.itpResults.DONE / l.itp : null;
    const rfiDonePct = l.rfi ? l.rfiResults.DONE / l.rfi : null;
    return (
      <>
        <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>{l.itpPlan ?? <Dash />}</TableCell>
        <TableCell align="center" sx={bodySx}><CountButton v={l.itp} onClick={() => setInspDrill(itp)} /></TableCell>
        <TableCell align="center" sx={bodySx}><InlinePctBar pct={l.itpPct} color="#4A90D9" /></TableCell>
        <TableCell align="center" sx={bodySx}><CountButton v={l.itpResults.DONE} onClick={() => setInspDrill({ ...itp, result: "DONE" })} /></TableCell>
        <TableCell align="center" sx={bodySx}>
          <CountButton v={l.itpResults.notDone} tone={l.itpResults.REJECT ? "error" : undefined} onClick={() => setInspDrill(itp)} />
        </TableCell>
        <TableCell align="center" sx={bodySx}><InlinePctBar pct={itpDonePct} /></TableCell>

        <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>{l.plan ?? <Dash />}</TableCell>
        <TableCell align="center" sx={bodySx}><CountButton v={l.rfi} onClick={() => setInspDrill(rfi)} /></TableCell>
        <TableCell align="center" sx={bodySx}><InlinePctBar pct={l.pct} color="#4A90D9" /></TableCell>
        <TableCell align="center" sx={bodySx}><CountButton v={l.rfiResults.DONE} onClick={() => setInspDrill({ ...rfi, result: "DONE" })} /></TableCell>
        <TableCell align="center" sx={bodySx}>
          <CountButton v={l.rfiResults.notDone} tone={l.rfiResults.REJECT ? "error" : undefined} onClick={() => setInspDrill(rfi)} />
        </TableCell>
        <TableCell align="center" sx={bodySx}><InlinePctBar pct={rfiDonePct} /></TableCell>
      </>
    );
  };

  const qCells = (l: CorrectiveLine, code: string, disc2: InspectionDisc | undefined, label: string) => (
    <>
      {(["NCR", "CAR"] as const).map((t) => {
        const s = l[t === "NCR" ? "ncr" : "car"];
        return (
          <Fragment key={t}>
            <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}><CountButton v={s.total} onClick={() => openIssue(`${label} · ${t} total`, code, [t], disc2, "all")} /></TableCell>
            <TableCell align="center" sx={bodySx}><CountButton v={s.open} onClick={() => openIssue(`${label} · ${t} on process`, code, [t], disc2, "open")} /></TableCell>
            <TableCell align="center" sx={bodySx}><CountButton v={s.closed} onClick={() => openIssue(`${label} · ${t} closed`, code, [t], disc2, "closed")} /></TableCell>
            <TableCell align="center" sx={bodySx}><CountButton v={s.overdue} tone="error" onClick={() => openIssue(`${label} · ${t} overdue`, code, [t], disc2, "overdue")} /></TableCell>
          </Fragment>
        );
      })}
      <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
        <CountButton v={l.ncr.total + l.car.total} text={`${fmtMB(l.costMB)} MB`} onClick={() => openIssue(`${label} · NCR + CAR impact`, code, ["NCR", "CAR"], disc2, "all")} />
      </TableCell>
      <TableCell align="center" sx={bodySx}>
        <CountButton v={l.delayDays} text={`${l.delayDays} d`} onClick={() => openIssue(`${label} · NCR + CAR impact`, code, ["NCR", "CAR"], disc2, "all")} />
      </TableCell>
    </>
  );

  const cCells = (l: ChangeLine, code: string, disc2: InspectionDisc | undefined, label: string) => (
    <>
      {CHANGE_COLS.map(({ key, type }) => (
        <Fragment key={type}>
          <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}><CountButton v={l[key].total} onClick={() => openIssue(`${label} · ${type} total`, code, [type], disc2, "all")} /></TableCell>
          <TableCell align="center" sx={bodySx}><CountButton v={l[key].open} onClick={() => openIssue(`${label} · ${type} on process`, code, [type], disc2, "open")} /></TableCell>
          <TableCell align="center" sx={bodySx}><CountButton v={l[key].overdue} tone="error" onClick={() => openIssue(`${label} · ${type} overdue`, code, [type], disc2, "overdue")} /></TableCell>
        </Fragment>
      ))}
      <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
        <CountButton v={l.total} text={`${fmtMB(l.costMB)} MB`} onClick={() => openIssue(`${label} · Change impact`, code, [...CHANGE_TYPES], disc2, "all")} />
      </TableCell>
      <TableCell align="center" sx={bodySx}>
        <CountButton v={l.delayDays} text={`${l.delayDays} d`} onClick={() => openIssue(`${label} · Change impact`, code, [...CHANGE_TYPES], disc2, "all")} />
      </TableCell>
    </>
  );

  const pCatCells = (c: PunchCatCount, cat: PunchCat, code: string, disc2: InspectionDisc | undefined, label: string) => (
    <>
      <TableCell align="center" sx={{ ...bodySx, borderLeft: 1, borderColor: "divider" }}>
        {c.total ? <CountButton v={c.total} text={`${c.passed}/${c.total}`} onClick={() => openPunch(`${label} · ${CAT_BADGE[cat].label}`, code, disc2, cat)} /> : <Dash />}
      </TableCell>
      <TableCell align="center" sx={bodySx}>
        <CountButton v={c.open} tone={cat === "A" && c.open > 0 ? "error" : undefined} onClick={() => openPunch(`${label} · ${CAT_BADGE[cat].label} remaining`, code, disc2, cat, false)} />
      </TableCell>
    </>
  );

  const pProgressCell = (l: PunchLine, code: string, disc2: InspectionDisc | undefined, label: string) => {
    const pct = l.passPct == null ? 0 : Math.round(l.passPct * 100);
    return (
      <TableCell sx={{ ...bodySx, borderLeft: 1, borderColor: "divider", minWidth: 150 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ flex: 1, height: 8, borderRadius: 1, bgcolor: "grey.200", overflow: "hidden" }}>
            <Box sx={{ height: "100%", width: `${pct}%`, bgcolor: pct >= 85 ? "success.main" : pct >= 50 ? "primary.main" : "warning.main" }} />
          </Box>
          <CountButton v={l.total} text={`${l.passed}/${l.total} (${pct}%)`} onClick={() => openPunch(`${label} · Punchlist`, code, disc2)} />
        </Stack>
      </TableCell>
    );
  };

  const navCounts: Record<Family, number> = {
    all: 4,
    control: inspRows.length,
    quality: qRows.length,
    change: cRows.length,
    punchlist: pActive.length,
  };

  return (
    <Stack spacing={3}>
      <Box
        component="nav"
        aria-label="Execution detail sections"
        sx={{
          display: "flex",
          flexWrap: "wrap",
          gap: 0.75,
          p: 0.75,
          bgcolor: "grey.100",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          alignItems: "center",
        }}
      >
        {FAMILY_META.map((item) => {
          const active = family === item.value;
          return (
            <ButtonBase
              key={item.value}
              onClick={() => setFamily(item.value)}
              aria-current={active ? "page" : undefined}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.75,
                px: 1.5,
                py: 0.85,
                borderRadius: 1.5,
                fontSize: 13,
                fontWeight: active ? 700 : 600,
                bgcolor: active ? "navy.main" : "transparent",
                color: active ? "#fff" : "text.primary",
                boxShadow: active ? "0 1px 3px rgba(10,37,71,0.22)" : "none",
                transition: "background-color 150ms ease, color 150ms ease",
                "&:hover": { bgcolor: active ? "navy.dark" : "rgba(18,62,107,0.08)" },
              }}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.sub ? (
                <Box component="span" sx={{ fontSize: 11.5, fontWeight: 500, opacity: active ? 0.82 : 0.65 }}>
                  · {item.sub}
                </Box>
              ) : null}
              <Box
                component="span"
                sx={{
                  ml: 0.25,
                  px: 0.75,
                  py: 0.1,
                  borderRadius: 10,
                  fontSize: 11,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  bgcolor: active ? "rgba(255,255,255,0.2)" : "background.paper",
                  color: active ? "#fff" : "text.secondary",
                  border: active ? "none" : "1px solid",
                  borderColor: "divider",
                }}
              >
                {navCounts[item.value]}
              </Box>
            </ButtonBase>
          );
        })}
      </Box>

      {/* 1. CONTROL · ITP / RFI */}
      {show("control") ? (
        <Stack spacing={2}>
          <VCard
            title="Project × discipline · Control (ITP / RFI)"
            count={inspRows.length}
            hint="สรุปแบบกระชับแยก ITP และ RFI: แถบฟ้า = % ส่งเทียบแผน · แถบเขียว = % ตรวจผ่าน (Done) · Remain สีแดง = มีรายการถูก Reject · คลิกตัวเลขเพื่อดูรายการ"
            action={<Chip size="small" variant="outlined" color={insp.source === "mock" ? "default" : "primary"} label={`${insp.sourceLabel} · ณ ${insp.asOf}`} />}
          >
            <Box sx={{ overflow: "auto", maxHeight: "calc(100vh - 240px)" }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell rowSpan={2} sx={{ ...headSx, height: H1 }}>Project / Discipline</TableCell>
                    <TableCell colSpan={6} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>ITP</TableCell>
                    <TableCell colSpan={6} align="center" sx={{ ...headSx, borderLeft: 1, height: H1 }}>RFI</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell align="center" sx={{ ...headSx, top: H1, borderLeft: 1 }}>Plan</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Actual</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>vs Plan %</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Done</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Remain</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Done %</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1, borderLeft: 1 }}>Plan</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Actual</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>vs Plan %</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Done</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Remain</TableCell>
                    <TableCell align="center" sx={{ ...headSx, top: H1 }}>Done %</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {inspRows.map(({ project: p, total, byDisc }) => (
                    <Fragment key={p.code}>
                      <TableRow sx={{ bgcolor: "primary.light" }}>
                        <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{p.code} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{p.name}</Box></TableCell>
                        {inspCells(total, { projectCode: p.code })}
                      </TableRow>
                      {byDisc.filter((x) => x.results.total > 0 || x.plan !== null).map((x) => (
                        <TableRow key={x.discipline} hover>
                          <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                          {inspCells(x, { projectCode: p.code, discipline: x.discipline })}
                        </TableRow>
                      ))}
                    </Fragment>
                  ))}
                  {!inspRows.length ? <TableRow><TableCell colSpan={13} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีข้อมูล ITP / RFI ในตัวกรองนี้</TableCell></TableRow> : null}
                </TableBody>
              </Table>
            </Box>
          </VCard>

          <VCard
            title="Follow-up by contractor"
            count={followUp.length}
            hint="สรุปรายผู้รับเหมาเรียงตาม Need action (Reject + On Process) มากสุด → น้อยสุด · คลิกตัวเลขเพื่อดูรายการเอกสาร"
          >
            <Box sx={{ overflow: "auto" }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headSx}>Contractor</TableCell>
                    <TableCell align="center" sx={headSx}>Disc</TableCell>
                    <TableCell align="center" sx={headSx}>Total</TableCell>
                    <TableCell align="center" sx={headSx}>Reject</TableCell>
                    <TableCell align="center" sx={headSx}>On process</TableCell>
                    <TableCell align="center" sx={headSx}>Open RFI</TableCell>
                    <TableCell align="center" sx={headSx}>Close %</TableCell>
                    <TableCell align="center" sx={headSx}>Need action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {followUp.map((c) => (
                    <TableRow key={c.company} hover>
                      <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{c.company}</TableCell>
                      <TableCell align="center" sx={{ ...bodySx, color: "text.secondary" }}>{c.discipline}</TableCell>
                      <TableCell align="center" sx={bodySx}><CountButton v={c.total} onClick={() => setInspDrill({ company: c.company })} /></TableCell>
                      <TableCell align="center" sx={bodySx}><CountButton v={c.reject} tone="error" onClick={() => setInspDrill({ company: c.company, result: "REJECT" })} /></TableCell>
                      <TableCell align="center" sx={bodySx}><CountButton v={c.onProcess} onClick={() => setInspDrill({ company: c.company, result: "ONGOING" })} /></TableCell>
                      <TableCell align="center" sx={bodySx}><CountButton v={c.openRfi} onClick={() => setInspDrill({ company: c.company, kind: "RFI", registerStatus: "OPEN" })} /></TableCell>
                      <TableCell align="center" sx={{ ...bodySx, color: "text.secondary" }}>{c.closePct == null ? <Dash /> : `${Math.round(c.closePct * 100)}%`}</TableCell>
                      <TableCell align="center" sx={{ ...bodySx, fontWeight: 700 }}>{c.needAction}</TableCell>
                    </TableRow>
                  ))}
                  {!followUp.length ? <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีข้อมูลผู้รับเหมาในตัวกรองนี้</TableCell></TableRow> : null}
                </TableBody>
              </Table>
            </Box>
          </VCard>
        </Stack>
      ) : null}

      {/* 2. QUALITY · NCR / CAR */}
      {show("quality") ? (
        <VCard
          title="Project × discipline · Quality (NCR / CAR)"
          count={qRows.length}
          hint="Total = ทั้งหมด · On process = ยังไม่ปิด · Closed = ปิดแล้ว · Overdue = เลยกำหนดตอบ · Impact = ค่าใช้จ่าย (MB) และวันที่เสียรวม NCR + CAR"
          action={<Chip size="small" variant="outlined" label={`ข้อมูลตัวอย่าง (mock) · ณ ${AS_OF}`} sx={{ color: "text.secondary" }} />}
        >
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
                {qRows.map(({ project: p, total, byDisc }) => (
                  <Fragment key={p.code}>
                    <TableRow sx={{ bgcolor: "primary.light" }}>
                      <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{p.code} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{p.name}</Box></TableCell>
                      {qCells(total, p.code, undefined, p.code)}
                    </TableRow>
                    {byDisc.filter((x) => x.ncr.total + x.car.total > 0).map((x) => (
                      <TableRow key={x.discipline} hover>
                        <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                        {qCells(x, p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                      </TableRow>
                    ))}
                  </Fragment>
                ))}
                {!qRows.length ? <TableRow><TableCell colSpan={11} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีเอกสาร NCR / CAR ในตัวกรองนี้</TableCell></TableRow> : null}
              </TableBody>
            </Table>
          </Box>
        </VCard>
      ) : null}

      {/* 3. CHANGE · FCR / DCR / ECN / VO */}
      {show("change") ? (
        <VCard
          title="Project × discipline · Change (FCR / DCR / ECN / VO)"
          count={cRows.length}
          hint="Total = ทั้งหมด · Open = ยังไม่ปิด · Overdue = เลยกำหนดตอบ (ส่วนหนึ่งของ Open) · Impact = ค่าใช้จ่าย (MB) และวันที่เสียรวมทุกเอกสาร Change"
          action={<Chip size="small" variant="outlined" label={`ข้อมูลตัวอย่าง (mock) · ณ ${AS_OF}`} sx={{ color: "text.secondary" }} />}
        >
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
                    ["Total", "Open", "Overdue"].map((h, i) => (
                      <TableCell key={`${type}-${h}`} align="center" sx={{ ...headSx, top: H1, ...(i === 0 ? { borderLeft: 1 } : {}) }}>{h}</TableCell>
                    ))
                  ))}
                  <TableCell align="center" sx={{ ...headSx, top: H1, borderLeft: 1 }}>Budget</TableCell>
                  <TableCell align="center" sx={{ ...headSx, top: H1 }}>Time</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {cRows.map(({ project: p, total, byDisc }) => (
                  <Fragment key={p.code}>
                    <TableRow sx={{ bgcolor: "primary.light" }}>
                      <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{p.code} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{p.name}</Box></TableCell>
                      {cCells(total, p.code, undefined, p.code)}
                    </TableRow>
                    {byDisc.filter((x) => x.total > 0).map((x) => (
                      <TableRow key={x.discipline} hover>
                        <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                        {cCells(x, p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                      </TableRow>
                    ))}
                  </Fragment>
                ))}
                {!cRows.length ? <TableRow><TableCell colSpan={15} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีเอกสาร Change ในตัวกรองนี้</TableCell></TableRow> : null}
              </TableBody>
            </Table>
          </Box>
        </VCard>
      ) : null}

      {/* 4. PUNCHLIST · A / B / C */}
      {show("punchlist") ? (
        <VCard
          title="Project × discipline · Punchlist (A / B / C)"
          count={pActive.length}
          hint="Pass / All = ตรวจผ่านแล้วจากทั้งหมด · Remain = รายการที่ยังต้องปิด · A = ก่อน Commissioning / Safety · B = ก่อนส่งมอบ (TOC) · C = หลังส่งมอบ"
          action={<Chip size="small" variant="outlined" label={`ข้อมูลตัวอย่าง (mock) · ณ ${AS_OF}`} sx={{ color: "text.secondary" }} />}
        >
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
                {pActive.map(({ project: p, total, byDisc }) => (
                  <Fragment key={p.code}>
                    <TableRow sx={{ bgcolor: "primary.light" }}>
                      <TableCell sx={{ ...bodySx, fontWeight: 700 }}>{p.code} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{p.name}</Box></TableCell>
                      {pCatCells(total.A, "A", p.code, undefined, p.code)}
                      {pCatCells(total.B, "B", p.code, undefined, p.code)}
                      {pCatCells(total.C, "C", p.code, undefined, p.code)}
                      {pProgressCell(total, p.code, undefined, p.code)}
                    </TableRow>
                    {byDisc.filter((x) => x.total > 0).map((x) => (
                      <TableRow key={x.discipline} hover>
                        <TableCell sx={{ ...bodySx, pl: 4, fontWeight: 600 }}>{x.discipline} <Box component="span" sx={{ fontWeight: 500, color: "text.secondary" }}>{DISCIPLINE_NAME[x.discipline]}</Box></TableCell>
                        {pCatCells(x.A, "A", p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                        {pCatCells(x.B, "B", p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                        {pCatCells(x.C, "C", p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                        {pProgressCell(x, p.code, x.discipline, `${p.code} · ${x.discipline}`)}
                      </TableRow>
                    ))}
                  </Fragment>
                ))}
                {pNotStarted.map(({ project: p }) => (
                  <TableRow key={p.code} sx={{ opacity: 0.65 }}>
                    <TableCell sx={{ ...bodySx, fontWeight: 600 }}>{p.code} <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>{p.name}</Box></TableCell>
                    <TableCell colSpan={7} align="center" sx={{ fontSize: 12, color: "text.secondary", borderLeft: 1, borderColor: "divider" }}>ยังไม่เริ่ม Punch walk</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </VCard>
      ) : null}

      <InspectionListDialog data={insp} query={inspDrill} onClose={() => setInspDrill(null)} />
      <IssueListDialog open={!!issueDrill} onClose={() => setIssueDrill(null)} title={issueDrill?.title ?? ""} rows={issueDrill?.rows ?? []} />
      <PunchListDialog open={!!punchDrill} onClose={() => setPunchDrill(null)} title={punchDrill?.title ?? ""} rows={punchDrill?.rows ?? []} />
    </Stack>
  );
}
