import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// The page lives in web/; .env sits at the repo root; Cloudflare serves dist/ as static assets (no Worker).
export default defineConfig({
  root: fileURLToPath(new URL("web", import.meta.url)),
  envDir: "..",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
});
