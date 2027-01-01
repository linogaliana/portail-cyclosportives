import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Port 5000 sur toutes les interfaces : requis par la redirection de port d'Onyxia,
// dont le nom de domaine doit aussi être autorisé par Vite.
const serveur = {
  host: "0.0.0.0",
  port: 5000,
  strictPort: true,
  allowedHosts: [".lab.sspcloud.fr"],
};

// base relatif : le site fonctionne sous un sous-chemin (GitHub Pages).
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: serveur,
  preview: serveur,
});
