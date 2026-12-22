---
name: pmd-data-pipeline
description: Data sources and ingestion for the EPS Project Control platform. Covers the ConZol document register, OCR extraction of NCR, CAR, FCR, DCR, ECN and VO PDFs (field schema and confidence handling), the separate rework database, the Daily Report platform, the future planning module for S-curves, and how to replace the mock seed with real loaders without leaking company data. Use when touching src/data, adding a source, designing extraction, or deciding whether a metric can be shown.
---

# Data pipeline

## Sources → tables → pages
| Source | Today | Target shape (`src/data/types.ts`) | Feeds |
|---|---|---|---|
| ConZol document register (export/API) | mock `DOCS` | `ConzolDoc` | Document Status, PM Documents tab |
| ConZol PDFs → **OCR** | mock `ISSUES` | `Issue` | Quality & Change, Cost, Delivery (time lost) |
| Rework database (separate) | mock `REWORK` | `Rework` (join on `ncrRef`) | Cost, PM Site tab |
| Daily Report platform (STS) | mock `DAILY` | `DailyReport` (project × day) | PM Site tab, later the actual % |
| Contractors' status file ("Status Update Doc", ITP/RFI rows + plan, no dates) | `data/private/inspection.json` via `scripts/import-status-update.py`, else mock | `InspectionData` (`types.ts`) | Execution page (Control) |
| Planning module (**future**) | synthetic `Project.curve.plan` | weekly baseline % per project | S-curve, SPI, days behind plan (no forecast) |

Status file plans: the **RFI plan** is per project × company (only some projects have one, so the rest show "–", never 0%).
The **ITP plan** is per company only, and one company works on several projects, so it has no per-project value: the
By Project table shows "–" per row and the company total only in the Total row when every project is shown.

ConZol register columns (reference: ConZol-Dashboard): `DOCID, DOCTYPE, TITLE, DISCIPLINE_NAME, TRANSMITAL_DATE,
ISSUEFOR, PLANDATE, DUEDATE, RET, RESPONSEDATE, TRANSMITTAL, REVID, DOCSTATUS`. Dates arrive as both `YYYY/MM/DD`
and `DD/MM/YY(YY)`. Parse both. Map them as follows: TRANSMITAL_DATE → `submitDate`, RET → `returnCode`,
RESPONSEDATE → `returnDate`.

## OCR extraction (PDF → `Issue`)
1. Pull the PDF from ConZol by document number. Store only the path or reference, never the file, in the repo.
2. OCR (text + layout). The forms are bilingual Thai and English. Use a Thai-capable engine.
3. Extract fields into the `Issue` shape: `id, type, projectCode, discipline, area, title, raisedBy, raisedDate,
   dueDate, closedDate, status/stage, cause, costMB, delayDays, specImpact, linkedTo`.
4. Keep a **per-field confidence** score. `ocrConfidence` = the lowest confidence among the fields that drive KPIs
   (cost, delay, dates).
5. **Confidence below 0.8 → human review queue** (Data Sources page). A record that has not been reviewed is still
   shown, with a warning, and is flagged in the drawer.
6. Cost and delay are often missing from early-stage documents (an NCR at "Issued"). Store `null` → treat it as unknown,
   not 0, once real data arrives. Update `metrics.ts` so that totals say "n of m documents have a value".

## Replacing the mock seed
- Keep the exported names (`PROJECTS, DOCS, ISSUES, REWORK, DAILY, AS_OF`) so pages do not change. Add loaders that
  fetch JSON from an API, or read files from `data/private/` in development.
- **Never commit real data.** `data/private/` is git-ignored. Seed values are fictional on purpose
  (the contractor codes and project names are not real).
- After any change, run `npm run data:check`. It prints the health of every project and fails on duplicate IDs.
- If a page needs a metric that no source provides, **name the source you need and ask** before you fake it.
  Synthetic values must show a visible "sample data" note (see the S-curve alert).
