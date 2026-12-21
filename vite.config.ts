import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// GitHub Pages serves project sites from /<repo>/. VITE_BASE overrides it (the CI workflow sets it).
export default defineConfig({
  base: process.env.VITE_BASE ?? "./",
  plugins: [react()],
  build: { outDir: "dist-app", chunkSizeWarningLimit: 1600 },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});
