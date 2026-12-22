import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/app/layout";
import { theme } from "@/app/theme/theme";
import { EngineeringPage } from "@/pages/engineering";
import { ExecutionPage } from "@/pages/execution";
import { DocumentStatusPage, OverviewPage } from "@/pages/overview";

// Single-page executive dashboard: every detail opens in a dialog on this page.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <HashRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="documents" element={<DocumentStatusPage />} />
            <Route path="engineering" element={<EngineeringPage />} />
            <Route path="execution" element={<ExecutionPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ThemeProvider>
  </StrictMode>,
);
