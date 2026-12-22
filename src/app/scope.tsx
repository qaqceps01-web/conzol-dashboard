// Global project scope: Plant → Category → Project (cascading). Every page reads it through useScope().
// It only selects which projects are shown; KPI values still come from metrics.ts.
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { HEALTH, type ProjectHealth } from "@/data/metrics";
import { PLANTS, PROJECT_CATEGORIES } from "@/data/types";

export interface Scope {
  plants: string[];
  categories: string[];
  codes: string[];
}
const EMPTY: Scope = { plants: [], categories: [], codes: [] };
const KEY = "pmd.scope.v1";

const ALL = HEALTH.map((h) => h.project);
// Owner's order (SLP, STL, SKK, SKW, STS, External Customer), only plants that have projects.
export const ALL_PLANTS: string[] = PLANTS.map((p) => p.code).filter((c) => ALL.some((p) => p.plant === c));
const plantLabel = (code: string) => {
  const p = PLANTS.find((x) => x.code === code);
  return !p ? code : p.code === "EXT" ? p.name : `${p.name} ${p.code}`;
};
/** Register order (13, 17, 18 … 291, 292 …) for the real list; seed order otherwise. */
const byNo = (a: { no?: string }, b: { no?: string }) => (a.no && b.no ? parseInt(a.no, 10) - parseInt(b.no, 10) : 0);

const matchPlant = (s: Scope) => (p: (typeof ALL)[number]) => !s.plants.length || s.plants.includes(p.plant);
const matchCat = (s: Scope) => (p: (typeof ALL)[number]) => !s.categories.length || s.categories.includes(p.category);

export function availableCategories(s: Scope) {
  const here = new Set<string>(ALL.filter(matchPlant(s)).map((p) => p.category));
  return PROJECT_CATEGORIES.filter((c): boolean => here.has(c)) as string[];
}
export function availableProjects(s: Scope) {
  return ALL.filter((p) => matchPlant(s)(p) && matchCat(s)(p)).sort(byNo);
}
/** Drop downstream choices that no longer fit the upstream ones. */
function prune(s: Scope): Scope {
  const cats = availableCategories(s);
  const categories = s.categories.filter((c) => cats.includes(c));
  const projs = availableProjects({ ...s, categories }).map((p) => p.code);
  return { plants: s.plants, categories, codes: s.codes.filter((c) => projs.includes(c)) };
}

interface ScopeCtx {
  scope: Scope;
  setScope: (s: Scope) => void;
  /** Projects in scope, in focus order (HEALTH order). */
  health: ProjectHealth[];
  codes: string[];
  inScope: (code: string) => boolean;
  active: boolean;
}
const Ctx = createContext<ScopeCtx | null>(null);

function load(): Scope {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const s = JSON.parse(raw) as Scope;
    return prune({ plants: s.plants ?? [], categories: s.categories ?? [], codes: s.codes ?? [] });
  } catch {
    return EMPTY;
  }
}

export function ScopeProvider({ children }: { children: ReactNode }) {
  const [scope, setRaw] = useState<Scope>(load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(scope));
  }, [scope]);
  const value = useMemo<ScopeCtx>(() => {
    const projs = availableProjects(scope).filter((p) => !scope.codes.length || scope.codes.includes(p.code));
    const set = new Set(projs.map((p) => p.code));
    return {
      scope,
      setScope: (s) => setRaw(prune(s)),
      health: HEALTH.filter((h) => set.has(h.project.code)),
      codes: HEALTH.map((h) => h.project.code).filter((c) => set.has(c)),
      inScope: (c) => set.has(c),
      active: set.size !== HEALTH.length,
    };
  }, [scope]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useScope() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useScope must be used inside <ScopeProvider>");
  return c;
}

function Group({ title, items, selected, onToggle, onClear }: {
  title: string; items: { value: string; label: string; sub?: string }[]; selected: string[];
  onToggle: (v: string) => void; onClear: () => void;
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
        <Typography variant="overline" color="text.secondary">{title}</Typography>
        {selected.length ? <Link component="button" variant="caption" onClick={onClear}>Clear</Link> : (
          <Typography variant="caption" color="text.disabled">All</Typography>
        )}
      </Stack>
      <Stack sx={{ maxHeight: 224, overflow: "auto", pr: 0.5 }}>
        {items.map((i) => (
          <FormControlLabel
            key={i.value}
            sx={{ mx: 0, alignItems: "flex-start", "& .MuiCheckbox-root": { p: 0.5, mr: 0.5 } }}
            control={<Checkbox size="small" checked={selected.includes(i.value)} onChange={() => onToggle(i.value)} />}
            label={
              <Box sx={{ pt: 0.4 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3 }}>{i.label}</Typography>
                {i.sub ? <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2, display: "block" }}>{i.sub}</Typography> : null}
              </Box>
            }
          />
        ))}
      </Stack>
    </Box>
  );
}

/** Top-bar control: button with the current scope, popover with three cascading checkbox groups. */
export function ScopeFilter() {
  const { scope, setScope, codes, active } = useScope();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const cats = availableCategories(scope);
  const projs = availableProjects(scope);
  const parts = [scope.plants.join(", "), scope.categories.join(", ")].filter(Boolean);
  const label = active ? `${parts.length ? parts.join(" · ") + " · " : ""}${codes.length}/${HEALTH.length} projects` : `All projects (${HEALTH.length})`;
  return (
    <>
      <Stack direction="row" alignItems="center" spacing={0.25} sx={{ minWidth: 0 }}>
        <Button
          variant={active ? "contained" : "outlined"}
          size="small"
          startIcon={<FilterAltOutlinedIcon />}
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-haspopup="dialog"
          sx={{ maxWidth: { xs: 200, sm: 360 }, justifyContent: "flex-start", "& .label": { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }}
        >
          <span className="label">{label}</span>
        </Button>
        {active ? (
          <Tooltip title="Show all projects">
            <IconButton size="small" onClick={() => setScope({ plants: [], categories: [], codes: [] })} aria-label="Reset project filter">
              <CloseOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : null}
      </Stack>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{ paper: { sx: { mt: 1, p: 2, width: { xs: "calc(100vw - 22px)", sm: 640 }, boxShadow: "0 8px 22px rgba(16,24,40,0.18)" } } }}
      >
        <Typography variant="subtitle2">Project filter</Typography>
        <Typography variant="caption" color="text.secondary">
          เลือกโรงงาน → ประเภท → โครงการ (ไม่เลือก = ทั้งหมด) · ใช้กับทุกหน้า
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "0.8fr 0.8fr 1.4fr" }, gap: 2, mt: 1.5 }}>
          <Group
            title="Plant"
            items={ALL_PLANTS.map((p) => ({ value: p, label: plantLabel(p), sub: `${ALL.filter((x) => x.plant === p).length} projects` }))}
            selected={scope.plants}
            onToggle={(v) => setScope({ ...scope, plants: toggle(scope.plants, v) })}
            onClear={() => setScope({ ...scope, plants: [] })}
          />
          <Group
            title="Category"
            items={cats.map((c) => ({ value: c, label: c, sub: `${ALL.filter((x) => x.category === c && (!scope.plants.length || scope.plants.includes(x.plant))).length} projects` }))}
            selected={scope.categories}
            onToggle={(v) => setScope({ ...scope, categories: toggle(scope.categories, v) })}
            onClear={() => setScope({ ...scope, categories: [] })}
          />
          <Group
            title="Project"
            items={projs.map((p) => ({ value: p.code, label: p.code, sub: p.no ? `${p.no}. ${p.name}` : p.name }))}
            selected={scope.codes}
            onToggle={(v) => setScope({ ...scope, codes: toggle(scope.codes, v) })}
            onClear={() => setScope({ ...scope, codes: [] })}
          />
        </Box>
        <Divider sx={{ my: 1.5 }} />
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="caption" color="text.secondary">กำลังแสดง {codes.length} / {HEALTH.length} โครงการ</Typography>
          <Stack direction="row" spacing={1}>
            <Button size="small" onClick={() => setScope({ plants: [], categories: [], codes: [] })} disabled={!active}>Reset</Button>
            <Button size="small" variant="contained" onClick={() => setAnchor(null)}>Done</Button>
          </Stack>
        </Stack>
      </Popover>
    </>
  );
}
