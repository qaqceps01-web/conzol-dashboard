// VP overview primitives (Halden-style structure, EPS navy). Used by src/pages/overview.tsx only.
// Status always = icon + label + tone. Numbers come from metrics.ts; these components only lay them out.
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ReactNode } from "react";

export const RADIUS = "11px";

/** Small neutral count next to a card title ("Projects 12"). */
export function CountPill({ n, dark }: { n: number | string; dark?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        px: 1, py: 0.125, borderRadius: 999, fontSize: 8.5, fontWeight: 600, lineHeight: "14px",
        bgcolor: dark ? alpha("#fff", 0.1) : "grey.100", color: dark ? alpha("#fff", 0.75) : "text.secondary",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {n}
    </Box>
  );
}

/** White card with a 11px radius, a hairline border, a title row (title · count · action) and a Thai hint line. */
export function VCard({ title, count, hint, action, children, pad = 2.5, sx }: {
  title: string; count?: number | string; hint?: ReactNode; action?: ReactNode; children: ReactNode; pad?: number; sx?: SxProps<Theme>;
}) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: RADIUS, height: "100%", display: "flex", flexDirection: "column", minWidth: 0, ...sx }}
    >
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ sm: "flex-start" }} sx={{ px: pad, pt: pad - 0.5, pb: 1.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography component="h2" sx={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.4 }}>{title}</Typography>
            {count !== undefined ? <CountPill n={count} /> : null}
          </Stack>
          {hint ? <Typography variant="body2" color="text.secondary" component="div" sx={{ mt: 0.25 }}>{hint}</Typography> : null}
        </Box>
        {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
      </Stack>
      <Box sx={{ px: pad, pb: pad, flex: 1, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

/** Segmented pill tabs with counts ("All 12 · Critical 2 · …"). Keyboard: Tab to focus, Enter/Space to pick. */
export function PillTabs<T extends string>({ value, onChange, items, dark, label }: {
  value: T; onChange: (v: T) => void; label: string; dark?: boolean;
  items: { value: T; label: string; count?: number; icon?: ReactNode }[];
}) {
  // Bordered segmented control, so it reads as something to click (owner's reference).
  const line = dark ? alpha("#fff", 0.3) : "grey.300";
  return (
    <Box role="tablist" aria-label={label} sx={{ display: "inline-flex", flexWrap: "wrap", border: 1, borderColor: line, borderRadius: 1, overflow: "hidden", bgcolor: dark ? "transparent" : "background.paper" }}>
      {items.map((it, i) => {
        const on = it.value === value;
        return (
          <ButtonBase
            key={it.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.value)}
            sx={{
              px: 2.25, py: 1, fontSize: 11, fontWeight: on ? 700 : 600, gap: 0.75, whiteSpace: "nowrap",
              borderLeft: i ? 1 : 0, borderColor: line,
              color: dark ? (on ? "#fff" : alpha("#fff", 0.65)) : on ? "primary.main" : "text.secondary",
              bgcolor: on ? (dark ? alpha("#fff", 0.16) : "primary.light") : "transparent",
              transition: "background-color 160ms cubic-bezier(0.16,1,0.3,1), color 160ms",
              "&:hover": { color: dark ? "#fff" : on ? "primary.main" : "text.primary", bgcolor: on ? undefined : dark ? alpha("#fff", 0.08) : "grey.100" },
              "&.Mui-focusVisible": { outline: "2px solid", outlineColor: dark ? alpha("#fff", 0.7) : "primary.main", outlineOffset: -2 },
            }}
          >
            {it.icon}
            {it.label}
            {it.count !== undefined ? (
              <Box component="span" sx={{ fontWeight: 500, color: dark ? alpha("#fff", 0.55) : "text.secondary", fontVariantNumeric: "tabular-nums" }}>{it.count}</Box>
            ) : null}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** Signed change with direction icon; tone = direction × whether up is good. */
export function DeltaPill({ value, unit, upIsGood = true, suffix, dark }: { value: number; unit: string; upIsGood?: boolean; suffix?: string; dark?: boolean }) {
  const theme = useTheme();
  const flat = Math.abs(value) < 0.05;
  const good = flat ? null : value > 0 === upIsGood;
  const Icon = flat ? RemoveRoundedIcon : value > 0 ? ArrowUpwardRoundedIcon : ArrowDownwardRoundedIcon;
  const fg = good === null ? (dark ? alpha("#fff", 0.75) : theme.palette.text.secondary) : good ? (dark ? "#7EE2A8" : theme.palette.success.dark) : dark ? "#FFA4A4" : theme.palette.error.dark;
  const bg = good === null ? (dark ? alpha("#fff", 0.08) : theme.palette.grey[100]) : good ? (dark ? alpha("#16A34A", 0.22) : theme.palette.success.light) : dark ? alpha("#DC2626", 0.25) : theme.palette.error.light;
  return (
    <Stack direction="row" spacing={0.5} alignItems="center" component="span" sx={{ display: "inline-flex", px: 1, py: 0.25, borderRadius: 999, bgcolor: bg, color: fg, fontSize: 9.5, fontWeight: 600, whiteSpace: "nowrap" }}>
      <Icon sx={{ fontSize: 10.5 }} />
      <span>{flat ? "0" : `${value > 0 ? "+" : "−"}${Math.abs(value).toFixed(1)}`} {unit}</span>
      {suffix ? <Box component="span" sx={{ fontWeight: 400, opacity: 0.85 }}>{suffix}</Box> : null}
    </Stack>
  );
}

export interface Part { key: string; label: string; value: number; color: string; ink: "light" | "dark" }

/**
 * One whole split into parts. Tall (20px) prints each share inside its block when it fits; thin (6px) prints nothing.
 * 2px surface gap between blocks; every block has a hover/focus tooltip with name, count and share.
 */
export function SegmentedBar({ parts, tall, onPart, label }: { parts: Part[]; tall?: boolean; onPart?: (key: string) => void; label: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const shown = parts.filter((p) => p.value > 0);
  if (!onPart) {
    // Read-only bar (e.g. inside a clickable row): plain boxes, no nested buttons.
    return (
      <Box role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`} sx={{ display: "flex", gap: "2px", height: tall ? 28 : 8, width: "100%" }}>
        {total ? parts.filter((p) => p.value > 0).map((p) => (
          <Tooltip key={p.key} title={`${p.label} · ${p.value.toLocaleString()} (${Math.round((p.value / total) * 100)}%)`}>
            <Box sx={{ flexGrow: p.value, flexBasis: 0, minWidth: 2, bgcolor: p.color, borderRadius: tall ? "3px" : "699px" }} />
          </Tooltip>
        )) : <Box sx={{ flex: 1, borderRadius: 999, bgcolor: "grey.100" }} />}
      </Box>
    );
  }
  if (!total) return <Box sx={{ height: tall ? 28 : 8, borderRadius: tall ? 1 : 999, bgcolor: "grey.100" }} aria-label={`${label}: no documents`} />;
  return (
    <Box role="group" aria-label={label} sx={{ display: "flex", gap: "2px", height: tall ? 28 : 8, width: "100%" }}>
      {shown.map((p, i) => {
        const share = p.value / total;
        const fits = tall && share >= 0.075;
        const r = tall ? "3px" : "699px";
        return (
          <Tooltip key={p.key} title={`${p.label} · ${p.value.toLocaleString()} (${Math.round(share * 100)}%)`}>
            <ButtonBase
              disabled={!onPart}
              onClick={(e) => { e.stopPropagation(); onPart?.(p.key); }}
              aria-label={`${p.label} ${p.value} (${Math.round(share * 100)}%)`}
              sx={{
                flexGrow: p.value, flexBasis: 0, minWidth: 2, bgcolor: p.color, justifyContent: "flex-start", pl: fits ? 1 : 0,
                borderRadius: tall ? r : i === 0 && shown.length === 1 ? r : i === 0 ? `${r} 0 0 ${r}` : i === shown.length - 1 ? `0 ${r} ${r} 0` : 0,
                color: p.ink === "light" ? "#fff" : "#18212F", fontSize: 8.5, fontWeight: 600, fontVariantNumeric: "tabular-nums",
                transition: "filter 140ms", "&:hover": { filter: "brightness(1.08)" },
                "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 1 },
                "&.Mui-disabled": { pointerEvents: "auto" },
              }}
            >
              {fits ? `${Math.round(share * 100)}%` : ""}
            </ButtonBase>
          </Tooltip>
        );
      })}
    </Box>
  );
}

/** Legend for a segmented bar: swatch + name + count (the bar prints the share, the legend the count). */
export function PartLegend({ parts, onPart }: { parts: Part[]; onPart?: (key: string) => void }) {
  return (
    <Stack direction="row" useFlexGap spacing={0.5} sx={{ flexWrap: "wrap", mt: 1.25 }}>
      {parts.map((p) => (
        <ButtonBase
          key={p.key}
          disabled={!onPart || !p.value}
          onClick={() => onPart?.(p.key)}
          sx={{ gap: 0.75, px: 0.75, py: 0.25, borderRadius: 1, fontSize: 9, color: "text.secondary", "&:hover": { bgcolor: "grey.100" }, "&.Mui-disabled": { opacity: p.value ? 1 : 0.5 } }}
        >
          <Box sx={{ width: 7, height: 7, borderRadius: "2px", bgcolor: p.color }} />
          {p.label}
          <Box component="span" sx={{ color: "text.primary", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{p.value.toLocaleString()}</Box>
        </ButtonBase>
      ))}
    </Stack>
  );
}

/** Thin meter: fill tone carries severity, track is the light step of the same tone, navy tick = plan today. */
export function PlanMeter({ actual, plan, tone }: { actual: number; plan: number; tone: "success" | "warning" | "error" }) {
  return (
    <Box sx={{ position: "relative", height: 4, borderRadius: 999, bgcolor: `${tone}.light` }}>
      <Box sx={{ position: "absolute", inset: 0, width: `${Math.min(100, actual)}%`, bgcolor: `${tone}.main`, borderRadius: 999 }} />
      <Tooltip title={`แผน ณ วันนี้ ${plan.toFixed(0)}%`}>
        <Box sx={{ position: "absolute", top: -4, bottom: -4, left: `calc(${Math.min(100, plan)}% - 1px)`, width: 2, borderRadius: 1, bgcolor: "navy.dark" }} />
      </Tooltip>
    </Box>
  );
}
