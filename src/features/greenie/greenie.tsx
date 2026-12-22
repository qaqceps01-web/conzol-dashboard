import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import greenieIcon from "@/assets/greenie.png";
import { SUGGESTIONS, answer } from "./answer";

const GREEN = "#15803D";

/** The owner's Greenie mascot (same image as the launcher). */
export function GreenieAvatar({ size = 40 }: { size?: number }) {
  return <Box component="img" src={greenieIcon} alt="" sx={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />;
}

type Msg = { from: "bot" | "me"; text: string };

// Launcher = mascot icon only, and it can be dragged out of the way (owner: it covered the Overdue column).
// Position = distance from the bottom-right corner, kept between visits.
const POS_KEY = "pmd.greenie.pos.v1";
const ICON = 56;
type Pos = { right: number; bottom: number };
function loadPos(): Pos {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) ?? "") as Pos;
    if (Number.isFinite(p.right) && Number.isFinite(p.bottom)) return p;
  } catch { /* default */ }
  return { right: 17, bottom: 17 };
}
const clampPos = (p: Pos): Pos => ({
  right: Math.min(Math.max(4, p.right), window.innerWidth - ICON - 4),
  bottom: Math.min(Math.max(4, p.bottom), window.innerHeight - ICON - 4),
});

function Launcher({ onOpen }: { onOpen: () => void }) {
  const [pos, setPos] = useState<Pos>(() => clampPos(loadPos()));
  const drag = useRef<{ x: number; y: number; start: Pos; moved: boolean } | null>(null);
  useEffect(() => {
    const fit = () => setPos((p) => clampPos(p));
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: pos, moved: false };
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return; // a small wobble is still a click
    d.moved = true;
    setPos(clampPos({ right: d.start.right - dx, bottom: d.start.bottom - dy }));
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) localStorage.setItem(POS_KEY, JSON.stringify(pos));
    else onOpen();
  };
  return (
    <Tooltip title="Ask Greenie · ลากเพื่อย้ายตำแหน่ง" placement="left">
      <ButtonBase
        onPointerDown={down} onPointerMove={move} onPointerUp={up}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
        aria-label="Ask Greenie"
        sx={{
          position: "fixed", right: pos.right, bottom: pos.bottom, zIndex: 1300, width: ICON, height: ICON, borderRadius: "50%",
          bgcolor: "#fff", border: `2px solid ${GREEN}`, boxShadow: "0 6px 17px rgba(21,128,61,0.35)", overflow: "hidden",
          cursor: "grab", touchAction: "none", "&:active": { cursor: "grabbing" }, "&:hover": { transform: "scale(1.05)" },
          transition: "transform 140ms", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
        }}
      >
        <Box component="img" src={greenieIcon} alt="" draggable={false} sx={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
      </ButtonBase>
    </Tooltip>
  );
}

export function Greenie() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "bot", text: "สวัสดีครับ! ผม Greenie พร้อมช่วยตอบคำถามด้าน QAQC และสถานะโครงการให้คุณครับ" }]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  const ask = (q: string) => {
    if (!q.trim()) return;
    setMsgs((m) => [...m, { from: "me", text: q }, { from: "bot", text: answer(q) }]);
    setInput("");
  };

  return (
    <>
      {!open ? (
        <Launcher onOpen={() => setOpen(true)} />
      ) : (
        <Paper
          role="dialog" aria-label="Greenie AI assistant"
          sx={{
            position: "fixed", right: { xs: 8, sm: 24 }, bottom: { xs: 8, sm: 24 }, zIndex: 1300,
            width: { xs: "calc(100vw - 11px)", sm: 400 }, height: 392, maxHeight: "calc(100vh - 34px)",
            display: "flex", flexDirection: "column", border: `2px solid ${GREEN}55`, borderRadius: 4,
            boxShadow: "0 11px 28px rgba(16,24,40,0.22)", overflow: "hidden",
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: "divider" }}>
            <GreenieAvatar size={40} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ color: GREEN, lineHeight: 1.2 }}>Greenie</Typography>
              <Typography variant="caption" color="text.secondary">AI Assistant for EPS QAQC</Typography>
            </Box>
            <IconButton onClick={() => setOpen(false)} aria-label="Close Greenie"><CloseOutlinedIcon /></IconButton>
          </Stack>
          <Box sx={{ flex: 1, overflow: "auto", p: 2, display: "flex", flexDirection: "column", gap: 1.25, bgcolor: "grey.50" }}>
            {msgs.map((m, i) => (
              <Box
                key={i}
                sx={{
                  alignSelf: m.from === "me" ? "flex-end" : "flex-start", maxWidth: "88%", whiteSpace: "pre-line",
                  px: 1.75, py: 1.25, borderRadius: 3, fontSize: 10, lineHeight: 1.55,
                  bgcolor: m.from === "me" ? "primary.main" : "background.paper",
                  color: m.from === "me" ? "#fff" : "text.primary",
                  border: m.from === "me" ? 0 : 1, borderColor: "divider",
                }}
              >
                {m.text}
              </Box>
            ))}
            {msgs.length <= 1 ? (
              <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: "wrap" }}>
                {SUGGESTIONS.map((s) => (
                  <Chip key={s} label={s} size="small" variant="outlined" onClick={() => ask(s)} sx={{ fontWeight: 500 }} />
                ))}
              </Stack>
            ) : null}
            <div ref={end} />
          </Box>
          <Stack
            component="form" direction="row" spacing={1} alignItems="center"
            onSubmit={(e) => { e.preventDefault(); ask(input); }}
            sx={{ m: 1.5, px: 1.5, py: 0.5, border: 1, borderColor: "divider", borderRadius: 999 }}
          >
            <InputBase value={input} onChange={(e) => setInput(e.target.value)} placeholder="พิมพ์คำถามของคุณ..." sx={{ flex: 1, fontSize: 10 }} inputProps={{ "aria-label": "Ask Greenie" }} />
            <IconButton type="submit" aria-label="Send" sx={{ bgcolor: GREEN, color: "#fff", width: 24, height: 24, "&:hover": { bgcolor: "#166534" } }}>
              <SendOutlinedIcon sx={{ fontSize: 12 }} />
            </IconButton>
          </Stack>
          <Typography variant="caption" color="text.disabled" sx={{ textAlign: "center", pb: 1 }}>
            Prototype: ตอบจากข้อมูลตัวอย่างในระบบ (ยังไม่ได้เชื่อม AI จริง)
          </Typography>
        </Paper>
      )}
    </>
  );
}
