import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evenementICS, lienAgenda, nomFichierICS } from "./agenda.js";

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
    // Un fichier par course : aucun nom en double.
    expect(new Set(epreuves.map(nomFichierICS)).size).toBe(epreuves.length);
    for (const e of epreuves) {
      const ics = evenementICS(e, MAINTENANT);
      expect(ics).not.toMatch(/undefined|null|NaN/);
      for (const l of ics.split("\r\n")) {
        expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
      }
    }
  });
});

describe("lienAgenda", () => {
  it("ouvre Google Agenda prérempli sur Android", () => {
    const { href, externe } = lienAgenda(
      COURSE,
      "Mozilla/5.0 (Linux; Android 16; SM-S931B) Chrome/140.0 Mobile",
    );
    const url = new URL(href);
    expect(externe).toBe(true);
    expect(url.host).toBe("calendar.google.com");
    expect(url.searchParams.get("text")).toBe("Étape des Cévennes");
    expect(url.searchParams.get("dates")).toBe("20270531/20270601");
    expect(url.searchParams.get("location")).toBe("Florac, Lozère, France");
  });

  it("renvoie au fichier de la course sur iPhone", () => {
    const { href, externe } = lienAgenda(
      COURSE,
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Safari/604.1",
    );
    expect(externe).toBe(false);
    expect(href).toMatch(/agenda\/etape-des-cevennes-2027-05-31-42\.ics$/);
  });
});
