import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base relatif : le site fonctionne sous un sous-chemin (GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react()],
});
