// Execution · Control building blocks: result dot + label, per-company result bars, RFI-vs-plan bars, and the record list
// behind every number. Numbers come from metrics.ts; these components only lay them out.
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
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
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { INSPECTION_RESULTS, RESULT_LABEL, companyResults, inspectionRows, rfiVsPlan, type InspectionQuery } from "@/data/metrics";
import type { InspectionData, InspectionResult } from "@/data/types";
import { RESULT_TONE } from "@/app/theme/theme";

export function ResultDot({ result }: { result: InspectionResult }) {
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, whiteSpace: "nowrap" }}>
      <Box component="span" sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: RESULT_TONE[result] }} />
      {RESULT_LABEL[result]}
    </Box>
  );
}

/** Query → title of the drill-down dialog. */
export function queryTitle(q: InspectionQuery) {
  const parts = [
    q.projectCode, q.company, q.discipline, q.kind,
    q.registerStatus ? `RFI ${q.registerStatus}` : undefined, q.result ? RESULT_LABEL[q.result] : undefined,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "All records";
}

/** The list of ITP / RFI behind a number. */
export function InspectionListDialog({ data, query, onClose }: { data: InspectionData; query: InspectionQuery | null; onClose: () => void }) {
  const rows = query ? inspectionRows(data, query) : [];
  return (
    <Dialog open={!!query} onClose={onClose} maxWidth="xl" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>{query ? queryTitle(query) : ""} ({rows.length})</Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseOutlinedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <Table size="small" stickyHeader sx={{ "& .MuiTableCell-root": { px: 1 } }}>
          <TableHead>
            <TableRow sx={{ "& th": { whiteSpace: "nowrap" } }}>
              <TableCell>#</TableCell><TableCell>DOC ID</TableCell><TableCell>TITLE</TableCell><TableCell>PROJECT</TableCell>
              <TableCell>COMPANY</TableCell><TableCell>DISC</TableCell><TableCell>TYPE</TableCell><TableCell>RFI STATUS</TableCell><TableCell>INSPECTION</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={r.id} hover>
                <TableCell>{i + 1}</TableCell>
                <TableCell sx={{ color: "primary.main", fontWeight: 600, whiteSpace: "nowrap" }}>{r.id}</TableCell>
                <TableCell sx={{ minWidth: 220 }}>{r.title}</TableCell>
                <TableCell>{r.projectCode}</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{r.rawCompany}{r.rawCompany !== r.company ? ` → ${r.company}` : ""}</TableCell>
                <TableCell>{r.discipline}</TableCell>
                <TableCell>{r.kind}</TableCell>
                <TableCell>{r.kind === "RFI" ? r.registerStatus : "—"}</TableCell>
                <TableCell><ResultDot result={r.result} /></TableCell>
              </TableRow>
            ))}
            {!rows.length ? <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีรายการ</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}

/** Result bars per company: bar length = number of records, segments = results. Click a segment to open its records. */
export function ResultBars({ data, query, onOpen }: { data: InspectionData; query: InspectionQuery; onOpen: (q: InspectionQuery) => void }) {
  const rows = companyResults(data, query);
  const max = Math.max(1, ...rows.map((r) => r.results.total));
  if (!rows.length) return <Typography variant="body2" color="text.secondary">ไม่มีเอกสารในตัวกรองนี้</Typography>;
  return (
    <Stack spacing={1}>
      {rows.map((r) => (
        <Box key={r.company} sx={{ display: "grid", gridTemplateColumns: "56px minmax(0,1fr) 92px", gap: 1, alignItems: "center" }}>
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }}>{r.company}</Typography>
            <Typography variant="caption" color="text.secondary">{r.discipline}</Typography>
          </Box>
          <Box sx={{ display: "flex", height: 22, borderRadius: 1, overflow: "hidden", width: `${(r.results.total / max) * 100}%`, minWidth: 6 }}>
            {INSPECTION_RESULTS.filter((k) => r.results[k]).map((k) => (
              <SegButton key={k} k={k} n={r.results[k]} share={r.results[k] / max} label={`${r.company} · ${RESULT_LABEL[k]} ${r.results[k]}`} onClick={() => onOpen({ ...query, company: r.company, result: k })} />
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
            {r.results.notDone ? <><Box component="b" sx={{ fontSize: 13, color: "text.primary" }}>{r.results.notDone}</Box> ยังไม่ Done</> : "Done ครบ"}
          </Typography>
        </Box>
      ))}
      <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap", pt: 0.5 }}>
        {INSPECTION_RESULTS.map((k) => (
          <Typography key={k} variant="caption" color="text.secondary"><ResultDot result={k} /></Typography>
        ))}
      </Stack>
    </Stack>
  );
}

function SegButton({ k, n, share, label, onClick }: { k: InspectionResult; n: number; share: number; label: string; onClick: () => void }) {
  return (
    <Tooltip title={label}>
      <ButtonBase
        onClick={onClick} aria-label={label}
        sx={{ flexGrow: n, flexBasis: 0, minWidth: 2, bgcolor: RESULT_TONE[k], color: k === "NOTYET" || k === "ONGOING" ? "text.primary" : "#fff", fontSize: 11, fontWeight: 700, "&:hover": { filter: "brightness(0.9)" } }}
      >
        {share >= 0.05 ? n : ""}
      </ButtonBase>
    </Tooltip>
  );
}

/** RFI raised ÷ plan. Only rows that have a plan. Furthest behind first. */
export function PlanBars({ data, query, onOpen }: { data: InspectionData; query: InspectionQuery; onOpen: (q: InspectionQuery) => void }) {
  const rows = rfiVsPlan(data, query);
  if (!rows.length) return <Typography variant="body2" color="text.secondary">ไม่มีแผน RFI ในตัวกรองนี้</Typography>;
  return (
    <Stack spacing={1.25}>
      {rows.map((r) => (
        <Box key={`${r.projectCode}|${r.company}`} sx={{ display: "grid", gridTemplateColumns: "56px minmax(0,1fr) 72px", gap: 1, alignItems: "center" }}>
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }}>{r.company}</Typography>
            <Typography variant="caption" color="text.secondary">{r.projectCode}</Typography>
          </Box>
          <Tooltip title={`ส่งแล้ว ${r.actual} จากแผน ${r.plan}`}>
            <ButtonBase onClick={() => onOpen({ projectCode: r.projectCode, company: r.company, kind: "RFI" })} aria-label={`${r.company} ${r.projectCode} RFI ${r.actual} of ${r.plan}`} sx={{ display: "block", height: 20, borderRadius: 1, bgcolor: "grey.200", overflow: "hidden", textAlign: "left" }}>
              <Box sx={{ height: "100%", width: `${Math.min(100, r.pct * 100)}%`, bgcolor: "navy.main" }} />
            </ButtonBase>
          </Tooltip>
          <Box>
            <Typography sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2 }}>{Math.round(r.pct * 100)}%</Typography>
            <Typography variant="caption" color="text.secondary">{r.actual} / {r.plan}</Typography>
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
