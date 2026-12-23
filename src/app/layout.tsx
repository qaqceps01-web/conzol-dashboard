// One page, no sidebar: navy top bar (title · views · project filter), content below. Follows the owner's template.
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { NavLink, Outlet } from "react-router-dom";
import { Greenie } from "@/features/greenie/greenie";
import { AS_OF, HEADER_NOTE } from "@/data/seed";
import { ScopeFilter, ScopeProvider } from "./scope";

export function AppLayout() {
  return (
    <ScopeProvider>
      <Box sx={{ minHeight: "100vh" }}>
        <Box component="header" sx={{ bgcolor: "navy.dark", color: "#fff", position: "sticky", top: 0, zIndex: 10 }}>
          <Stack direction={{ xs: "column", md: "row" }} alignItems={{ md: "center" }} spacing={{ xs: 1.25, md: 3 }} sx={{ px: { xs: 2, md: 3 }, py: 1.75 }}>
            <Box sx={{ minWidth: 0, flexShrink: 1 }}>
              <Typography component="h1" noWrap sx={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.25 }}>Construction Document Tracking</Typography>
              <Typography variant="caption" noWrap component="div" sx={{ fontSize: 10.5, color: alpha("#fff", 0.7), mt: 0.25 }}>
                Executive Dashboard · {HEADER_NOTE} · ณ {AS_OF}
              </Typography>
            </Box>
            <Stack direction="row" spacing={0.5} component="nav" aria-label="Views" sx={{ flexShrink: 0, overflowX: "auto" }}>
              {[{ to: "/", label: "ภาพรวม (Overview)" }, { to: "/documents", label: "Document Status" }, { to: "/engineering", label: "Engineering" }, { to: "/execution", label: "Execution" }].map((t) => (
                <Box
                  key={t.to} component={NavLink} to={t.to} end
                  sx={{
                    px: 2, py: 0.9, borderRadius: 2, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap",
                    color: alpha("#fff", 0.75), textDecoration: "none",
                    "&:hover": { color: "#fff", bgcolor: alpha("#fff", 0.08) },
                    "&.active": { color: "#fff", bgcolor: alpha("#fff", 0.16) },
                  }}
                >
                  {t.label}
                </Box>
              ))}
            </Stack>
            <Box sx={{ flex: 1, display: { xs: "none", md: "block" } }} />
            <Box sx={{ flexShrink: 0, "& .MuiButton-outlined": { color: "#fff", borderColor: alpha("#fff", 0.4) }, "& .MuiIconButton-root": { color: "#fff" }, "& .MuiButton-root": { fontSize: 11, whiteSpace: "nowrap" } }}>
              <ScopeFilter />
            </Box>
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
