// Drill-down of every punch count (Overview, Execution): only the fields read from the punch document
// (owner, Dec 2026: doc ID, discipline, description, required complete date) plus Open / Closed.
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import Box from "@mui/material/Box";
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
import { useEffect, useState } from "react";
import { INSPECTION_DISCS, fmtDate, punchOverdueDays, punchStatus, type InspectionDisc, type PunchStatus } from "@/data/metrics";
import type { PunchItem } from "@/data/types";
import { PillTabs } from "./vp-ui";

type DiscFilter = "ALL" | InspectionDisc;
type StatusFilter = "ALL" | PunchStatus;

/** `title` names what was clicked; the discipline and status filters narrow `rows` inside the dialog. */
export function PunchDialog({ open, onClose, title, rows }: { open: boolean; onClose: () => void; title: string; rows: PunchItem[] }) {
  const [disc, setDisc] = useState<DiscFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  useEffect(() => { if (open) { setDisc("ALL"); setStatus("ALL"); } }, [open, title]);

  const okDisc = (p: PunchItem, d: DiscFilter) => d === "ALL" || p.discipline === d;
  const okStatus = (p: PunchItem, s: StatusFilter) => s === "ALL" || punchStatus(p) === s;
  const shown = rows.filter((p) => okDisc(p, disc) && okStatus(p, status));
  // Each filter shows how many rows it would leave, given the other filter.
  const discItems = (["ALL", ...INSPECTION_DISCS] as DiscFilter[]).map((d) => ({ value: d, label: d === "ALL" ? "All" : d, count: rows.filter((p) => okDisc(p, d) && okStatus(p, status)).length }));
  const statusItems = (["ALL", "Open", "Closed"] as StatusFilter[]).map((s) => ({ value: s, label: s === "ALL" ? "All" : s, count: rows.filter((p) => okDisc(p, disc) && okStatus(p, s)).length }));

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>
          {title} ({shown.length})
          <Typography variant="body2" color="text.secondary" component="div">ข้อมูลตัวอย่าง (ยังไม่เชื่อมทะเบียน Punchlist)</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseOutlinedIcon /></IconButton>
      </DialogTitle>
      <Stack direction="row" spacing={2} useFlexGap sx={{ px: 3, pb: 1.5, flexWrap: "wrap", alignItems: "center" }}>
        <Stack direction="row" spacing={0.75} alignItems="center">
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary" }}>DISC</Typography>
          <PillTabs label="Discipline" value={disc} onChange={setDisc} items={discItems} />
        </Stack>
        <Stack direction="row" spacing={0.75} alignItems="center">
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary" }}>STATUS</Typography>
          <PillTabs label="Status" value={status} onChange={setStatus} items={statusItems} />
        </Stack>
      </Stack>
      <DialogContent dividers sx={{ p: 0 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow sx={{ "& th": { whiteSpace: "nowrap" } }}>
              <TableCell>#</TableCell><TableCell>DOC ID</TableCell><TableCell>DISC</TableCell><TableCell>DESCRIPTION</TableCell>
              <TableCell>REQUIRED COMPLETE DATE</TableCell><TableCell>STATUS</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map((p, i) => {
              const late = punchOverdueDays(p);
              return (
                <TableRow key={p.id} hover>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell sx={{ color: "primary.main", fontWeight: 600, whiteSpace: "nowrap" }}>{p.id}</TableCell>
                  <TableCell>{p.discipline}</TableCell>
                  <TableCell sx={{ minWidth: 154 }}>{p.description}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap", ...(late ? { color: "error.dark", fontWeight: 600 } : {}) }}>
                    {fmtDate(p.dueDate)}{late ? ` · OD ${late} d` : ""}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: p.closed ? "success.dark" : "warning.dark" }}>{punchStatus(p)}</TableCell>
                </TableRow>
              );
            })}
            {!shown.length ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: "text.secondary" }}>ไม่มีรายการ Punchlist ในตัวกรองนี้</TableCell></TableRow> : null}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}
