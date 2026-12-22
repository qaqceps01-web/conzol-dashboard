import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  // Relative base: the app uses HashRouter, so the same build works at
  // https://<user>.github.io/<any-repo-name>/ and on localhost without changes.
  base: "./",
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    watch: {
      // OneDrive locks files it is syncing (EBUSY) and the watcher then crashes
      // the whole dev server. Only src/ matters to the app, so skip the rest.
      ignored: ["**/.github/**", "**/data/private/**", "**/*.pdf"],
    },
  },
});
