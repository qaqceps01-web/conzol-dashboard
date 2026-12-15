// Multi-select project filter, after the owner's reference: search, "Select all n/N", a checkbox list
// (colour dot, code, name, document count) and a Clear / ตกลง footer. An empty value means all projects.
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import InputAdornment from "@mui/material/InputAdornment";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useRef, useState } from "react";
import { CHART_SERIES } from "@/app/theme/theme";
import { PROJECTS } from "@/data/seed";
import type { Project } from "@/data/types";

/** One colour per project, fixed by the project itself so it does not move when the list is filtered. */
const dotColor = (code: string) => CHART_SERIES[Math.max(0, PROJECTS.findIndex((p) => p.code === code)) % CHART_SERIES.length];

export function ProjectFilter({ projects, value, count, onApply }: {
  projects: Project[];
  /** Chosen project codes. Empty = all. */
  value: string[];
  /** Documents of one project, shown at the right of its row. */
  count: (code: string) => number;
  onApply: (codes: string[]) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const all = projects.map((p) => p.code);
  const q = query.trim().toLowerCase();
  const found = [...projects]
    .sort((a, b) => a.code.localeCompare(b.code))
    .filter((p) => [p.code, p.name, p.plant, p.category, p.pm].some((v) => v.toLowerCase().includes(q)));
  // "Select all" works on what the search shows.
  const foundOn = found.filter((p) => draft.includes(p.code)).length;
  const toggleFound = () => {
    const codes = found.map((p) => p.code);
    setDraft((d) => (foundOn === found.length ? d.filter((c) => !codes.includes(c)) : [...new Set([...d, ...codes])]));
  };
  const toggle = (code: string) => setDraft((d) => (d.includes(code) ? d.filter((c) => c !== code) : [...d, code]));
  const open = (el: HTMLElement) => {
    setDraft(value.length ? value : all);
    setQuery("");
    setAnchor(el);
  };
  const apply = () => {
    onApply(draft.length === all.length ? [] : draft);
    setAnchor(null);
  };
  const label = !value.length ? `All projects (${projects.length})` : value.length === 1 ? value[0] : `${value.length} projects`;

  return (
    <>
      <Button size="small" variant="outlined" startIcon={<FilterAltOutlinedIcon />} aria-haspopup="dialog" aria-expanded={!!anchor} onClick={(e) => open(e.currentTarget)}>
        {label}
      </Button>
      <Popover
        open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: { role: "dialog", "aria-label": "Filter projects", sx: { width: 400, maxWidth: "calc(100vw - 32px)", mt: 1, borderRadius: 4, overflow: "hidden" } },
          transition: { onEntered: () => input.current?.focus() },
        }}
      >
        <Box sx={{ p: 2 }}>
          <TextField
            inputRef={input} fullWidth size="small" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาโครงการ..."
            inputProps={{ "aria-label": "Search projects" }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment>, sx: { borderRadius: 2.5 } }}
          />
        </Box>
        <Stack direction="row" alignItems="center" spacing={1} component="label" sx={{ px: 1.5, py: 0.75, bgcolor: "grey.50", borderTop: 1, borderBottom: 1, borderColor: "divider", cursor: "pointer" }}>
          <Checkbox size="small" checked={!!found.length && foundOn === found.length} indeterminate={foundOn > 0 && foundOn < found.length} disabled={!found.length} onChange={toggleFound} />
          <Typography variant="body2" sx={{ fontWeight: 700, flexGrow: 1 }}>Select all</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ pr: 1, fontVariantNumeric: "tabular-nums" }}>{draft.length}/{all.length}</Typography>
        </Stack>
        <List dense disablePadding sx={{ maxHeight: "min(380px, 45vh)", overflowY: "auto" }}>
          {found.map((p) => (
            <ListItemButton key={p.code} role="checkbox" aria-checked={draft.includes(p.code)} onClick={() => toggle(p.code)} sx={{ px: 1.5, py: 0.5, gap: 1 }}>
              <Checkbox size="small" tabIndex={-1} checked={draft.includes(p.code)} inputProps={{ "aria-hidden": true }} />
              <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: dotColor(p.code), flexShrink: 0 }} />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{p.code}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap>{p.name}</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, whiteSpace: "nowrap", pr: 0.5 }}>{count(p.code).toLocaleString()} รายการ</Typography>
            </ListItemButton>
          ))}
          {found.length ? null : <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 3 }}>ไม่พบโครงการที่ตรงกับ “{query}”</Typography>}
        </List>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.25, bgcolor: "grey.50", borderTop: 1, borderColor: "divider" }}>
          <Button color="inherit" onClick={() => setDraft([])} sx={{ fontWeight: 700 }}>Clear</Button>
          <Button variant="contained" disabled={!draft.length} onClick={apply} sx={{ px: 3, fontWeight: 700 }}>ตกลง</Button>
        </Stack>
      </Popover>
    </>
  );
}
