import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base so the build works on a GitHub Pages project site
// (username.github.io/repo-name) without hardcoding the repo name.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
