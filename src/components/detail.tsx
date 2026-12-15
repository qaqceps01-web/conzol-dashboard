import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { Fragment } from "react";
import { DOC_BUCKET_LABEL, docBucket, fmtRegisterDate, isIssueOverdue, issueOverdueDays, overdueDays, type DocBucket } from "@/data/metrics";
import { DOCS, ISSUES, REWORK } from "@/data/seed";
import { DISCIPLINE_NAME, type ConzolDoc, type Discipline, type Issue } from "@/data/types";
import { IssueStatusChip, TypeChip } from "./ui";

/** ConZol drill-down: the document list behind a number (e.g. "Overdue (4)"). */
export function DocListDialog({ open, onClose, projectCode, bucket, discipline, filter, label }: {
  open: boolean; onClose: () => void; projectCode?: string; bucket?: DocBucket; discipline?: Discipline;
  /** Extra condition (e.g. late drawings); `label` names it in the title. */
  filter?: (d: ConzolDoc) => boolean; label?: string;
}) {
  const rows = DOCS.filter((d) => (!projectCode || d.projectCode === projectCode) && (!bucket || docBucket(d) === bucket) && (!discipline || d.discipline === discipline) && (!filter || filter(d))).sort(
    (a, b) => overdueDays(b) - overdueDays(a),
  );
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xl" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>
          {projectCode ?? "All projects"}{discipline ? ` · ${discipline}` : ""} / {label ?? (bucket ? DOC_BUCKET_LABEL[bucket] : "All")} ({rows.length})
        </Box>
        <IconButton onClick={onClose} aria-label="Close"><CloseOutlinedIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <RegisterTable
          rows={rows.map((d) => ({
            docId: d.docId, rev: d.rev, title: d.title, docType: d.docType, discipline: d.discipline, company: d.company, wbs: d.wbs,
            planDate: d.planDate, submitDate: d.submitDate, dueDate: d.dueDate,
            overdue: docBucket(d) === "overdue" ? overdueDays(d) : 0, returnDate: d.returnDate, returnStatus: d.returnCode,
          }))}
        />
      </DialogContent>
    </Dialog>
  );
}

export interface RegisterRow {
  docId: string; rev?: string; title: string; docType: string; discipline: string; company?: string; wbs?: string;
  planDate?: string; submitDate?: string; dueDate?: string; overdue: number; returnDate?: string; returnStatus?: string;
}

/** The ConZol register table: the same columns, in the same order, for documents and for NCR/CAR/changes. */
export function RegisterTable({ rows, onRowClick }: { rows: RegisterRow[]; onRowClick?: (docId: string) => void }) {
  const nowrap = { whiteSpace: "nowrap" } as const;
  return (
    <Table size="small" stickyHeader sx={{ "& .MuiTableCell-root": { px: 1 } }}>
      <TableHead>
        <TableRow sx={{ "& th": { whiteSpace: "nowrap" } }}>
          <TableCell>#</TableCell><TableCell>DOC ID</TableCell><TableCell>REV</TableCell><TableCell>TITLE</TableCell>
          <TableCell>DOCTYPE</TableCell><TableCell>DISC</TableCell><TableCell>COMPANY</TableCell><TableCell>WBS</TableCell>
          <TableCell>PLAN DATE</TableCell><TableCell>SUBMITTED DATE</TableCell><TableCell>DUE DATE</TableCell><TableCell align="right">OVERDUE (DAYS)</TableCell>
          <TableCell>RETURN DATE</TableCell><TableCell>RETURN STATUS</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.slice(0, 300).map((r, i) => (
          <TableRow key={r.docId} hover onClick={onRowClick ? () => onRowClick(r.docId) : undefined} sx={onRowClick ? { cursor: "pointer" } : undefined}>
            <TableCell>{i + 1}</TableCell>
            <TableCell sx={{ color: "primary.main", fontWeight: 600, whiteSpace: "nowrap", textDecoration: onRowClick ? "underline" : "none" }}>{r.docId}</TableCell>
            <TableCell>{r.rev}</TableCell>
            <TableCell sx={{ minWidth: 220 }}>{r.title}</TableCell>
            <TableCell>{r.docType}</TableCell>
            <TableCell>{r.discipline}</TableCell>
            <TableCell>{r.company}</TableCell>
            <TableCell>{r.wbs}</TableCell>
            <TableCell sx={nowrap}>{fmtRegisterDate(r.planDate)}</TableCell>
            <TableCell sx={nowrap}>{fmtRegisterDate(r.submitDate)}</TableCell>
            <TableCell sx={nowrap}>{fmtRegisterDate(r.dueDate)}</TableCell>
            <TableCell align="right" sx={{ color: "error.dark", fontWeight: 600 }}>{r.overdue || ""}</TableCell>
            <TableCell sx={nowrap}>{fmtRegisterDate(r.returnDate)}</TableCell>
            <TableCell>{r.returnStatus}</TableCell>
          </TableRow>
        ))}
        {rows.length === 0 ? (
          <TableRow><TableCell colSpan={14} align="center" sx={{ py: 3, color: "text.secondary" }}>ไม่มีเอกสารในสถานะนี้</TableCell></TableRow>
        ) : null}
      </TableBody>
    </Table>
  );
}

const FIELD = (label: string, value: React.ReactNode) => (
  <Fragment key={label}>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
    <Typography variant="body2" sx={{ fontWeight: 500 }}>{value}</Typography>
  </Fragment>
);

/** Issue detail = the same fields as the register row, its dates, linked records and the PDF. */
export function IssueDrawer({ issue, onClose }: { issue: Issue | null; onClose: () => void }) {
  const linked = issue?.linkedTo ? ISSUES.find((x) => x.id === issue.linkedTo) : undefined;
  const children = issue ? ISSUES.filter((x) => x.linkedTo === issue.id) : [];
  const rework = issue ? REWORK.filter((r) => r.ncrRef === issue.id) : [];
  return (
    <Drawer anchor="right" open={!!issue} onClose={onClose} sx={{ zIndex: (t) => t.zIndex.modal + 1 }} PaperProps={{ sx: { width: { xs: "100%", sm: 480 } } }}>
      {issue ? (
        <Box sx={{ p: 2.5 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <TypeChip type={issue.type} />
            <IssueStatusChip status={issue.status} overdue={isIssueOverdue(issue)} />
            <Box sx={{ flex: 1 }} />
            <IconButton onClick={onClose} aria-label="Close"><CloseOutlinedIcon /></IconButton>
          </Stack>
          <Typography variant="h5" sx={{ mt: 1.5 }}>{issue.title}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ wordBreak: "break-all" }}>{issue.id}</Typography>

          <Box sx={{ display: "grid", gridTemplateColumns: "140px 1fr", rowGap: 1, columnGap: 2, mt: 2 }}>
            {FIELD("DOC ID", issue.id)}
            {FIELD("REV", issue.rev)}
            {FIELD("TITLE", issue.title)}
            {FIELD("DOCTYPE", issue.type)}
            {FIELD("DISC", `${issue.discipline} · ${DISCIPLINE_NAME[issue.discipline]}`)}
            {FIELD("COMPANY", issue.company)}
            {FIELD("WBS", issue.wbs)}
            {FIELD("PLAN DATE", "")}
            {FIELD("SUBMITTED DATE", fmtRegisterDate(issue.raisedDate))}
            {FIELD("DUE DATE", fmtRegisterDate(issue.dueDate))}
            {FIELD("OVERDUE (DAYS)", issueOverdueDays(issue) || "")}
            {FIELD("RETURN DATE", fmtRegisterDate(issue.closedDate))}
            {FIELD("RETURN STATUS", "")}
          </Box>

          {linked || children.length || rework.length ? <Divider sx={{ my: 2 }} /> : null}
          {linked ? (
            <Typography variant="body2">Created from: <b>{linked.type}</b> {linked.id}</Typography>
          ) : null}
          {children.map((c) => (
            <Typography key={c.id} variant="body2">Resulted in: <b>{c.type}</b> {c.id}</Typography>
          ))}
          {rework.map((r) => (
            <Typography key={r.id} variant="body2">Rework {r.id}: {r.manHours} man-hours · {r.costMB.toFixed(2)} MB</Typography>
          ))}

          <Button variant="outlined" startIcon={<OpenInNewOutlinedIcon />} sx={{ mt: 3 }} fullWidth onClick={() => alert(`Open in ConZol (mock):\n${issue.pdf}`)}>
            Open PDF in ConZol
          </Button>
        </Box>
      ) : null}
    </Drawer>
  );
}
