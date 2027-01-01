import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Contrat entre le scraper et le site, vérifié sur le JSON réellement publié.
const donnees = JSON.parse(
  readFileSync(
    new URL("../public/data/cyclosportives.json", import.meta.url),
    "utf8",
  ),
);
const CLES = [
  "id",
  "nom",
  "date",
  "lieu",
  "dept_code",
  "dept_nom",
  "region",
  "lat",
  "lon",
  "difficulte",
  "parcours",
  "distance_max",
  "dplus_max",
  "description",
  "site",
  "url_source",
].sort();

it("contient des courses aux clés attendues, sans doublon", () => {
  expect(donnees.epreuves.length).toBeGreaterThan(0);
  for (const e of donnees.epreuves) {
    expect(Object.keys(e).sort(), e.nom).toEqual(CLES);
  }
  const ids = donnees.epreuves.map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it("a des dates, des parcours et des liens exploitables", () => {
  for (const e of donnees.epreuves) {
    expect(e.date, e.nom).toMatch(
      new RegExp(`^${donnees.annee}-\\d{2}-\\d{2}$`),
    );
    expect(Array.isArray(e.parcours), e.nom).toBe(true);
    for (const lien of [e.site, e.url_source]) {
      if (lien != null) expect(lien, e.nom).toMatch(/^https?:\/\//);
    }
  }
});

it("ne publie ni adresse mail ni numéro de téléphone", () => {
  for (const e of donnees.epreuves) {
    const texte = `${e.nom} ${e.lieu} ${e.description}`;
    expect(texte, e.nom).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/);
    expect(texte, e.nom).not.toMatch(
      /(?:\+33|\b0)\s?[1-9](?:[\s.-]?\d{2}){4}\b/,
    );
  }
});
