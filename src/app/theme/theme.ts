import { createTheme, type PaletteColor, type PaletteColorOptions } from "@mui/material/styles";
import type {} from "@mui/x-data-grid/themeAugmentation";
import type { CSSProperties } from "react";

// Design tokens mirror the STS Daily Report design system (DESIGN.md "Site Foreman's Clipboard"):
// flat surfaces, 1px hairline borders, navy chrome, one primary colour, status = icon + label + tone.

declare module "@mui/material/styles" {
  interface Palette {
    navy: PaletteColor;
  }
  interface PaletteOptions {
    navy?: PaletteColorOptions;
  }
  interface TypographyVariants {
    metric: CSSProperties;
  }
  interface TypographyVariantsOptions {
    metric?: CSSProperties;
  }
}
declare module "@mui/material/Typography" {
  interface TypographyPropsVariantOverrides {
    metric: true;
  }
}

const FONT = 'Inter, Sarabun, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#0B4D8B", dark: "#083761", light: "#EAF3FC", contrastText: "#FFFFFF" },
    secondary: { main: "#64748B", dark: "#475569", light: "#F1F5F9", contrastText: "#FFFFFF" },
    info: { main: "#2787FF", dark: "#1D6FE0", light: "#E8F1FE", contrastText: "#FFFFFF" },
    success: { main: "#16A34A", dark: "#15803D", light: "#E7F6EC", contrastText: "#FFFFFF" },
    warning: { main: "#F59E0B", dark: "#B45309", light: "#FEF3E2", contrastText: "#451A03" },
    error: { main: "#DC2626", dark: "#B91C1C", light: "#FDECEC", contrastText: "#FFFFFF" },
    background: { default: "#F6F7F9", paper: "#FFFFFF" },
    text: { primary: "#18212F", secondary: "#667085", disabled: "#98A2B3" },
    divider: "#E4E7EC",
    grey: {
      50: "#F9FAFB", 100: "#F2F4F7", 200: "#E4E7EC", 300: "#D0D5DD", 400: "#98A2B3",
      500: "#667085", 600: "#475467", 700: "#344054", 800: "#18212F", 900: "#101828",
    },
    navy: { main: "#123E6B", dark: "#0A2547", light: "#EAF3FC", contrastText: "#FFFFFF" },
  },
  // Whole UI is drawn at 70% of the original size: spacing, breakpoints, corner radius and rem-based text follow.
  spacing: 5.6,
  breakpoints: { values: { xs: 0, sm: 420, md: 630, lg: 840, xl: 1075 } },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: FONT,
    h3: { fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.25 },
    h4: { fontSize: "1.375rem", fontWeight: 700, lineHeight: 1.3 },
    h5: { fontSize: "1.125rem", fontWeight: 600, lineHeight: 1.3 },
    h6: { fontSize: "1rem", fontWeight: 600, lineHeight: 1.4 },
    body1: { fontSize: "0.9375rem", lineHeight: 1.6 },
    body2: { fontSize: "0.875rem", lineHeight: 1.5 },
    subtitle2: { fontSize: "0.875rem", fontWeight: 600 },
    caption: { fontSize: "0.8125rem", lineHeight: 1.5 },
    overline: { fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em", lineHeight: 1.6 },
    metric: { fontFamily: FONT, fontSize: "1.875rem", fontWeight: 700, lineHeight: 1.2, fontVariantNumeric: "tabular-nums" },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { fontSize: "70%" },
        body: { WebkitFontSmoothing: "antialiased", fontVariantNumeric: "tabular-nums" },
        "*": { scrollbarWidth: "thin", scrollbarColor: "#98A2B3 transparent" },
        "::selection": { backgroundColor: "#CFE3F7", color: "#0A2547" },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 6, fontWeight: 600, minHeight: 25 } },
    },
    MuiToggleButton: { styleOverrides: { root: { borderRadius: 6, fontWeight: 600, textTransform: "none", padding: "4px 8px" } } },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { rounded: { borderRadius: 10 } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: "1px solid #E4E7EC", borderRadius: 10 } },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 6, fontWeight: 600 } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: "#E4E7EC", padding: "6px 8px" },
        head: { fontWeight: 600, color: "#475467", backgroundColor: "#F9FAFB", whiteSpace: "nowrap", fontSize: "0.8125rem" },
      },
    },
    MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 600, minHeight: 31 } } },
    MuiTabs: { styleOverrides: { root: { minHeight: 31 } } },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 12, boxShadow: "0 8px 22px rgba(16,24,40,0.18)" } },
    },
    MuiDrawer: { styleOverrides: { paper: { boxShadow: "0 8px 22px rgba(16,24,40,0.12)" } } },
    MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: "#101828", fontSize: "0.8125rem" } } },
    MuiDataGrid: {
      defaultProps: { disableColumnMenu: true, density: "compact" },
      styleOverrides: {
        root: { border: "1px solid #E4E7EC", borderRadius: 10, backgroundColor: "#FFFFFF" },
        columnHeaders: { backgroundColor: "#F9FAFB" },
      },
    },
  },
});

/** Categorical chart colours (validated set from STS chart-palette.ts). Assign by entity, never by rank. */
export const CHART_SERIES = ["#1f5fa8", "#f0913a", "#2aa198", "#8b6cc8", "#d64f6e", "#9cbf3b", "#5aa9e6", "#b5651d"] as const;
export const CHART_OTHER = "#a3a29c";
export const CHART_PLAN = "#98A2B3";

/** VP hero chart on the navy surface. Validated (dataviz validate_palette, dark mode, surface #0A2547): all checks pass. */
export const HERO_CHART = { surface: "#0A2547", submitted: "#4A9BEA", approved: "#CF7F2A", plan: "#98A2B3" } as const;

/** Work vs documents S-curve: hue = which progress (blue documents, orange work), dashed = plan, solid = actual. */
/** Work is orange on every S-curve chart (owner, Dec 2026). spend = budget used, manpower = head count (own chart). */
export const COMPARE_CHART = { docs: "#1F5FA8", work: "#E8710A", spend: "#2AA198", manpower: "#8B6CC8", bar: { plan: "#42A5E0", submitted: "#1F5FA8" } } as const;

/** Document submission chart, after the owner's ConZol chart: bars = per period, lines = cumulative. */
export const SUBMIT_CHART = {
  bar: { plan: "#42A5E0", submitted: "#1F5FA8", approved: "#22B07D" },
  line: { plan: "#98A2B3", submitted: "#E5534B", approved: "#F59E0B" },
} as const;

/** ITP / RFI result colours, as on the owner's status sheet: Reject red, Pending orange, On Process yellow, Done green. */
export const RESULT_TONE = { REJECT: "#DC2626", NOTYET: "#F59E0B", ONGOING: "#FACC15", DONE: "#16A34A" } as const;
