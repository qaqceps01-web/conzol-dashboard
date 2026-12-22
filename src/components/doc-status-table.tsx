import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import { useState, type ReactNode } from "react";
import { DOC_BUCKET_LABEL, DOC_COLUMN_HELP, type DocBucket, type DocSummary } from "@/data/metrics";
import type { ConzolDoc, Discipline } from "@/data/types";
import { DocListDialog } from "./detail";

const COLS: { key: keyof typeof DOC_COLUMN_HELP; head: ReactNode; name: string }[] = [
  { key: "total", head: "Total", name: "Total" },
  { key: "plan", head: "Plan", name: "Plan" },
  { key: "submitPlan", head: <>1st submit<br />(plan)</>, name: "1st submit (plan)" },
  { key: "submitUnplan", head: <>1st submit<br />(unplan)</>, name: "1st submit (unplan)" },
  { key: "remaining", head: "Remaining", name: "Remaining" },
  { key: "approved", head: "Approved", name: "Approved" },
  { key: "inProcess", head: "In process", name: "In process" },
  { key: "pending", head: "Pending", name: "Pending" },
  { key: "overdue", head: "Overdue", name: "Overdue" },
];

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
            {COLS.map((c) => (
              <TableCell
                key={c.key} align="right"
                sx={c.key === "pending" ? { bgcolor: `${theme.palette.warning.light} !important`, color: `${theme.palette.warning.dark} !important` }
                  : c.key === "overdue" ? { bgcolor: `${theme.palette.error.light} !important`, color: `${theme.palette.error.dark} !important` } : undefined}
              >
                <Tooltip title={DOC_COLUMN_HELP[c.key]}>
                  <Box component="span" sx={{ cursor: "help", textDecoration: "underline dotted", textUnderlineOffset: 3 }}>{c.head}</Box>
                </Tooltip>
              </TableCell>
            ))}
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
      {/* Column meanings stay visible (owner asked for an explanation of every column), not only on hover. */}
      <Box component="dl" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" }, columnGap: 3, rowGap: 0.5, m: 0, mt: 1.5, px: 1, fontSize: 12, color: "text.secondary" }}>
        {COLS.map((c) => (
          <Box key={c.key} sx={{ display: "flex", gap: 0.75 }}>
            <Box component="dt" sx={{ fontWeight: 700, color: "text.primary", whiteSpace: "nowrap" }}>{c.name}</Box>
            <Box component="dd" sx={{ m: 0 }}>= {DOC_COLUMN_HELP[c.key]}</Box>
          </Box>
        ))}
      </Box>
      <DocListDialog open={!!drill} onClose={() => setDrill(null)} projectCode={drill?.projectCode} bucket={drill?.bucket} discipline={drill?.discipline} filter={filter}
        label={filterNote ? `${drill?.bucket ? DOC_BUCKET_LABEL[drill.bucket] : "All"} · ${filterNote}` : undefined} />
    </Box>
  );
}
