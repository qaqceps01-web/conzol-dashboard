---
name: pmd-domain
description: Construction project-control domain for the EPS Project Control platform. Covers Quality/Cost/Delivery definitions, the NCR, CAR, FCR, DCR, ECN and VO document types with who raises and approves each, ConZol document-status buckets, KPI formulas (SPI, quality score, cost of change), RAG thresholds, and what the VP and PM views should show. Use when modelling data, adding a metric, naming a status, writing Thai explanations, or answering "what does X mean" questions.
---

# Domain: Quality · Cost · Delivery

## Parties
| Party | Thai | Role |
|---|---|---|
| Contractor | ผู้รับเหมา | builds; raises FCR; receives NCR/CAR |
| EPS Construction | EPS ฝ่ายก่อสร้าง | site/QC; raises NCR, CAR, DCR; approves FCR |
| EPS Engineering | EPS ฝ่ายออกแบบ | design; reviews DCR; issues ECN and new drawing revisions |
| Owner | OWNER (SCG) | raises VO; approves VR (spec-impacting changes) |

## Document types
| Type | Full name | Raised by → approved by | Workflow (the `stage` field) | Main content |
|---|---|---|---|---|
| **NCR** | Non-Conformance Report | EPS Construction → EPS Construction | Issued → Corrective action proposed → Re-inspection → Verified & closed | defect, location, disposition |
| **CAR** | Corrective Action Report | EPS Construction → EPS Construction | Root cause requested → Action plan → Effectiveness check → Closed | systemic or repeat problem, root cause |
| **FCR** | Field Change Request | Contractor → EPS Construction | Submitted → EPS Construction review → EPS Engineering update DWG → Latest DWG on ConZol | site problem + proposed fix |
| **DCR** | Design Change Request | EPS Construction → EPS Engineering | Submitted → Engineering review → (**spec impact? → VR → Owner approves**) → New Rev. DWG | reason, scope, system, discipline, REF.DWG |
| **ECN** | Engineering Change Notice | EPS Engineering → EPS Engineering / Owner | ECN issued → Contractor acknowledged → Implemented → Closed | ECN no., date, area, system, REF.DWG |
| **VO** | Variation Order | Owner → Owner (EPS Engineering designs to it) | VO raised → Cost & time assessed → Owner approved → **ECN issued** | SPEC / scope / price / time change |

Chains to keep linked (`Issue.linkedTo`): **DCR → ECN**, **VO → ECN**, **NCR → Rework** (via `Rework.ncrRef`),
and **repeat NCR → CAR**. The document number pattern is `{PROJECT}-EPS-{TYPE}-{DISC}-{SEQ3}-{REV3}`,
for example `STSBPP-EPS-FCR-CE-001-001`. Every one of these is uploaded to ConZol.

Short memory aid: FCR = change from the field · DCR = change requested by construction · ECN = new revision from engineering (does not go through the Owner) ·
VO = Owner changes the spec or contract.

## ConZol document status buckets (`docBucket` in `metrics.ts`)
Buckets **overlap** (owner, Dec 2026); membership is `inBucket(d, bucket)`, not a single status per document.
| Bucket | Rule (as of `AS_OF`) |
|---|---|
| Plan | not submitted, plan date in the future (or no plan date) |
| Remaining | has a plan date that has passed, not submitted yet (= not submitted on plan) |
| Approved | returned A or B |
| **Pending** | 1st submit (all) − already answered (A, B, ack, RC) = submitted, **no reply yet** |
| **Overdue** | pending whose due date has passed (subset of Pending) |
| In process | **1st submit (all) − Approved** = submitted, not approved (owner, 21 Dec 2026; not-submitted documents are not in process) |
| RC | returned C or D (Return to Correction): replied, so **not** pending; counted in In process |

`1st submit (plan|unplan)` = submitted documents with or without a plan date. These rules are **assumptions**:
confirm them against ConZol's own definitions before go-live, and update this table if they differ.

## Drawing tracking (Engineering, `drawingStats` / `drawingTrend`)
Source: ConZol rows with DOCTYPE = DWG. **MDL** = Master Document List, the planned drawing list with PLANDATEs.
| Measure | Rule |
|---|---|
| MDL submitted | the project has sent its MDL (no MDL → no plan to measure against: flag it) |
| Issued vs plan | drawings with plan date ≤ as-of that have a TRANSMITAL_DATE ÷ drawings with plan date ≤ as-of |
| IFC % | ISSUEFOR = IFC ÷ submitted drawings (IFA/IFR are not final) |
| Late | not submitted and plan date passed; "max" = the oldest one, in days |
| On site, not IFC | drawing in use on site before it is IFC → rework risk (field not in ConZol yet: needs a source) |
| Key drawings | 6 milestone drawings per discipline (CE: SP PL FD ST RF AR · ME: FS ML PR GA LD FD · EE: SLD LL LY CB ER LT); state IFC / not final / late / not due |
Trend = cumulative % of the MDL: plan vs issued vs IFC, monthly.

## Control: ITP / RFI (`controlStats` in `metrics.ts`, ConZol rows with DOCTYPE = ITP | RFI)
| Measure | Rule |
|---|---|
| ITP approved | ITP rows in bucket Approved ÷ all ITP rows |
| RFI due (plan) | RFI with plan date ≤ as-of |
| % raised | due RFIs that were submitted ÷ due RFIs |
| RC | RFI returned C/D = Return to Correction (not in Pending) |
| % closed | RFI Approved ÷ RFI submitted |
Assumed mapping; confirm with QC how ITP pass/fail and RFI responses are recorded in ConZol.

## KPIs (single source: `src/data/metrics.ts`)
- **SPI** = actual % ÷ planned % at the as-of date (from the S-curve).
- **Days behind plan** (`daysBehindPlan`) = latest progress date − the day the plan had already reached today's
  actual %. It is a measurement. **No forecast finish anywhere** (owner, Dec 2026: there is nothing to predict with).
- **Time lost** = Σ `delayDays` of the quality and change documents, split by type.
- **Quality score** = 100 − 2.5·open NCR − 4·open CAR − 1.5·overdue issues (minimum 0).
- **Cost of change** = Σ `costMB` (NCR, CAR, FCR, DCR, ECN, VO) + Σ rework `costMB`. **Preventable** = NCR + CAR + Rework.
- **Report compliance** = Daily Reports received ÷ expected (contractor-days).
- **Focus score** (VP sort key) = weighted RAG of Q/C/D + overdue documents, scaled by budget.

## RAG thresholds
| | Green | Amber | Red |
|---|---|---|---|
| Any "done ÷ plan" % (delivery, priority, drawings, ITP, RFI, punch) | > 80 % | 60–80 % | < 60 % |
| Quality | score ≥ 80 | 65–79 | < 65 |
| Cost | < 1.5 % of budget | 1.5–3 % | > 3 % |
The 80 / 60 rule is the owner's (Dec 2026), one function: `pctRag`, on the rounded percent. Quality and Cost are placeholder values. Agree them with the VP, then change them **only** in `metrics.ts` and in this table.

## Audiences
- **VP**: priority donut + project list; rule-based reasons that name the trigger and the impact: gap in points
  and/or days behind, NCR/CAR cost and days lost), document submission vs plan, document status, project table,
  progress vs plan. No KPI cards. Selectors: `submissionHeadline`, `submissionTrend`, `rfiVsProgress`, `costSplit`.
  No document lists on the VP page; they sit one click away.
- **PM**: one project, with tabs Delivery (S-curve, time lost), Quality (NCR/CAR flow, Pareto, register),
  Changes (workflow status, cost/time, register), Documents (per discipline), Site (Daily Report manpower, rework).

## Conventions
Money is in **MB** (million THB). Dates are ISO and Gregorian. Thai sources may use Buddhist-era dates
(`15/09/69` = 2026-09-15). Convert them on ingest. Disciplines: CE, ME, EE, IC, GEN.

## VP priority breakdown (`levelOf` in `metrics.ts`)
Donut, heatmap and project list (owner, Dec 2026): **actual progress ÷ plan progress today**, by the 80 / 60 rule.
It replaced the "days late + cost" rule, whose cost and budget are still mock. Days late (> 20) and cost (> 1.5 %) are
still printed red in the table but do not set the priority.
| Level | Rule | Colour |
|---|---|---|
| High | < 60 % of plan | red |
| Medium | 60–80 % | amber |
| Low | > 80 % | green |
The list beside the donut says where the problem is: NCR/CAR, Change and Rework in MB, biggest first.
Rejected: SPI × quality score; delay × cost bubble map (owner could not see where the problem was); donut without a list.

## Additional Cost / Additional Time and Punchlist (owner, Dec 2026)
- Cost and time that come from documents (NCR, CAR, FCR, DCR, ECN, VO) are always called **Additional Cost** and
  **Additional Time** on screen, never "Impact", "Cost" or "Time". "Delay" (days behind plan) is a different number.
- Risk matrix (Execution) reads in %: Additional Cost ÷ budget, Additional Time ÷ planned duration (`additionalPct`).
  The quadrant lines are the middle of the axes, so zones are relative to the projects shown.
  Bubble = project budget in three sizes only: S ≤ 100, M 100–500, L > 500 MB (`projectSize`).
- Punch lists (`components/punch-dialog.tsx`) show only DOC ID, DISC, DESCRIPTION, REQUIRED COMPLETE DATE and STATUS,
  with DISC (CE / ME / EE) and STATUS filters. Status is only **Open** or **Closed** (no "Passed").
