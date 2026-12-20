import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import { CHART_SERIES } from "@/app/theme/theme";
import type { CostSource, Rag } from "@/data/metrics";
import { AS_OF } from "@/data/seed";
import type { IssueStatus } from "@/data/types";

/** Fixed colour per document type — matches the FCR/DCR/ECN/VO infographic (blue/green/orange/purple). */
export const TYPE_COLOR: Record<CostSource, string> = {
  FCR: CHART_SERIES[0],
  DCR: CHART_SERIES[2],
  ECN: CHART_SERIES[1],
  VO: CHART_SERIES[3],
  NCR: CHART_SERIES[4],
  CAR: CHART_SERIES[7],
  Rework: CHART_SERIES[6],
};

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "flex-end" }} justifyContent="space-between" spacing={2} sx={{ mb: 3 }}>
      <Stack spacing={0.5}>
        <Typography variant="h3">{title}</Typography>
        {subtitle ? <Typography color="text.secondary">{subtitle}</Typography> : null}
      </Stack>
      <Stack direction="row" spacing={1} alignItems="center" useFlexGap sx={{ flexWrap: "wrap" }}>
        {actions}
        <Chip size="small" variant="outlined" label={`Mock data · as of ${AS_OF}`} sx={{ color: "text.secondary" }} />
      </Stack>
    </Stack>
  );
}

export function Panel({ title, subtitle, action, children, pad = 2.5 }: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; pad?: number }) {
  return (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column", minWidth: 0 }}>
      {title ? (
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1} sx={{ px: pad, pt: pad }}>
          <Box>
            <Typography variant="h5">{title}</Typography>
            {subtitle ? <Typography variant="caption" color="text.secondary">{subtitle}</Typography> : null}
          </Box>
          {action}
        </Stack>
      ) : null}
      <Box sx={{ p: pad, pt: title ? 1.5 : pad, flex: 1, minWidth: 0 }}>{children}</Box>
    </Card>
  );
}

export function KpiCard({ label, value, unit, sub, tone = "muted", to, icon }: {
  label: string; value: string; unit?: string; sub?: string; tone?: "success" | "error" | "warning" | "muted"; to?: string; icon?: ReactNode;
}) {
  const theme = useTheme();
  const subColor = tone === "muted" ? theme.palette.text.secondary : theme.palette[tone].dark;
  const body = (
    <Box sx={{ p: 2.5 }}>
      <Stack direction="row" spacing={1} alignItems="center">
        {icon ? <Box sx={{ display: "inline-flex", color: "primary.main", bgcolor: "primary.light", borderRadius: 2, p: 0.75 }}>{icon}</Box> : null}
        <Typography variant="overline" color="text.secondary">{label}</Typography>
      </Stack>
      <Stack direction="row" spacing={0.75} alignItems="baseline" sx={{ mt: 1 }}>
        <Typography variant="metric">{value}</Typography>
        {unit ? <Typography color="text.secondary">{unit}</Typography> : null}
      </Stack>
      <Typography variant="body2" sx={{ color: subColor, mt: 0.5, minHeight: 15 }}>{sub ?? ""}</Typography>
    </Box>
  );
  return (
    <Card sx={{ height: "100%" }}>
      {to ? <CardActionArea component={RouterLink} to={to} sx={{ height: "100%" }}>{body}</CardActionArea> : body}
    </Card>
  );
}

const RAG_META: Record<Rag, { label: string; icon: typeof CheckCircleOutlineIcon; key: "success" | "warning" | "error" }> = {
  green: { label: "On track", icon: CheckCircleOutlineIcon, key: "success" },
  amber: { label: "Watch", icon: WarningAmberOutlinedIcon, key: "warning" },
  red: { label: "Act now", icon: ErrorOutlineIcon, key: "error" },
};

/** Status = icon + letter/label + tone (never colour alone). */
export function RagChip({ rag, label, tip }: { rag: Rag; label?: string; tip?: string }) {
  const theme = useTheme();
  const m = RAG_META[rag];
  const Icon = m.icon;
  const chip = (
    <Chip
      size="small"
      icon={<Icon style={{ fontSize: 10.5, color: theme.palette[m.key].dark }} />}
      label={label ?? m.label}
      sx={{ bgcolor: theme.palette[m.key].light, color: theme.palette[m.key].dark, height: 17 }}
    />
  );
  return tip ? <Tooltip title={tip}>{chip}</Tooltip> : chip;
}

export function TypeChip({ type }: { type: CostSource }) {
  const c = TYPE_COLOR[type];
  return (
    <Chip
      size="small"
      label={type}
      sx={{ height: 15, bgcolor: `${c}1A`, color: c, border: `1px solid ${c}55`, fontWeight: 700, letterSpacing: 0.3 }}
    />
  );
}

export function IssueStatusChip({ status, overdue }: { status: IssueStatus; overdue?: boolean }) {
  const theme = useTheme();
  const map: Record<IssueStatus, { bg: string; fg: string }> = {
    Open: { bg: theme.palette.info.light, fg: theme.palette.info.dark },
    "In review": { bg: theme.palette.warning.light, fg: theme.palette.warning.dark },
    Approved: { bg: theme.palette.primary.light, fg: theme.palette.primary.main },
    Closed: { bg: theme.palette.success.light, fg: theme.palette.success.dark },
    Rejected: { bg: theme.palette.grey[100], fg: theme.palette.text.secondary },
  };
  const m = overdue ? { bg: theme.palette.error.light, fg: theme.palette.error.dark } : map[status];
  return <Chip size="small" label={overdue ? `${status} · overdue` : status} sx={{ height: 15, bgcolor: m.bg, color: m.fg }} />;
}

/** Thin labelled progress bar with an optional plan marker. */
export function ProgressBar({ actual, plan, width = 84 }: { actual: number; plan?: number; width?: number }) {
  return (
    <Box sx={{ position: "relative", width, height: 6, bgcolor: "grey.200", borderRadius: 999 }}>
      <Box sx={{ position: "absolute", inset: 0, width: `${Math.min(100, actual)}%`, bgcolor: "navy.main", borderRadius: 999 }} />
      {plan !== undefined ? (
        <Box sx={{ position: "absolute", top: -3, bottom: -3, left: `calc(${Math.min(100, plan)}% - 1px)`, width: 2, bgcolor: "error.main" }} />
      ) : null}
    </Box>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap", mt: 1 }}>
      {items.map((i) => (
        <Stack key={i.label} direction="row" spacing={0.75} alignItems="center">
          <Box sx={{ width: 10, height: i.dashed ? 0 : 10, borderRadius: 0.5, bgcolor: i.dashed ? "transparent" : i.color, borderTop: i.dashed ? `2px dashed ${i.color}` : undefined }} />
          <Typography variant="caption" color="text.secondary">{i.label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
