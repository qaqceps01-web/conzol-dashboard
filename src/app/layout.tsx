// One page, no sidebar: navy top bar (title · project filter · quick links), content below. Follows the owner's template.
import LaunchOutlinedIcon from "@mui/icons-material/LaunchOutlined";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { NavLink, Outlet } from "react-router-dom";
import { Greenie } from "@/features/greenie/greenie";
import { AS_OF, REAL_PROJECTS } from "@/data/seed";
import { ScopeFilter, ScopeProvider } from "./scope";

const LINKS = [
  { label: "Daily Report", href: "https://example.invalid/daily-report" },
  { label: "ConZol", href: "https://example.invalid/conzol" },
  { label: "Planning", href: "https://example.invalid/planning" },
];

export function AppLayout() {
  return (
    <ScopeProvider>
      <Box sx={{ minHeight: "100vh" }}>
        <Box component="header" sx={{ bgcolor: "navy.dark", color: "#fff", position: "sticky", top: 0, zIndex: 10 }}>
          <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} spacing={{ xs: 1.25, md: 3 }} sx={{ px: { xs: 2, md: 3 }, py: 1.5 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h1" sx={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.25 }}>Construction Document Tracking</Typography>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: alpha("#fff", 0.7) }}>Executive Dashboard · {REAL_PROJECTS?.length ? "รายชื่อโครงการจริง · ตัวเลขเป็นข้อมูลตัวอย่าง (mock)" : "ข้อมูลตัวอย่าง (mock data)"} · ณ {AS_OF}</Typography>
            </Box>
            <Stack direction="row" spacing={0.5} component="nav" aria-label="Views">
              {[{ to: "/", label: "ภาพรวม (Overview)" }, { to: "/documents", label: "Document Status" }, { to: "/engineering", label: "Engineering" }, { to: "/execution", label: "Execution" }].map((t) => (
                <Box
                  key={t.to} component={NavLink} to={t.to} end
                  sx={{ px: 2, py: 0.9, borderRadius: 2, fontSize: 12, fontWeight: 600, color: alpha("#fff", 0.75), textDecoration: "none", "&:hover": { color: "#fff", bgcolor: alpha("#fff", 0.08) }, "&.active": { color: "#fff", bgcolor: alpha("#fff", 0.16) } }}
                >
                  {t.label}
                </Box>
              ))}
            </Stack>
            <Box sx={{ flex: 1 }} />
            <Stack direction="row" spacing={2} alignItems="center" useFlexGap sx={{ flexWrap: "wrap" }}>
              {LINKS.map((l) => (
                <Link key={l.label} href={l.href} target="_blank" rel="noreferrer" underline="hover" sx={{ color: alpha("#fff", 0.8), fontSize: 11, display: "inline-flex", alignItems: "center", gap: 0.5 }}>
                  {l.label}<LaunchOutlinedIcon sx={{ fontSize: 12 }} />
                </Link>
              ))}
              <Box sx={{ "& .MuiButton-outlined": { color: "#fff", borderColor: alpha("#fff", 0.4) }, "& .MuiIconButton-root": { color: "#fff" }, "& .MuiButton-root": { fontSize: 11 } }}>
                <ScopeFilter />
              </Box>
            </Stack>
          </Stack>
        </Box>
        <Box component="main" sx={{ p: { xs: 2, md: 3 } }}>
          <Outlet />
        </Box>
        <Greenie />
      </Box>
    </ScopeProvider>
  );
}
