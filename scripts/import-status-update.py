"""Import the contractors' status file ("Status Update Doc *.xlsx") into data/private/inspection.json.

    python scripts/import-status-update.py "C:/path/Status Update Doc 20261214.xlsx"

The output holds REAL document numbers, so it goes to data/private/ (git-ignored) and is never committed.
The Execution page reads it automatically; without it the page shows the fictional mock seed.
Counts are recomputed from the raw register (sheet "Status Inspection"), NOT taken from the "Sum" sheet,
whose formulas have known errors. Needs: pip install openpyxl
"""
import json, re, sys
from pathlib import Path
import openpyxl

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / "data" / "private" / "inspection.json"
# Same company written two ways in the file. An assumption: confirm with the source owner.
ALIASES = {"VK": "VKB", "RS": "RET", "TMT": "3MT"}
PROJECT_CODE = {  # "Sum" sheet project name -> short code used in the register's PROJECT column
    "SKK Separate Grinding": "SKK", "KK4 Satellite Burner": "KK4", "KK5 Cooler Modification": "KK5",
    "KK6 RM2 Material Feeder": "KK6", "SKW LC3 Grinding Cement": "SKW", "STL LC3 Cement TL": "STLLC3",
    "STL New Cemment Transport VCM": "STLNEW", "SLP New Heat Exchanger": "SLP",
}

wb = openpyxl.load_workbook(SRC, data_only=True)
reg, summ = wb["Status Inspection "], wb["Sum"]
canon = lambda c: ALIASES.get(c, c)

records = []
for r in range(11, reg.max_row + 1):
    doc_id = reg[f"D{r}"].value
    if not doc_id:
        continue
    records.append({
        "id": str(doc_id), "title": reg[f"I{r}"].value or "", "projectCode": reg[f"T{r}"].value,
        "kind": reg[f"U{r}"].value, "rawCompany": reg[f"V{r}"].value, "discipline": reg[f"W{r}"].value,
        "registerStatus": reg[f"C{r}"].value, "result": re.sub(r"\s", "", reg[f"X{r}"].value or "").upper(),
    })

# ITP plan per company: header row 4 = company, row 5 = PLAN/ACTUAL, row 6 = ITP.
itp_plan = {}
for c in range(10, 32):
    if reg.cell(5, c).value == "PLAN" and reg.cell(4, c).value:
        itp_plan[canon(reg.cell(4, c).value)] = reg.cell(6, c).value or 0

# "Sum" rows 20-44: project × company with RFI plan (col B); the discipline block that holds numbers gives the discipline.
projects, rfi_plan, discipline = [], [], {}
for r in range(20, 45):
    name, company = summ[f"H{r}"].value, summ[f"J{r}"].value
    if not name:
        continue
    code = PROJECT_CODE[name]
    if code not in [p["code"] for p in projects]:
        projects.append({"code": code, "name": name.split(" ", 1)[1].replace("Cemment", "Cement")})
    if company and company != "-":
        for cols, disc in ((("K", "L"), "ME"), (("M", "N"), "CE"), (("O", "P"), "EE")):
            if any(isinstance(summ[f"{x}{r}"].value, (int, float)) for x in cols):
                discipline[canon(company)] = disc
        plan = summ[f"B{r}"].value or 0
        if plan > 0:
            rfi_plan.append({"projectCode": code, "company": canon(company), "plan": plan})

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({
    "sourceLabel": f"ข้อมูลจริงจาก {SRC.name}", "asOf": "2026-12-14", "projects": projects, "records": records,
    "discipline": discipline, "itpPlan": itp_plan, "rfiPlan": rfi_plan, "aliases": ALIASES,
}, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"wrote {OUT}: {len(records)} records, {len(projects)} projects, {len(rfi_plan)} RFI plan rows")
