// Execution phase: split into 2 clean views —
//   1. Visualization — purpose-built charts for Control (ITP/RFI), Quality (NCR/CAR), Change (FCR/DCR/ECN/VO), Punchlist (A/B/C)
//   2. Detail        — uniform Project × Discipline tables for all 4 families with click-to-drill-down
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { ExecutionDetail } from "./execution-detail";
import { ExecutionViz } from "./execution-viz";

type View = "viz" | "detail";

export function ExecutionPage() {
  const [view, setView] = useState<View>("viz");

  return (
    <>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} justifyContent="space-between" alignItems={{ md: "center" }} sx={{ mb: 1.5 }}>
        <Typography component="h1" sx={{ fontSize: 18, fontWeight: 700 }}>Execution</Typography>
      </Stack>

      <Box sx={{ borderBottom: 2, borderColor: "divider", mb: 2.5 }}>
        <Tabs
          value={view}
          onChange={(_, v: View) => setView(v)}
          aria-label="Execution views"
          slotProps={{ indicator: { sx: { height: 3, borderRadius: "3px 3px 0 0", bgcolor: "navy.main" } } }}
          sx={{
            minHeight: 40,
            "& .MuiTab-root": {
              minHeight: 40, py: 0.75, px: 2, fontSize: 13.5, fontWeight: 600, color: "text.secondary", gap: 0.75,
              "&.Mui-selected": { color: "navy.main", fontWeight: 700 },
            },
          }}
        >
          <Tab value="viz" icon={<BarChartRoundedIcon fontSize="small" />} iconPosition="start" label="Visualization" />
          <Tab value="detail" icon={<TableChartOutlinedIcon fontSize="small" />} iconPosition="start" label="Detail" />
        </Tabs>
      </Box>

      {view === "viz" ? <ExecutionViz /> : <ExecutionDetail />}
    </>
  );
}
