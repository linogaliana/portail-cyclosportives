import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evenementICS, nomFichierICS } from "./agenda.js";

const COURSE = {
  id: 42,
  nom: "Étape des Cévennes",
  date: "2027-05-31",
  lieu: "Florac",
  dept_nom: "Lozère",
  lat: 44.32,
  lon: 3.6,
  parcours: [
    { km: 80, dplus: null },
    { km: 120, dplus: 900 },
  ],
  site: "https://example.org/cevennes",
  url_source: "https://www.velo-cyclosport.com/cevennes",
};
const MAINTENANT = new Date("2027-01-01T12:34:56.789Z");
const deplier = (ics) => ics.replaceAll("\r\n ", "");
const lignes = (e) => deplier(evenementICS(e, MAINTENANT)).split("\r\n");

describe("evenementICS", () => {
  it("crée un événement d'une journée, même en fin de mois", () => {
    const l = lignes(COURSE);
    expect(l).toContain("DTSTAMP:20270101T123456Z");
    expect(l).toContain("DTSTART;VALUE=DATE:20270531");
    expect(l).toContain("DTEND;VALUE=DATE:20270601");
    expect(l).toContain("UID:42@cyclo.linogaliana.fr");
    expect(l).toContain("LOCATION:Florac\\, Lozère\\, France");
    expect(l).toContain("GEO:44.32;3.6");
    expect(l).toContain(
      "DESCRIPTION:Parcours : 120 km\\, 900 m D+ \\; 80 km\\nSite officiel : https://example.org/cevennes\\nFiche : https://www.velo-cyclosport.com/cevennes",
    );
  });

  it("neutralise le texte qui voudrait ajouter des propriétés", () => {
    const l = lignes({
      ...COURSE,
      nom: "Course\r\nATTACH:https://example.org/x;a,b\\",
      site: "javascript:alert(1)",
    });
    expect(l).toContain(
      "SUMMARY:Course\\nATTACH:https://example.org/x\\;a\\,b\\\\",
    );
    expect(l.some((x) => x.startsWith("ATTACH"))).toBe(false);
    expect(l.join("")).not.toContain("javascript");
  });

  it("reste valide pour toutes les courses publiées", () => {
    const { epreuves } = JSON.parse(
      readFileSync(
        new URL("../../public/data/cyclosportives.json", import.meta.url),
        "utf8",
      ),
    );
    for (const e of epreuves) {
      const ics = evenementICS(e, MAINTENANT);
      expect(ics).not.toMatch(/undefined|null|NaN/);
      for (const l of ics.split("\r\n")) {
        expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
      }
    }
  });
});

it("nomme le fichier sans accents ni espaces", () => {
  expect(nomFichierICS(COURSE)).toBe("etape-des-cevennes-2027-05-31.ics");
});
