// Portfolio heatmap (treemap): tile area = project budget, tile tone = priority level, tile text = budget, money lost (MB)
// and days behind plan. Clicking a tile selects that project in the Projects table.
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import { useEffect, useMemo, useRef, useState } from "react";
import { LEVEL_COLOUR_TH, LEVEL_LABEL, LEVEL_RULE, fmtMB, levelOf, type Level, type ProjectHealth } from "@/data/metrics";

interface Rect { x: number; y: number; w: number; h: number }
interface Item { key: string; a: number }

/** Squarified treemap (Bruls et al.): lays items (sorted by area, desc) into the rect, keeping tiles near-square. */
function squarify(items: Item[], r: Rect, out: Record<string, Rect>) {
  if (!items.length || r.w <= 0 || r.h <= 0) return;
  const short = Math.min(r.w, r.h);
  const worst = (row: Item[]) => {
    const s = row.reduce((t, i) => t + i.a, 0);
    const max = Math.max(...row.map((i) => i.a)), min = Math.min(...row.map((i) => i.a));
    return Math.max((short * short * max) / (s * s), (s * s) / (short * short * min));
  };
  const row: Item[] = [];
  let k = 0;
  while (k < items.length && (!row.length || worst([...row, items[k]!]) <= worst(row))) row.push(items[k++]!);
  const sum = row.reduce((t, i) => t + i.a, 0);
  if (r.w >= r.h) {
    const cw = sum / r.h;
    let y = r.y;
    for (const i of row) { const h = i.a / cw; out[i.key] = { x: r.x, y, w: cw, h }; y += h; }
    squarify(items.slice(k), { x: r.x + cw, y: r.y, w: r.w - cw, h: r.h }, out);
  } else {
    const rh = sum / r.w;
    let x = r.x;
    for (const i of row) { const w = i.a / rh; out[i.key] = { x, y: r.y, w, h: rh }; x += w; }
    squarify(items.slice(k), { x: r.x, y: r.y + rh, w: r.w, h: r.h - rh }, out);
  }
}

/** Thin gutter so tile area stays proportional to budget. */
const GAP = 2;
/** Original EPS status colours (theme palette), one per priority level; the legend and tooltip name the level. */
const TONE: Record<Level, { bg: string; ink: string }> = {
  high: { bg: "error.main", ink: "#FFFFFF" },
  medium: { bg: "warning.main", ink: "#451A03" },
  low: { bg: "success.dark", ink: "#FFFFFF" },
};

export function PortfolioHeatmap({ list, selected, onPick, height = 294, problems }: {
  list: ProjectHealth[];
  selected?: string;
  onPick: (code: string) => void;
  height?: number;
  /** Where the money went (for the tooltip). */
  problems: (h: ProjectHealth) => { name: string; mb: number }[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.max(200, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rects = useMemo(() => {
    const total = list.reduce((t, h) => t + h.project.budgetMB, 0) || 1;
    const items = [...list].sort((a, b) => b.project.budgetMB - a.project.budgetMB).map((h) => ({ key: h.project.code, a: (h.project.budgetMB / total) * width * height }));
    const out: Record<string, Rect> = {};
    squarify(items, { x: 0, y: 0, w: width, h: height }, out);
    return out;
  }, [list, width, height]);

  return (
    <Box>
    <Box ref={ref} role="group" aria-label="Portfolio heatmap: tile size = budget, colour = priority" sx={{ position: "relative", width: "100%", height, bgcolor: "navy.dark", borderRadius: "3px", overflow: "hidden" }}>
      {list.map((h) => {
        const r = rects[h.project.code];
        if (!r) return null;
        const lv = levelOf(h);
        const t = TONE[lv];
        const w = r.w - GAP, hh = r.h - GAP;
        const roomy = w >= 77 && hh >= 72; // code + budget + % of plan; smaller tiles: code + budget
        const tall = roomy && hh >= (w < 105 ? 94 : 116); // room for lost MB + delay lines too
        const small = w >= 36 && hh >= 24;
        const sel = selected === h.project.code;
        const probs = problems(h);
        return (
          <Tooltip
            key={h.project.code}
            title={
              <Box sx={{ fontSize: 9, lineHeight: 1.5 }}>
                <b>{h.project.code}</b> · {h.project.name}<br />
                Priority {LEVEL_LABEL[lv]} ({LEVEL_COLOUR_TH[lv]}) · งบ {h.project.budgetMB.toLocaleString()} MB<br />
                งานจริง {h.actual.toFixed(0)}% ÷ แผน {h.plan.toFixed(0)}% = <b>ทำได้ {Math.round(h.spi * 100)}% ของแผน</b><br />
                Additional Cost +{fmtMB(h.costTotal)} MB{probs.length ? ` · ${probs.map((p) => `${p.name} ${fmtMB(p.mb)}`).join(" · ")}` : ""}<br />
                {h.behindDays ? `${h.behindDays} days late` : "On plan"}
                {h.reasons.length ? <><br />{h.reasons.join(" · ")}</> : null}
                <br /><i>คลิกเพื่อดูเฉพาะโครงการนี้ในตาราง</i>
              </Box>
            }
          >
            <ButtonBase
              onClick={() => onPick(h.project.code)}
              aria-pressed={sel}
              aria-label={`${h.project.code}, ${LEVEL_LABEL[lv]}, budget ${h.project.budgetMB} MB, additional cost ${fmtMB(h.costTotal)} MB, delay ${h.behindDays} days`}
              sx={{
                position: "absolute", left: r.x, top: r.y, width: w, height: hh, borderRadius: 0,
                bgcolor: t.bg, color: t.ink, overflow: "hidden",
                flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center",
                p: tall ? 1.5 : roomy ? 0.5 : 0.25,
                boxShadow: sel ? "inset 0 0 0 2px #FFFFFF, 0 7px 17px rgba(16,24,40,0.35)" : "none",
                zIndex: sel ? 2 : 0, opacity: selected && !sel ? 0.5 : 1,
                transition: "filter 140ms, box-shadow 220ms cubic-bezier(0.16,1,0.3,1)",
                "&:hover": { filter: "brightness(1.08)" },
                "&.Mui-focusVisible": { boxShadow: "inset 0 0 0 2px #FFFFFF" },
              }}
            >
              {small ? (
                <>
                  <Typography noWrap sx={{ maxWidth: "100%", fontSize: roomy ? Math.round(Math.min(17.5, Math.max(11, w / 12))) : w < 49 ? 8 : 8, fontWeight: 600, lineHeight: 1.2, color: "inherit", letterSpacing: roomy ? "0.01em" : 0 }}>{h.project.code}</Typography>
                  <Typography noWrap sx={{ maxWidth: "100%", mt: roomy ? 0.75 : 0.25, fontSize: roomy ? Math.round(Math.min(17.5, Math.max(12.5, w / 12))) : w < 49 ? 8 : 8.5, fontWeight: roomy ? 500 : 600, lineHeight: 1.15, color: "inherit", fontVariantNumeric: "tabular-nums" }}>
                    {roomy ? <Box component="span" sx={{ fontSize: "0.9em", fontWeight: 600, mr: 0.5 }}></Box> : null}
                    {h.project.budgetMB.toLocaleString()}
                    <Box component="span" sx={{ fontSize: roomy ? "0.8em" : "0.85em", fontWeight: 600, ml: 0.4 }}>MB</Box>
                  </Typography>
                  {roomy ? (
                    <Box sx={{ mt: 0.75, fontSize: w < 105 ? 9 : 11, fontWeight: 550, lineHeight: 1.45, opacity: 0.92, fontVariantNumeric: "tabular-nums", maxWidth: "100%", "& > div": { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }}>
                      <div>{Math.round(h.spi * 100)}% ของแผน</div>
                      {tall ? <div>+ {fmtMB(h.costTotal)} MB</div> : null}
                      {tall ? <div>{h.behindDays ? `Delay ${h.behindDays} days` : "On plan"}</div> : null}
                    </Box>
                  ) : null}
                </>
              ) : null}
            </ButtonBase>
          </Tooltip>
        );
      })}
    </Box>
    <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="flex-end" useFlexGap sx={{ mt: 1, flexWrap: "wrap" }}>
      <Typography variant="caption" color="text.secondary">ขนาดช่อง = งบโครงการ · สี = งานจริง ÷ แผน · +MB = Additional Cost จาก NCR · CAR · เอกสารเปลี่ยนแปลง · Rework · ช้า = จำนวนวันที่ล่าช้า ณ วันนี้</Typography>
      {(["high", "medium", "low"] as Level[]).map((lv) => (
        <Stack key={lv} direction="row" spacing={0.5} alignItems="center">
          <Box sx={{ width: 8, height: 8, bgcolor: TONE[lv].bg }} />
          <Tooltip title={LEVEL_RULE[lv]}><Typography variant="caption" color="text.secondary">{LEVEL_COLOUR_TH[lv]} · {LEVEL_LABEL[lv]}</Typography></Tooltip>
        </Stack>
      ))}
    </Stack>
    </Box>
  );
}
