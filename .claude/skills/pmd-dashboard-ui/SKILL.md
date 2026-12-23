---
name: pmd-dashboard-ui
description: UI and data-visualisation rules for the EPS Project Control platform (React + MUI 7 + MUI X Charts). Covers design tokens inherited from STS Daily Report (navy sidebar, flat cards, status shown as icon plus label plus tone), page anatomy (PageHeader, panels; no summary or KPI cards), chart rules inherited from ConZol Dashboard, drill-down patterns (dialog, drawer), language rules (Thai explanations, English controls) and the component inventory. Use when adding or changing any page, chart, table, filter or interaction.
---

# Dashboard UI

## Design system (mirrors STS `DESIGN.md`)
- Tokens live in `src/app/theme/theme.ts`. Never use hex literals in pages, except for the chart palette and the
  `TYPE_COLOR` map in `components/ui.tsx`.
- Primary `#0B4D8B`. Sidebar `navy.dark #0A2547` with an info-blue active bar. Page background `#F6F7F9`.
  Cards are flat, with a 1px `#E4E7EC` border and a 10px radius. Shadows only on dialogs, drawers and Greenie.
- Font stack: Inter + Sarabun. Weights stop at 700. KPI numbers use `variant="metric"`.
- **Status = icon + label + tone** (`RagChip`, `IssueStatusChip`). Colour never carries meaning alone.
- Each document type has a fixed colour (`TYPE_COLOR`) that matches the infographic: FCR blue, DCR teal/green,
  ECN orange, VO violet, NCR rose, CAR brown, Rework sky. Never reassign them.

## Page anatomy (every page)
1. `PageHeader`: English title, Thai subtitle, filters in the actions slot, "Mock data · as of" chip.
2. `Panel`s with charts and tables. Each panel has a title and a Thai subtitle saying how to read it.

**Do not add summary cards.** That covers both narrative "takeaway" sentence boxes and KPI number cards (`KpiCard`).
The owner removed both as not useful (Dec 2026). Put the meaning in chart titles, table columns and drill-downs instead.
`KpiCard` stays in `ui.tsx`, unused. Do not bring it back unless the owner asks.

**Secondary charts stay hidden until asked for.** Example: the Drawing Tracking trend unhides as a left panel
beside the project table from a header "Trend" button (all projects), or by clicking a project name (that project
only), showing CE, ME and EE charts stacked.

## Chart rules (from ConZol Dashboard + `dataviz`)
- Pick the form from the question: trend → line (S-curve); compare categories → bar (horizontal when labels are long);
  composition → stacked bar (a donut only for ≤ 7 parts); risk portfolio → bubble map (custom SVG in `overview.tsx`).
- Series colours come from `CHART_SERIES` in fixed order by entity. A plan or baseline is grey (`CHART_PLAN`).
  No forecast series (owner: no forecasting).
- Never put two units on one axis (cost MB vs delay days → two y-axes or two charts).
- Every number on a chart or table that hides records **drills down**: the `DocListDialog` for documents,
  the `IssueDrawer` for an issue, and navigation to `/project/:code` for a project.
- Long tables scroll inside their own panel. The VP page holds no raw document lists (they open in dialogs).

## Components (reuse before you create)
`PageHeader, Panel, KpiCard, RagChip, TypeChip, IssueStatusChip, ProgressBar (actual + red plan marker),
Legend` (ui.tsx) · `DocStatusTable` (all-project or per-discipline status, with clickable counts) ·
`IssueGrid` + `IssueListDialog` (issue-grid.tsx) · `DocListDialog`, `IssueDrawer` (detail.tsx) ·
`MatrixTable`, `CountButton`, `PctText` (matrix.tsx: project rows that expand to discipline rows, navy grouped
column headers, sticky TOTAL row, every count clickable).

Document status tables show each column's meaning (`DOC_COLUMN_HELP`) on the header tooltip **and** as a list under the table.
Greenie's launcher is the mascot icon only and can be dragged (position kept in localStorage).

Choice toggles (`PillTabs`) are a bordered segmented control with dividers; the selected segment is light blue
with navy bold text, so it reads as clickable (owner's reference). The owner's screen must show the Projects table
without horizontal scroll at about 2200 px: keep columns sized to content, without fixed minimum widths.

## Global project scope (app/scope.tsx)
The top bar holds a cascading **Plant → Category → Project** filter (empty = all, saved in localStorage).
Every page reads `useScope()` (`health`, `codes`, `inScope`) and shows only projects in scope. Scope only
selects rows; KPI values still come from `metrics.ts` (pass `codes` to its selectors).

## Language
Controls, tabs, table headers and page titles are in **English**. Subtitles, takeaways, hints and empty or error
states are in **Thai**. Data values keep the language of their source.

## Navigation
Sidebar groups: Executive (VP) · Project (PM) · Quality·Cost·Delivery registers (incl. Drawing Tracking) · Platform (Data Sources) ·
Quick links (Daily Report, ConZol, Planning as external links). The top-bar VP/PM toggle switches the landing view.
Add a page only when no existing tab, drawer or dialog can hold the content.

Quality and change cells (NCR, CAR, Impact, FCR, DCR, ECN, VO) are split into CE / ME / EE lines, the site owners
(IC and GEN are not listed; owner removed that line). RFI is two columns: % raised vs plan with n/m under it, and approved/raised with the overdue count. Tables page by 5 rows. Every count opens its own list.

## Document Status tab (`/documents`, owner's 2nd-page notes)
Plan filter (All · With plan · No plan = has a plan date in ConZol or not) → `SubmissionChart`
(`components/submission-chart.tsx`: bars per week/month on the right axis, cumulative lines on the left, table below with
clickable period counts; the two axes are intentional, after the owner's ConZol chart) → all-project status table.
No Plant → Category → Project drill panel (the owner removed it; use the top-bar scope).
The **เทียบ S-curve กับ Progress RFI** button (`CompareButton`, on the submission chart) swaps the chart for `ProgressCompare` (`components/progress-compare.tsx`,
`progressCompare()` in metrics): S-curves in % on one scale, blue = **RFI** (planned ones only; owner: RFI reflects money and
progress best), orange = work (budget-weighted; work is orange on every S-curve), teal = budget used (% of budget, MOCK),
dashed = plan, solid = actual (work lines are labelled "S-curve", never "งาน"; owner, Dec 2026), faded monthly RFI bars, a **manpower strip** under it (people/day, own axis, MOCK until the
Daily Report history is loaded; `ManpowerStrip` in s-curve.tsx), and a table with each side's gap to plan plus budget and manpower rows.
No single-project S-curve card on this page (owner removed it, Dec 2026); that chart is in the project detail dialog only.
With no project chosen, the button first asks which project ("ดูรวมทุกโครงการ" is the last choice).
The chart header also has its own project filter (`components/project-filter.tsx`, after the owner's reference:
search, Select all, checkboxes with document counts, Clear / ตกลง; multi-select; it narrows this chart only).

## VP Portfolio Overview (`src/pages/overview.tsx` + `src/components/vp-ui.tsx`)
Content = the owner's annotated draft (`OneDrive/ConZol/1st.page/2.jpg`, outside the repo). Look = Halden structure in
EPS navy: 16px-radius white cards (`VCard`), **one** navy hero panel, pill tabs with counts (`PillTabs`), soft status
pills (icon + label + tone), uppercase 11px table headers. Styles stay local to the VP page.
Order: Priority breakdown (donut + **heatmap** treemap, `components/heatmap.tsx`: tile area = budget, tone = priority level,
text = budget MB + money lost MB + delay days, no %; clicking a tile jumps to and highlights that row in the Projects table) →
Projects table (full width; progress lives **in the row**, not in a side panel). Clicking a heatmap tile filters the table
to that project only (click again or use the chip to show all).
- **Priority filter**: clicking a donut slice or its legend, or the pill tabs on the table, filters *every* panel. A chip
  in the header clears it.
- **Document status**: tall segmented bar (not a donut, per `dataviz`) + drill Plant → Category → Project; every
  segment and overdue count opens `DocListDialog`.
- **Projects table style** (owner): no status icons or pills, no vertical borders in the body, project names wrap instead
  of truncating. Priority = dot + label; ITP = `CE 3/5` coloured by threshold.
- **Projects table columns** follow the owner's notes: Budget with money lost under it (`+MB (x%)`) · Delivery = Progress
  (actual vs plan meter + gap pts), Handover (planned date only: the owner removed the forecast date because its basis was not clear) and Delay (+days behind plan today, not a forecast) · Drawings submitted/due-by-MDL counts (`32/45`, not %) per CE/ME/EE · ITP approved/total per discipline · RFI vs
  construction progress (two-line spark, same 0–100 scale) · RFI approved/raised + overdue · NCR · CAR · Impact
  (cost % + MB + days, not counts) · Change open · Change impact (MB · days per CE/ME/EE, like NCR/CAR) · Punchlist A/B/C closed/total, then Rework cost last (owner swapped them). Punchlist is MOCK (`PUNCH` in seed,
  labelled on screen until a punch register is connected; opens `PunchDialog`).
- Hero chart colours: `HERO_CHART` in theme.ts (validated on the navy surface). Plan = grey baseline, no dual axis.

## UI scale (owner, Dec 2026)
The whole UI is built at 70% of the earlier size so it looks right at browser 100%: theme `spacing: 5.6`, breakpoints ×0.7,
`html { font-size: 70% }` (rem scales), and px literals in components ×0.7. Do NOT use CSS `zoom` (it breaks MUI
Popover/Tooltip positions). Write new sizes already at this scale.
