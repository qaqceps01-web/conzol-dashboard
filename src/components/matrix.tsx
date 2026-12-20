// Execution-register matrix: project rows (expand → discipline rows), navy grouped column headers,
// every count clickable. Layout follows the "Execution Phase" draft; numbers come from metrics.ts.
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import KeyboardArrowDownOutlinedIcon from "@mui/icons-material/KeyboardArrowDownOutlined";
import KeyboardArrowRightOutlinedIcon from "@mui/icons-material/KeyboardArrowRightOutlined";
import UnfoldLessOutlinedIcon from "@mui/icons-material/UnfoldLessOutlined";
import UnfoldMoreOutlinedIcon from "@mui/icons-material/UnfoldMoreOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import { Fragment, useState, type ReactNode } from "react";
import { DISCIPLINES, DISCIPLINE_NAME, type Discipline, type Project } from "@/data/types";

export interface MatrixGroup {
  label: string;
  /** Thai hint under the group label (what the group answers). */
  hint?: string;
  cols: string[];
}
export interface MatrixScope {
  codes: string[];
  discipline?: Discipline;
  /** Row label for drill-down titles, e.g. "SKK-KK3 · CE" or "All in scope". */
  label: string;
}

const H1 = 44; // height of the group header row (sticky offset for row 2)

/** A count that opens the records behind it. 0 is shown muted and is not clickable. */
export function CountButton({ v, text, onClick, tone, title }: { v: number; text?: string; onClick: () => void; tone?: "error" | "warning"; title?: string }) {
  const theme = useTheme();
  if (!v) return <Typography variant="body2" color="text.disabled">{text ? "—" : 0}</Typography>;
  const btn = (
    <ButtonBase
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      sx={{
        fontWeight: 700, px: 0.75, py: 0.1, borderRadius: 1, fontSize: "0.95rem",
        color: tone ? theme.palette[tone].dark : "primary.main",
        bgcolor: tone ? theme.palette[tone].light : "transparent",
        textDecoration: "underline", textUnderlineOffset: 3,
        "&:hover": { bgcolor: tone ? alpha(theme.palette[tone].main, 0.2) : "primary.light" },
      }}
    >
      {text ?? v}
    </ButtonBase>
  );
  return title ? <Tooltip title={title}>{btn}</Tooltip> : btn;
}

/** Percent = number + icon + tone (the icon carries the state, not the colour alone). */
export function PctText({ pct, good = 0.9, watch = 0.75 }: { pct: number; good?: number; watch?: number }) {
  const theme = useTheme();
  const state = pct >= good ? "ok" : pct >= watch ? "watch" : "low";
  const tone = { ok: theme.palette.success.dark, watch: theme.palette.warning.dark, low: theme.palette.error.dark }[state];
  const Icon = { ok: CheckCircleOutlineIcon, watch: WarningAmberOutlinedIcon, low: ErrorOutlineIcon }[state];
  return (
    <Tooltip title={{ ok: `ตามเกณฑ์ (≥ ${good * 100}%)`, watch: "ต้องติดตาม", low: `ต่ำกว่าเกณฑ์ (< ${watch * 100}%)` }[state]}>
      <Typography variant="body2" component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: tone, fontWeight: 700, whiteSpace: "nowrap" }}>
        <Icon sx={{ fontSize: 11 }} />{Math.round(pct * 100)}%
      </Typography>
    </Tooltip>
  );
}

export function MatrixTable({ groups, projects, cells, hasData, maxHeight = "calc(100vh - 175px)", footnote }: {
  groups: MatrixGroup[];
  projects: Project[];
  /** One ReactNode per column, in group order. */
  cells: (s: MatrixScope) => ReactNode[];
  /** Hide discipline rows with no records. */
  hasData: (code: string, d: Discipline) => boolean;
  maxHeight?: number | string;
  footnote?: ReactNode;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState<string[]>([]);
  const allOpen = projects.length > 0 && open.length === projects.length;
  const firstCol = new Set<number>();
  let k = 0;
  for (const g of groups) { firstCol.add(k); k += g.cols.length; }
  const groupBorder = `1px solid ${alpha("#fff", 0.22)}`;
  const bodyBorder = (i: number) => (firstCol.has(i) ? { borderLeft: `1px solid ${theme.palette.divider}` } : {});

  const row = (s: MatrixScope, kind: "project" | "disc" | "total", lead: ReactNode, key: string, onClick?: () => void) => (
    <TableRow
      key={key}
      hover={kind !== "total"}
      onClick={onClick}
      sx={{
        cursor: onClick ? "pointer" : undefined,
        bgcolor: kind === "disc" ? "grey.50" : undefined,
        "& td": kind === "total" ? { borderTop: 2, borderColor: "divider", fontWeight: 700, bgcolor: "grey.50", position: "sticky", bottom: 0 } : undefined,
      }}
    >
      <TableCell sx={{ pl: kind === "disc" ? 6 : 1, minWidth: 140, position: "sticky", left: 0, bgcolor: kind === "project" ? "background.paper" : "grey.50", zIndex: 1 }}>{lead}</TableCell>
      {cells(s).map((c, i) => (
        <TableCell key={i} align="center" sx={{ px: 0.75, ...bodyBorder(i) }}>{c}</TableCell>
      ))}
    </TableRow>
  );

  return (
    <Box>
      <Box sx={{ overflow: "auto", maxHeight, border: 1, borderColor: "divider", borderRadius: 2 }}>
        <Table size="small" stickyHeader sx={{ minWidth: 532 }}>
          <TableHead>
            <TableRow sx={{ "& th": { bgcolor: "navy.dark", color: "common.white", height: H1, py: 0.5, borderBottom: groupBorder } }}>
              <TableCell rowSpan={2} sx={{ left: 0, zIndex: 4, minWidth: 140, pl: 1, verticalAlign: "bottom" }}>
                <Stack direction="row" alignItems="center" spacing={0.5}>
                  <Tooltip title={allOpen ? "Collapse all" : "Expand all disciplines"}>
                    <IconButton size="small" sx={{ color: "inherit" }} onClick={() => setOpen(allOpen ? [] : projects.map((p) => p.code))} aria-label={allOpen ? "Collapse all" : "Expand all"}>
                      {allOpen ? <UnfoldLessOutlinedIcon fontSize="small" /> : <UnfoldMoreOutlinedIcon fontSize="small" />}
                    </IconButton>
                  </Tooltip>
                  <span>Project</span>
                </Stack>
              </TableCell>
              {groups.map((g) => (
                <TableCell key={g.label} colSpan={g.cols.length} align="center" sx={{ borderLeft: groupBorder, lineHeight: 1.25 }}>
                  <Box sx={{ fontWeight: 700, letterSpacing: 0.4 }}>{g.label}</Box>
                  {g.hint ? <Box sx={{ fontWeight: 400, fontSize: 7.5, opacity: 0.75 }}>{g.hint}</Box> : null}
                </TableCell>
              ))}
            </TableRow>
            <TableRow sx={{ "& th": { bgcolor: "navy.main", color: "common.white", top: H1, fontSize: 8.5, py: 0.75, px: 1 } }}>
              {groups.flatMap((g, gi) =>
                g.cols.map((c, ci) => (
                  <TableCell key={`${gi}-${ci}`} align="center" sx={{ borderLeft: ci === 0 ? groupBorder : undefined }}>{c}</TableCell>
                )),
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {projects.map((p) => {
              const isOpen = open.includes(p.code);
              const flip = () => setOpen((o) => (o.includes(p.code) ? o.filter((x) => x !== p.code) : [...o, p.code]));
              const discs = DISCIPLINES.filter((d) => hasData(p.code, d));
              return (
                <Fragment key={p.code}>
                  {row(
                    { codes: [p.code], label: p.code },
                    "project",
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      {isOpen ? <KeyboardArrowDownOutlinedIcon fontSize="small" color="action" /> : <KeyboardArrowRightOutlinedIcon fontSize="small" color="action" />}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle2" sx={{ lineHeight: 1.3 }}>{p.code}</Typography>
                        <Typography variant="caption" color="text.secondary" noWrap component="div" sx={{ maxWidth: 133, lineHeight: 1.3 }}>
                          {p.name}
                        </Typography>
                      </Box>
                    </Stack>,
                    p.code,
                    flip,
                  )}
                  {isOpen
                    ? discs.map((d) =>
                        row(
                          { codes: [p.code], discipline: d, label: `${p.code} · ${d}` },
                          "disc",
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{d} <Typography component="span" variant="caption" color="text.secondary">{DISCIPLINE_NAME[d]}</Typography></Typography>,
                          `${p.code}-${d}`,
                        ),
                      )
                    : null}
                </Fragment>
              );
            })}
            {projects.length > 1
              ? row({ codes: projects.map((p) => p.code), label: "All in scope" }, "total", <Typography variant="subtitle2">TOTAL · {projects.length} projects</Typography>, "total")
              : null}
          </TableBody>
        </Table>
      </Box>
      {footnote ? <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 1 }}>{footnote}</Typography> : null}
    </Box>
  );
}
