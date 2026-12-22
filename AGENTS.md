# AGENTS.md: EPS Project Control Platform

A guide for AI agents and developers who work on this repository. It says **what the platform is for** and **what each
document on the dashboard means and why it is shown**. Build rules, commands and the file layout are in `CLAUDE.md`.
The details behind this summary are in `.claude/skills/` (`pmd-domain` for definitions, `pmd-data-pipeline` for sources).

## 1. Purpose

EPS builds plants (cement, power, solar) for SCG and outside customers. Project data is spread over three tools:

| Tool | What it holds |
|---|---|
| **ConZol** | the document system and source of truth: every drawing, submittal, inspection request, quality and change document |
| **STS Daily Report** | daily site data: manpower, man-hours, progress |
| **Planning module** (coming) | the baseline plan that the S-curve needs |

Each tool on its own did not lead to decisions: the data was scattered and nobody analysed it. This platform joins it and
measures every project on three axes:

- **Quality**: how many defects and systemic problems were found on site (NCR, CAR).
- **Cost**: money lost to defects, changes and rework (NCR, CAR, FCR, DCR, ECN, VO + rework).
- **Delivery**: progress against plan (S-curve), and the time lost to quality and change documents.

It serves two readers:

- **VP**: a portfolio view that answers "which project needs attention, and why", at a glance.
- **PM**: one project in depth, for site follow-up.

Every number drills down to the documents behind it. There are no summary or KPI cards. Today the platform runs on
**mock seed data** (`src/data/seed.ts`). Real sources replace it one by one.

## 2. Pages

| Route | Page | Question it answers |
|---|---|---|
| `/` | Overview | Which project needs attention, and why? (priority, delay vs plan, cost lost, documents, punchlist) |
| `/documents` | Document Status | What is the status of every ConZol document across all projects, and what is overdue? |
| `/engineering` | Engineering | Are drawings submitted to plan (MDL)? Which key drawings are late? |
| `/execution` | Execution · Control | Are ITPs and RFIs raised to plan, and what were the inspection results? Where are the NCRs and CARs? |

The floating **Ask Greenie** button opens the chatbot (the AI assistant for EPS QAQC). It answers from the same metrics.

## 3. Parties

| Party | Role in the documents |
|---|---|
| **Contractor** | builds; raises FCR, ITP, RFI and submittals; receives NCR and CAR |
| **EPS Construction** | site and QC; raises NCR, CAR and DCR; approves FCR |
| **EPS Engineering** | design; reviews DCR; issues ECN and new drawing revisions |
| **Owner** (for example SCG) | raises VO; approves spec-impacting changes (VR) |

## 4. Document glossary

### 4.1 Quality documents (Quality axis; also count in Cost and Delivery)

Their content sits inside **PDFs** in ConZol, so fields (cost, delay days, cause, area) must be **OCR-extracted** first.
Every extracted record keeps an OCR confidence (`Issue.ocrConfidence`).

| Doc | Full name | Meaning | Why it is on the dashboard |
|---|---|---|---|
| **NCR** | Non-Conformance Report | Work on site does not meet the drawing, spec or standard. EPS Construction raises it and verifies the fix. Workflow: Issued → Corrective action proposed → Re-inspection → Verified & closed. | Main quality signal: open NCRs lower the quality score; their cost and lost days feed Cost and Delivery. An NCR can cause **rework**. |
| **CAR** | Corrective Action Report | A **systemic or repeat** problem (for example the same NCR again and again). It asks for the root cause and a lasting fix. Workflow: Root cause requested → Action plan → Effectiveness check → Closed. | Shows problems that will keep coming back unless the process changes. It weighs more than an NCR in the quality score. |

### 4.2 Change documents (Cost and Delivery axes)

| Doc | Full name | Raised by → approved by | Meaning | Why it is on the dashboard |
|---|---|---|---|---|
| **FCR** | Field Change Request | Contractor → EPS Construction | A change that comes **from the field**: a site problem plus a proposed fix. Workflow: Submitted → EPS Construction review → EPS Engineering updates the drawing → Latest drawing on ConZol. | Shows how often site conditions force design changes, and what they cost in money and time. |
| **DCR** | Design Change Request | EPS Construction → EPS Engineering | Construction asks Engineering to change the design (reason, scope, system, reference drawing). If the change affects the spec, a **VR** goes to the Owner for approval. Workflow: Submitted → Engineering review → (VR → Owner) → New revision drawing. | Measures design changes requested by our own construction team. It usually leads to an ECN. |
| **ECN** | Engineering Change Notice | EPS Engineering | Engineering **issues a new revision** and tells the contractor. It does not go through the Owner. Workflow: ECN issued → Contractor acknowledged → Implemented → Closed. | Where every change ends up as a drawing on site; it carries the cost and delay of applying it. |
| **VO** | Variation Order | Owner → Owner | The **Owner changes the spec, scope, price or time** of the contract. Workflow: VO raised → Cost & time assessed → Owner approved → ECN issued. | Separates changes the Owner asked for from changes we caused. |
| **VR** | Variation Request (expansion to confirm) | EPS → Owner | The request sent to the Owner when a DCR or VO changes the spec. It is a step inside the DCR flow, not a separate register. | Explains why some DCRs wait for the Owner. |

Memory aid: **FCR** = change from the field · **DCR** = change requested by construction · **ECN** = new revision from
engineering · **VO** = the Owner changes the spec or contract.

Chains that must stay linked (`Issue.linkedTo`, `Rework.ncrRef`): **DCR → ECN**, **VO → ECN**, **NCR → Rework**,
**repeat NCR → CAR**.

Document number pattern: `{PROJECT}-EPS-{TYPE}-{DISC}-{SEQ3}-{REV3}`, for example `ABC-EPS-FCR-CE-001-001`.

### 4.3 ConZol register documents (Document Status and Engineering pages)

These rows come from the ConZol document register (transmittal list), field `DOCTYPE` (`ConzolDoc.docType`).

| Doc | Full name | Meaning | Why it is on the dashboard |
|---|---|---|---|
| **DWG** | Drawing | Design drawings submitted by Engineering or the contractor. | Construction cannot start without approved drawings. Drawing progress vs the MDL is the Engineering page. |
| **MS** | Method Statement | How the contractor will carry out a piece of work, step by step, with safety and quality controls. | Must be approved before the work starts; an overdue MS holds up the site. |
| **ITP** | Inspection and Test Plan | The list of inspections and tests for a work package, with hold and witness points and who signs each. | Approved ITPs are the base of site quality control. "ITP approved %" is shown per discipline. |
| **MAT** | Material Submittal | Data sheets, certificates and samples of materials, for approval before purchase or use. | Unapproved material on site is a quality and rework risk. |
| **RFI** | Request for Inspection | The contractor asks EPS QC to inspect finished work at a hold or witness point of the ITP before it continues. | Shows whether inspections keep pace with the work: RFIs raised vs plan, and their results. |
| **CAL** | Calculation | Design calculations (structural, electrical sizing and so on) submitted for review. | Supports the drawings; a late calculation delays the drawings that depend on it. |

Note: in this project **RFI means Request for Inspection** (site inspection), not "Request for Information".

### 4.4 Engineering terms

| Term | Meaning |
|---|---|
| **MDL** | Master Document List: the planned list of drawings with a plan date for each. It is the plan that drawing submission is measured against. A project with no MDL has no plan to measure, so the dashboard flags it. |
| **Key drawings** | Six milestone drawing types per discipline that construction cannot start without. CE: SP, PL, FD, ST, RF, AR · ME: FS, ML, PR, GA, LD, FD · EE: SLD, LL, LY, CB, ER, LT. Shown as submitted / due-by-plan sheets. |
| **Issue for** (`ISSUEFOR`) | Purpose of the issue. **IFA** = for approval · **IFR** = for review · **IFI** = for information · **IFC** = for construction (the final, buildable revision). IFA counts as "submitted". |
| **Rev.** | Revision number of a document. A new revision usually follows an ECN. |
| **Transmittal** | The ConZol record of a document being sent; its date is the submit date. |

### 4.5 Document status (ConZol)

**Return codes** given by the reviewer:

| Code | Meaning |
|---|---|
| **A** | Approved |
| **B** | Approved with comments |
| **C** | Revise and resubmit |
| **D** | Rejected |
| **RC** | Return to Correction = returned C or D. It has had a reply, so it is not Pending. |

**Status buckets** on the Document Status page. They **overlap**; membership is `inBucket(d, bucket)` in `metrics.ts`.

| Bucket | Meaning |
|---|---|
| **Total** | all documents in the register |
| **Plan** | not submitted yet; plan date in the future (or no plan date) |
| **1st submit (plan / unplan)** | submitted at least once, with or without a plan date |
| **Remaining** | plan date has passed and it is still not submitted (not submitted on plan) |
| **Approved** | returned A or B |
| **In process** | submitted but not approved yet (1st submit − Approved); includes RC |
| **Pending** | submitted, no reply yet |
| **Overdue** | pending and the due date has passed (a subset of Pending) |

These rules are **assumptions**. Confirm them against ConZol's own definitions before go-live.

### 4.6 Inspection results (Execution page)

Source: the contractors' status file ("Status Update Doc"), imported by `scripts/import-status-update.py`. It has no
dates, so overdue cannot be computed from it.

| Result | Meaning |
|---|---|
| **Done** | inspected and accepted |
| **Ongoing** | inspection in progress |
| **NotYet** | not inspected yet |
| **Reject** | inspected and rejected; the work must be fixed and inspected again |

Register status **Open / Closed** applies to RFIs only (every ITP is Open in the source).

### 4.7 Other data on the dashboard

| Item | Meaning | Why it is on the dashboard |
|---|---|---|
| **Rework** | Work done again because it was wrong (separate database), in man-hours and MB, linked to an NCR where possible. | Real cost of poor quality; part of the preventable cost (NCR + CAR + Rework). |
| **Punchlist** | Items found at the punch walk near completion. **A** = must close before commissioning or for safety · **B** = before handover (TOC, Take Over Certificate) · **C** = minor, can close after handover. | Shows whether a project is ready to hand over. Mock until a source is connected. |
| **Daily Report** | Per project per day: manpower, man-hours, contractors who reported. | Source of actual progress and report compliance. |
| **S-curve** | Cumulative planned % vs actual % by month. The plan is synthetic until the planning module exists, and it is labelled as such. | Measures Delivery: SPI and days behind plan. **No forecast finish** is shown anywhere. |

## 5. Key measures (defined once, in `src/data/metrics.ts`)

| Measure | Definition |
|---|---|
| **SPI** | actual % ÷ planned % at the as-of date |
| **Days behind plan** | the latest progress date minus the date when the plan reached today's actual %. A measurement, not a forecast. |
| **Time lost** | sum of `delayDays` of the quality and change documents, split by type |
| **Quality score** | 100 − 2.5 × open NCR − 4 × open CAR − 1.5 × overdue issues (minimum 0) |
| **Cost of change** | sum of `costMB` of NCR, CAR, FCR, DCR, ECN, VO + rework `costMB`; shown as % of budget |
| **Priority (VP)** | High = days behind > 20 **and** cost > 1.5 % of budget · Medium = one of them · Low = neither. The two are never summed. |

Thresholds are placeholders until the VP agrees them. Change them only in `metrics.ts` and in the `pmd-domain` skill.

## 6. Conventions and rules for agents

- Money is in **MB** (million THB). Dates are ISO and Gregorian. Convert Buddhist-era dates on ingest (`15/09/69` = 2026-09-15).
- Disciplines: **CE** Civil · **ME** Mechanical · **EE** Electrical · **IC** Instrument & Control · **GEN** General / EPS.
- **Never commit real ConZol data** (document IDs, titles, PDFs, exports). Real files go in `data/private/` (git-ignored).
- A KPI is defined **once** in `metrics.ts`. Pages and Greenie read it from there and never re-derive it.
- Show only what a source can back. Label synthetic or mock values on screen.
- Status is a label or value plus a tone, never colour alone. Explanations on screen are in Thai; controls and headers are in English.
- Before saying work is done: `npm run typecheck`, `npm run data:check`, then open the changed pages (`pmd-verify` skill).
