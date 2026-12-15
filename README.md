# Conzol Dashboard — EPS Project Control (Quality · Cost · Delivery)

Executive dashboard that joins ConZol document data, quality (NCR/CAR), change documents (FCR/DCR/ECN/VO),
cost and delivery progress for 16 projects. Two pages: **Overview** and **Document Status**.

All data is **mock seed data** (as of 2026-11-30). Real ConZol data must never be committed; put it in `data/private/` (git-ignored).

```
npm install
npm run dev          # http://localhost:5180
npm run typecheck
npm run build        # typecheck + production build to dist/
npm run data:check   # prints computed health of every project
```

Stack: Vite 6 · React 19 · TypeScript · MUI 7 · MUI X Charts/DataGrid 8 · react-router 7 (HashRouter).
Project rules and domain notes are in `CLAUDE.md` and `.claude/skills/`.
