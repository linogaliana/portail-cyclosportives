// Dates "YYYY-MM-DD" traitées en UTC pour éviter tout décalage de fuseau.
const LONGUE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const COURTE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});
const TABLEAU = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const MOIS_ANNEE = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const MOIS = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  timeZone: "UTC",
});

export function dateUTC(iso) {
  const [a, m, j] = String(iso).split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, j));
}

export function capitaliser(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function dateLongue(iso) {
  const d = dateUTC(iso);
  return iso && !Number.isNaN(d.getTime()) ? LONGUE.format(d) : "";
}

export function dateCourte(iso) {
  const d = dateUTC(iso);
  return iso && !Number.isNaN(d.getTime()) ? COURTE.format(d) : "";
}

export function dateTableau(iso) {
  const d = dateUTC(iso);
  return iso && !Number.isNaN(d.getTime()) ? TABLEAU.format(d) : "";
}

export function moisAnnee(a, m) {
  return capitaliser(MOIS_ANNEE.format(new Date(Date.UTC(a, m - 1, 1))));
}

export function nomMois(m) {
  return capitaliser(MOIS.format(new Date(Date.UTC(2000, m - 1, 1))));
}

// Grille d'un mois "YYYY-MM" : décalage du 1er (lundi en premier) et nombre de jours.
export function grilleMois(cle) {
  const [a, m] = String(cle).split("-").map(Number);
  const decalage = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const nbJours = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return { decalage, nbJours };
}

export function nombre(v, decimales = 0) {
  return v == null || !Number.isFinite(v)
    ? "–"
    : v.toLocaleString("fr-FR", { maximumFractionDigits: decimales });
}

// Un lien n'est affiché que pour http(s) : le texte vient d'un scraping, non fiable.
export function lienSur(url) {
  try {
    const u = new URL(String(url ?? "").trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

// Minuscules et sans accents, pour la recherche.
export function normaliser(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
