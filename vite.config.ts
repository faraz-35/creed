import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { searchIndex } from "./scripts/search-index.mjs";

// Relative base so the built site works at any path (domain root,
// GitHub Pages subpath, a subdirectory — anywhere).
export default defineConfig({
  plugins: [react(), searchIndex()],
  base: "./",
});
