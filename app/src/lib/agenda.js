import { dateUTC, lienSur, nombre, normaliser } from "./dates.js";

// Ajout d'une course à l'agenda, pensé pour le téléphone :
// - Android : lien Google Agenda prérempli ;
// - iPhone et autres : fichier iCalendar (RFC 5545), publié avec le site par
//   vite.config.js. Safari ne propose l'ajout que pour un vrai fichier servi en
//   text/calendar, pas pour un téléchargement fabriqué dans la page.
// L'heure de départ est inconnue : journée entière.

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

// La fin est exclue : le lendemain, pour une seule journée.
function joursDe(e) {
  const debut = dateUTC(e.date);
  return {
    debut: jourICS(debut),
    fin: jourICS(new Date(debut.getTime() + 24 * 60 * 60 * 1000)),
  };
}

const lieuDe = (e) => [e.lieu, e.dept_nom, "France"].filter(Boolean).join(", ");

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
  const { debut, fin } = joursDe(e);
  const lieu = lieuDe(e);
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
    `DTSTART;VALUE=DATE:${debut}`,
    `DTEND;VALUE=DATE:${fin}`,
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

// L'identifiant distingue deux courses de même nom le même jour.
export function nomFichierICS(e) {
  const nom = normaliser(`${e.nom}-${e.date}-${e.id}`)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${nom}.ics`;
}

export function lienGoogle(e) {
  const { debut, fin } = joursDe(e);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.nom,
    dates: `${debut}/${fin}`,
    details: descriptionDe(e),
    location: lieuDe(e),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function lienAgenda(e, navigateur = navigator.userAgent) {
  return /android/i.test(navigateur)
    ? { href: lienGoogle(e), externe: true }
    : {
        href: `${import.meta.env.BASE_URL}agenda/${nomFichierICS(e)}`,
        externe: false,
      };
}
