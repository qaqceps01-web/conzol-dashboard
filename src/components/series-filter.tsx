// Multi-select chart series filter, matching ProjectFilter: search, "Select all n/N",
// a checkbox list with colour indicator, and a Clear / ตกลง footer.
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

export interface SeriesOption {
  id: string;
  label: string;
  sub?: string;
  color: string;
  kind?: "line" | "bar";
}

export function SeriesFilter({ items, value, onApply, align = "right" }: {
  items: SeriesOption[];
  /** Selected series ids. */
  value: string[];
  onApply: (ids: string[]) => void;
  align?: "left" | "right";
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const all = items.map((x) => x.id);
  const q = query.trim().toLowerCase();
  const found = items.filter((x) => [x.label, x.sub ?? ""].some((v) => v.toLowerCase().includes(q)));
  const foundOn = found.filter((x) => draft.includes(x.id)).length;
  const toggleFound = () => {
    const ids = found.map((x) => x.id);
    setDraft((d) => (foundOn === found.length ? d.filter((id) => !ids.includes(id)) : [...new Set([...d, ...ids])]));
  };
  const toggle = (id: string) => setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const open = (el: HTMLElement) => {
    setDraft(value.filter((id) => all.includes(id)));
    setQuery("");
    setAnchor(el);
  };
  const apply = () => {
    onApply(draft);
    setAnchor(null);
  };
  const activeCount = value.filter((id) => all.includes(id)).length;
  const label = activeCount === all.length
    ? `เส้นกราฟ (${all.length})`
    : activeCount === 1
      ? (items.find((x) => x.id === value[0])?.label ?? "1 เส้น")
      : `เส้นกราฟ (${activeCount}/${all.length})`;

  return (
    <>
      <Button size="small" variant="outlined" startIcon={<FilterAltOutlinedIcon />} aria-haspopup="dialog" aria-expanded={!!anchor} onClick={(e) => open(e.currentTarget)}>
        {label}
      </Button>
      <Popover
        open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: align }} transformOrigin={{ vertical: "top", horizontal: align }}
        slotProps={{
          paper: { role: "dialog", "aria-label": "Filter chart series", sx: { width: 280, maxWidth: "calc(100vw - 22px)", mt: 1, borderRadius: 4, overflow: "hidden" } },
          transition: { onEntered: () => input.current?.focus() },
        }}
      >
        <Box sx={{ p: 2 }}>
          <TextField
            inputRef={input} fullWidth size="small" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาเส้นกราฟ..."
            inputProps={{ "aria-label": "Search chart series" }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment>, sx: { borderRadius: 2.5 } }}
          />
        </Box>
        <Stack direction="row" alignItems="center" spacing={1} component="label" sx={{ px: 1.5, py: 0.75, bgcolor: "grey.50", borderTop: 1, borderBottom: 1, borderColor: "divider", cursor: "pointer" }}>
          <Checkbox size="small" checked={!!found.length && foundOn === found.length} indeterminate={foundOn > 0 && foundOn < found.length} disabled={!found.length} onChange={toggleFound} />
          <Typography variant="body2" sx={{ fontWeight: 700, flexGrow: 1 }}>Select all</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ pr: 1, fontVariantNumeric: "tabular-nums" }}>{draft.length}/{all.length}</Typography>
        </Stack>
        <List dense disablePadding sx={{ maxHeight: "min(266px, 45vh)", overflowY: "auto" }}>
          {found.map((item) => (
            <ListItemButton key={item.id} role="checkbox" aria-checked={draft.includes(item.id)} onClick={() => toggle(item.id)} sx={{ px: 1.5, py: 0.5, gap: 1 }}>
              <Checkbox size="small" tabIndex={-1} checked={draft.includes(item.id)} inputProps={{ "aria-hidden": true }} />
              <Box
                sx={item.kind === "bar"
                  ? { width: 8, height: 8, borderRadius: "2px", bgcolor: item.color, opacity: 0.45, flexShrink: 0 }
                  : { width: 7, height: 7, borderRadius: "50%", bgcolor: item.color, flexShrink: 0 }}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{item.label}</Typography>
                {item.sub ? <Typography variant="body2" color="text.secondary" noWrap>{item.sub}</Typography> : null}
              </Box>
            </ListItemButton>
          ))}
          {found.length ? null : <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 3 }}>ไม่พบเส้นกราฟที่ตรงกับ “{query}”</Typography>}
        </List>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1.25, bgcolor: "grey.50", borderTop: 1, borderColor: "divider" }}>
          <Button color="inherit" onClick={() => setDraft([])} sx={{ fontWeight: 700 }}>Clear</Button>
          <Button variant="contained" disabled={!draft.length} onClick={apply} sx={{ px: 3, fontWeight: 700 }}>ตกลง</Button>
        </Stack>
      </Popover>
    </>
  );
}
