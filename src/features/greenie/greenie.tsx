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
import { useEffect, useRef, useState } from "react";
import { SUGGESTIONS, answer } from "./answer";

const GREEN = "#15803D";

export function GreenieAvatar({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 9c-2-5-7-6-10-5 1 4 4 7 10 5z" fill="#65A30D" />
      <path d="M24 9c2-5 7-6 10-5-1 4-4 7-10 5z" fill="#84CC16" />
      <circle cx="24" cy="27" r="17" fill="#4ADE80" />
      <circle cx="18" cy="26" r="5" fill="#fff" stroke="#14532D" strokeWidth="1.6" />
      <circle cx="30" cy="26" r="5" fill="#fff" stroke="#14532D" strokeWidth="1.6" />
      <path d="M23 26h2" stroke="#14532D" strokeWidth="1.6" />
      <circle cx="18.5" cy="26.5" r="2" fill="#14532D" />
      <circle cx="30.5" cy="26.5" r="2" fill="#14532D" />
      <path d="M19 34c3 2.5 7 2.5 10 0" stroke="#14532D" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

type Msg = { from: "bot" | "me"; text: string };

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
        <ButtonBase
          onClick={() => setOpen(true)}
          aria-label="Ask Greenie"
          sx={{
            position: "fixed", right: 17, bottom: 17, zIndex: 1300, borderRadius: 3, flexDirection: "column", px: 1.5, py: 1,
            bgcolor: "primary.main", color: "#fff", boxShadow: "0 6px 17px rgba(11,77,139,0.35)", "&:hover": { bgcolor: "primary.dark" },
          }}
        >
          <Box sx={{ bgcolor: "#fff", borderRadius: 2, p: 0.25, display: "flex" }}><GreenieAvatar size={40} /></Box>
          <Typography sx={{ fontSize: 8.5, fontWeight: 700, mt: 0.5 }}>Ask Greenie</Typography>
        </ButtonBase>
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
