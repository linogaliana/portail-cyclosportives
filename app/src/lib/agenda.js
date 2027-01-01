import { dateUTC, lienSur, nombre, normaliser } from "./dates.js";

// Fichier iCalendar (RFC 5545) d'une course, lu par Google Agenda, Apple
// Calendrier et Outlook. L'heure de départ est inconnue : journée entière.

const jourICS = (d) => d.toISOString().slice(0, 10).replaceAll("-", "");

// Le texte vient d'un scraping : sans échappement, un retour à la ligne
// permettrait d'ajouter des propriétés au fichier.
function texteICS(s) {
  return String(s ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .replace(/[\\;,]/g, "\\$&")
    .replace(/\n/g, "\\n");
}

// Lignes de 75 octets au plus, sans couper un caractère accentué.
function plier(ligne) {
  const encodeur = new TextEncoder();
  let res = "";
  let octets = 0;
  for (const c of ligne) {
    const taille = encodeur.encode(c).length;
    if (octets + taille > 75) {
      res += "\r\n ";
      octets = 1;
    }
    res += c;
    octets += taille;
  }
  return res;
}

function descriptionDe(e) {
  const parcours = (Array.isArray(e.parcours) ? e.parcours : [])
    .filter((p) => p?.km != null)
    .sort((a, b) => b.km - a.km)
    .map(
      (p) =>
        `${nombre(p.km, 1)} km${p.dplus != null ? `, ${nombre(p.dplus)} m D+` : ""}`,
    );
  const site = lienSur(e.site);
  const fiche = lienSur(e.url_source);
  return [
    parcours.length && `Parcours : ${parcours.join(" ; ")}`,
    site && `Site officiel : ${site}`,
    fiche && `Fiche : ${fiche}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function evenementICS(e, maintenant = new Date()) {
  const debut = dateUTC(e.date);
  // DTEND est exclu : le lendemain, pour une seule journée.
  const fin = new Date(debut.getTime() + 24 * 60 * 60 * 1000);
  const lieu = [e.lieu, e.dept_nom, "France"].filter(Boolean).join(", ");
  const description = descriptionDe(e);
  const url = lienSur(e.site) ?? lienSur(e.url_source);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//cyclo.linogaliana.fr//Cyclosportives//FR",
    "BEGIN:VEVENT",
    // Stable : un second ajout met à jour la course au lieu de la dupliquer.
    `UID:${texteICS(e.id)}@cyclo.linogaliana.fr`,
    `DTSTAMP:${maintenant.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${jourICS(debut)}`,
    `DTEND;VALUE=DATE:${jourICS(fin)}`,
    `SUMMARY:${texteICS(e.nom)}`,
    `LOCATION:${texteICS(lieu)}`,
    Number.isFinite(e.lat) && Number.isFinite(e.lon)
      ? `GEO:${e.lat};${e.lon}`
      : null,
    description && `DESCRIPTION:${texteICS(description)}`,
    url && `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .map((l) => `${plier(l)}\r\n`)
    .join("");
}

export function nomFichierICS(e) {
  const nom = normaliser(e.nom)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${nom || "course"}-${e.date}.ics`;
}

export function telechargerICS(e) {
  const url = URL.createObjectURL(
    new Blob([evenementICS(e)], { type: "text/calendar;charset=utf-8" }),
  );
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nomFichierICS(e);
  document.body.append(lien);
  lien.click();
  lien.remove();
  // Laisse au navigateur le temps de lire le fichier.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
