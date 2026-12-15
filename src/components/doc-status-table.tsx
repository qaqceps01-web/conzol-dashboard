import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { DOC_BUCKET_LABEL, type DocBucket, type DocSummary } from "@/data/metrics";
import type { ConzolDoc, Discipline } from "@/data/types";
import { DocListDialog } from "./detail";

export interface DocRow {
  key: string;
  label: string;
  sub?: string;
  projectCode?: string;
  discipline?: Discipline;
  summary: DocSummary;
}

/** The "all projects" ConZol status table (replaces clicking project by project). Every number drills down. */
export function DocStatusTable({ rows, total, filter, filterNote }: {
  rows: DocRow[]; total?: DocSummary;
  /** Same condition the summaries were built with, so the drill-down list matches the numbers. */
  filter?: (d: ConzolDoc) => boolean; filterNote?: string;
}) {
  const theme = useTheme();
  const [drill, setDrill] = useState<{ projectCode?: string; discipline?: Discipline; bucket?: DocBucket } | null>(null);
  const Num = ({ v, row, bucket, tone }: { v: number; row?: DocRow; bucket: DocBucket; tone?: "warning" | "error" }) => (
    <TableCell align="right" sx={{ bgcolor: tone && v > 0 ? theme.palette[tone].light : undefined }}>
      {v > 0 ? (
        <ButtonBase
          onClick={() => setDrill({ projectCode: row?.projectCode, discipline: row?.discipline, bucket })}
          sx={{ fontWeight: 700, color: tone ? theme.palette[tone].dark : "primary.main", textDecoration: "underline", textUnderlineOffset: 3, px: 0.5, borderRadius: 1 }}
        >
          {v}
        </ButtonBase>
      ) : (
        <Typography variant="body2" color="text.disabled">0</Typography>
      )}
    </TableCell>
  );
  const cells = (s: DocSummary, row?: DocRow) => (
    <>
      <TableCell align="right" sx={{ fontWeight: 700 }}>{s.total}</TableCell>
      <Num v={s.plan} row={row} bucket="plan" />
      <TableCell align="right">{s.submitPlan}</TableCell>
      <TableCell align="right">{s.submitUnplan}</TableCell>
      <Num v={s.remaining} row={row} bucket="remaining" />
      <Num v={s.approved} row={row} bucket="approved" />
      <Num v={s.inProcess} row={row} bucket="inProcess" />
      <Num v={s.pending} row={row} bucket="pending" tone="warning" />
      <Num v={s.overdue} row={row} bucket="overdue" tone="error" />
    </>
  );
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Project / Discipline</TableCell>
            <TableCell align="right">Total</TableCell>
            <TableCell align="right">Plan</TableCell>
            <TableCell align="right">1st submit<br />(plan)</TableCell>
            <TableCell align="right">1st submit<br />(unplan)</TableCell>
            <TableCell align="right">Remaining</TableCell>
            <TableCell align="right">Approved</TableCell>
            <TableCell align="right">In process</TableCell>
            <TableCell align="right" sx={{ bgcolor: `${theme.palette.warning.light} !important`, color: `${theme.palette.warning.dark} !important` }}>Pending</TableCell>
            <TableCell align="right" sx={{ bgcolor: `${theme.palette.error.light} !important`, color: `${theme.palette.error.dark} !important` }}>Overdue</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key} hover>
              <TableCell>
                <Typography variant="subtitle2">{r.label}</Typography>
                {r.sub ? <Typography variant="caption" color="text.secondary">{r.sub}</Typography> : null}
              </TableCell>
              {cells(r.summary, r)}
            </TableRow>
          ))}
          {total ? (
            <TableRow sx={{ "& td": { borderTop: 2, borderColor: "divider", fontWeight: 700 } }}>
              <TableCell><Typography variant="subtitle2">TOTAL</Typography></TableCell>
              {cells(total, rows[0]?.projectCode && rows.every((r) => r.projectCode === rows[0]!.projectCode) ? { ...rows[0], discipline: undefined } : undefined)}
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      <DocListDialog open={!!drill} onClose={() => setDrill(null)} projectCode={drill?.projectCode} bucket={drill?.bucket} discipline={drill?.discipline} filter={filter}
        label={filterNote ? `${drill?.bucket ? DOC_BUCKET_LABEL[drill.bucket] : "All"} · ${filterNote}` : undefined} />
    </Box>
  );
}
