import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { evenementICS, nomFichierICS } from "./src/lib/agenda.js";

// Un fichier agenda/<course>.ics par course, tiré des données publiées.
function fichiersAgenda() {
  const lire = () => {
    const { epreuves } = JSON.parse(
      readFileSync(
        new URL("./public/data/cyclosportives.json", import.meta.url),
        "utf8",
      ),
    );
    return new Map(epreuves.map((e) => [nomFichierICS(e), e]));
  };
  return {
    name: "fichiers-agenda",
    generateBundle() {
      for (const [nom, e] of lire()) {
        this.emitFile({
          type: "asset",
          fileName: `agenda/${nom}`,
          source: evenementICS(e),
        });
      }
    },
    configureServer(serveurDev) {
      serveurDev.middlewares.use("/agenda", (req, res, next) => {
        const e = lire().get(req.url.slice(1).split("?")[0]);
        if (!e) return next();
        res.setHeader("Content-Type", "text/calendar; charset=utf-8");
        res.end(evenementICS(e));
      });
    },
  };
}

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
  plugins: [react(), fichiersAgenda()],
  server: serveur,
  preview: serveur,
});
