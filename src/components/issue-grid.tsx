import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import { useState } from "react";
import { issueOverdueDays } from "@/data/metrics";
import type { Issue } from "@/data/types";
import { IssueDrawer, RegisterTable } from "./detail";

/** NCR/CAR/change list in the ConZol register layout; a row opens the IssueDrawer. */
export function IssueGrid({ rows, height }: { rows: Issue[]; height?: number; hideProject?: boolean }) {
  const [sel, setSel] = useState<Issue | null>(null);
  const sorted = [...rows].sort((a, b) => issueOverdueDays(b) - issueOverdueDays(a) || b.raisedDate.localeCompare(a.raisedDate));
  return (
    <>
      <Box sx={{ overflow: "auto", maxHeight: height }}>
        <RegisterTable
          onRowClick={(id) => setSel(rows.find((r) => r.id === id) ?? null)}
          rows={sorted.map((i) => ({
            docId: i.id, rev: i.rev, title: i.title, docType: i.type, discipline: i.discipline, company: i.company, wbs: i.wbs,
            submitDate: i.raisedDate, dueDate: i.dueDate, overdue: issueOverdueDays(i), returnDate: i.closedDate,
          }))}
        />
      </Box>
      <IssueDrawer issue={sel} onClose={() => setSel(null)} />
    </>
  );
}

/** Drill-down behind an issue count (e.g. "NCR overdue (3)"): the issue list, rows open the IssueDrawer. */
export function IssueListDialog({ open, onClose, title, rows }: { open: boolean; onClose: () => void; title: string; rows: Issue[] }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xl" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>{title} ({rows.length})</Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseOutlinedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <IssueGrid rows={rows} />
      </DialogContent>
    </Dialog>
  );
}
