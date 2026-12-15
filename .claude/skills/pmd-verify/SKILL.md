---
name: pmd-verify
description: Verification checklist for the EPS Project Control platform. Covers the typecheck, the data sanity script, the production build, and opening every changed page and drill-down in a browser with no console errors. Use before claiming any change is done, and when the dev server or the install misbehaves on OneDrive.
---

# Verify before "done"

1. `npm run typecheck`: must exit 0.
2. `npm run data:check`: read the table. Do the RAG mixes still make sense, and are there no duplicate IDs?
   If you changed thresholds, update the `pmd-domain` table too.
3. `npm run build`: must succeed. The >500 kB chunk warning is known (the MUI X bundle) and does not block.
4. `npm run dev` → open http://localhost:5180 and check each **changed** page at desktop width (1440) and at phone
   width (390). Also check:
   - Overview: click a focus-map bubble and a scorecard row → the project page opens.
   - Project: every tab renders, and the S-curve shows plan and actual (no forecast line).
   - Document Status: click an Overdue count → the dialog lists the matching documents.
   - Quality & Change: click a row → the drawer shows the OCR fields and the links.
   - Greenie: open it, click a suggestion, and get an answer.
   - The browser console shows **no errors**. A Playwright script that screenshots each route is the fastest way;
     the `webapp-testing` skill covers it.
5. There are no unit tests yet. Say so; do not imply coverage.

## Known environment issues
- **Use npm, not bun.** On OneDrive, bun's hard-link install creates empty `node_modules/@mui/*` folders.
- The npm `allow-scripts` warning about the esbuild postinstall is harmless (the platform binary comes from optional deps).
