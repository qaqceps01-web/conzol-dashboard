# CLAUDE.md — EPS Project Control Platform (Quality · Cost · Delivery)

One platform that turns scattered construction data into decisions. Today it runs on **mock seed data**.
It joins three earlier tools: the **STS Daily Report** app (data entry, UI reference),
the **ConZol Dashboard** (QCD charts, chart reference) and the **ConZol** document system (source of truth).

## Requirements (translated from the owner's brief)

1. **Daily Report has no impact yet.** A Daily Report platform exists, but on its own it has no visible effect on decisions.
   A **planning module** is coming. Plan and actual progress will then be combined into an **S-curve** to track
   each project and measure **Delivery**. **No forecast finish** anywhere (owner, Dec 2026: nothing to predict with);
   delay = days behind plan today.
2. **Delivery** = progress against plan, plus the **time lost** to quality and change documents.
3. **Quality** = **NCR** (Non-Conformance Report) and **CAR** (Corrective Action Report) raised on site.
4. **Change documents** = **FCR, DCR, ECN, VO** (definitions and workflow are in the `pmd-domain` skill).
5. **Cost** = money lost to NCR, CAR, FCR, DCR, ECN and VO (all of them are changes), plus **rework**.
   Rework lives in a **separate database**.
6. **Two audiences:**
   - **VP**: a very high-level portfolio view only ("which project needs attention, and why").
   - **PM**: one project in depth, for site follow-up.
7. **Data source:** everything comes from **ConZol**. The content of NCR/CAR/FCR/DCR/ECN/VO sits inside **PDFs**,
   so the fields must be extracted with **OCR** first.
8. **Document status across all projects** on one page. Today the user must open ConZol project by project.
   The page shows Total / Plan / 1st submit (plan|unplan) / Remaining / Approved / In process / Pending / Overdue.
   Clicking Overdue (or any count) opens the document list.
9. **Chatbot "Greenie"** (AI Assistant for EPS QAQC): a floating "Ask Greenie" button that opens a chat panel.
10. The old layout failed because the data was scattered and never analysed. Pages show charts and tables that already
    answer a question, and every number drills down. **No summary cards of any kind** (neither narrative takeaway
    boxes nor KPI number cards). The owner found them not useful, so they were removed. Quick links to the other
    platforms live in the sidebar.
11. **Drawing tracking** (Engineering Phase page): drawings submitted vs the MDL plan (bars green / yellow / red), key drawings
    per discipline as submitted / due-by-plan sheets (no IFC status; CE and EE lists = the owner's MDL highlights), Remaining
    (planned, not submitted on plan) and Overdue (submitted, not approved by due date). "Not final on site" was removed.
    Submitted = submitted in ConZol (IFA counts). The trend's IFC line is off by default and can be switched on. The left panel (cumulative drawing trend with the work S-curve
    as lines in each chart) is **open by default**; there is no "Progress vs plan" panel on this page (owner, Dec 2026). The Trend panel covers all projects, or one
    project after clicking its name; the Trend button hides it. Page nav = **All · Civil · Mechanical · Electrical**
    (owner, Dec 2026), opens on All: CE + ME + EE together (one bar, Remaining, Overdue, one Trend chart; key drawings as
    one CE / ME / EE cell each). A discipline tab shows only that discipline, with its key drawings by name.

## Stack and commands

Vite 6 + React 19 + TypeScript + MUI 7 + MUI X Charts/DataGrid 8 + react-router 7 (HashRouter). No backend yet.

| Command | What it does |
|---|---|
| `npm run dev` | dev server at http://localhost:5180 |
| `npm run typecheck` | `tsc --noEmit`. Must pass |
| `npm run build` | typecheck + production build to `dist/` |
| `npm run data:check` | prints the computed health of every project, and fails on duplicate IDs |

Use **npm**, not bun. Bun's hard-linked installs leave empty package folders on OneDrive.

## Layout

```
src/data/types.ts      domain model (Project, ConzolDoc, Issue, Rework, DailyReport)
src/data/seed.ts       deterministic MOCK data (AS_OF = 2026-11-30); swap for real loaders later
                       Real project list (name, plant, category) overlays it from data/private/projects.json (git-ignored);
                       Optional per project: `report` (Project Summary: progress, actual − plan points, due month) drives
                       the real progress / plan % / handover; curve shape, start and days late stay estimates. `budgetMB` = real
                       budget; without it the budget (heatmap tile size) is MOCK and labelled so.
                       plants SLP·STL·SKK·SKW·STS·EXT and categories Cement·Power Plant·Solar·Other are in types.ts.
src/data/metrics.ts    ALL KPI formulas and thresholds: pages and Greenie read only from here
src/components/        ui.tsx (PageHeader, KpiCard, Panel, RagChip, TypeChip…), detail.tsx (drill-downs), grids
src/main.tsx           FOUR pages, the routes of the top nav (owner, Dec 2026). Every detail opens in a dialog
                       (project detail, document lists); add a page only when the owner asks for one:
                         /            Overview          (OverviewPage, overview.tsx)
                         /documents   Document Status   (DocumentStatusPage, also in overview.tsx)
                         /engineering Engineering       (EngineeringPage, engineering.tsx)
                         /execution   Execution         (ExecutionPage, execution.tsx + execution-corrective.tsx)
src/pages/overview.tsx Overview: the executive page per OneDrive/ConZol/1st.page template. Document Status (requirement 8)
                       lives in the same file.
src/pages/engineering.tsx Engineering Phase: drawing tracking vs the MDL (requirement 11).
src/pages/execution.tsx Execution · Control (owner asked, Dec 2026): ITP/RFI raised vs plan and inspection results, from the
                       contractors' status file. Data: src/data/inspection*.ts; real file data/private/inspection.json is made by
                       scripts/import-status-update.py (git-ignored); without it the page shows a fictional mock seed.
                       One page, NO tabs (owner, Dec 2026): section ITP/RFI (real or mock) then section NCR/CAR
                       (execution-corrective.tsx; mock seed; Impact waits for OCR). Change docs and Punchlist are not built yet.
src/features/greenie/  chatbot UI + answer engine
src/app/               theme (STS design tokens) + layout (navy sidebar, VP/PM toggle) + scope (Plant → Category → Project filter)
```

## Hard rules

1. **Never commit real ConZol data** (doc IDs, titles, PDFs, exports). Real files go in `data/private/` (git-ignored).
2. **One place for numbers.** A KPI is defined once in `metrics.ts`. Pages and Greenie never re-derive it.
3. **Show only what a source can back.** Every metric names its source (see `pmd-data-pipeline`). Synthetic values,
   such as the S-curve plan before the planning module exists, must be labelled as such on screen.
4. **Status = label or value + tone**, never colour alone. No status icons or pills on the VP page
   (owner, Dec 2026; the one exception is the icon before the % in "RFI vs plan", which the owner asked back): priority is a dot + label in the table; heatmap tiles use colour with a legend and tooltip. Explanations are in Thai. Controls and headers are in English.
5. **Verify before you say done:** `npm run typecheck`, `npm run data:check`, then open the changed pages
   (see `pmd-verify`). There are no unit tests yet. Say so instead of implying coverage.

## Skills (`.claude/skills/`, index in `SKILLS.md`)

| Skill | Use when |
|---|---|
| `pmd-domain` | QCD definitions, NCR/CAR/FCR/DCR/ECN/VO workflows, KPI formulas, RAG thresholds, VP vs PM scope |
| `pmd-data-pipeline` | ConZol register, OCR extraction of PDFs, rework DB, Daily Report, planning; replacing the seed |
| `pmd-dashboard-ui` | adding or changing a page, chart, table or drill-down (design system + chart rules) |
| `pmd-greenie-chatbot` | changing Greenie, or moving it from rule-based answers to the Claude API |
| `pmd-verify` | before claiming work is done |

## Style

Reply in the user's language (Thai or English). Code, identifiers and commits are in English.
