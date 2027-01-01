import { classeDe } from "./difficulte.js";
import { dateUTC, normaliser } from "./dates.js";

// Valeurs initiales (jamais mutées). classes vide = toutes les difficultés.
export const FILTRES_INITIAUX = Object.freeze({
  texte: "",
  region: "",
  mois: "",
  classes: Object.freeze([]),
  minKm: 0,
});

// Recherche : tous les mots doivent apparaître dans nom, lieu ou département.
// Distance : à 0 tout est gardé ; au-dessus, les épreuves sans distance sont exclues.
export function filtrer(epreuves, f) {
  const mots = normaliser(f.texte).split(/\s+/).filter(Boolean);
  return epreuves.filter((e) => {
    if (mots.length) {
      const texte = normaliser(
        [e.nom, e.lieu, e.dept_nom, e.dept_code, e.region]
          .filter(Boolean)
          .join(" "),
      );
      if (!mots.every((m) => texte.includes(m))) return false;
    }
    if (f.region && e.region !== f.region) return false;
    if (f.mois && (e.date ?? "").slice(5, 7) !== f.mois) return false;
    if (f.classes.length && !f.classes.includes(classeDe(e.difficulte).id))
      return false;
    if (f.minKm > 0 && !(e.distance_max != null && e.distance_max >= f.minKm))
      return false;
    return true;
  });
}

export function filtresActifs(f) {
  return Boolean(
    f.texte || f.region || f.mois || f.classes.length || f.minKm > 0,
  );
}

export function listeRegions(epreuves) {
  return [...new Set(epreuves.map((e) => e.region).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "fr"),
  );
}

// Tous les mois, sans trou, de la première à la dernière épreuve.
export function plageMois(epreuves) {
  const temps = epreuves
    .map((e) => dateUTC(e.date).getTime())
    .filter(Number.isFinite);
  if (!temps.length) return [];
  const debut = new Date(Math.min(...temps));
  const fin = new Date(Math.max(...temps));
  const mois = [];
  let a = debut.getUTCFullYear();
  let m = debut.getUTCMonth();
  while (Date.UTC(a, m, 1) <= fin.getTime()) {
    mois.push({
      a,
      m: m + 1,
      valeur: String(m + 1).padStart(2, "0"),
      jours: new Date(Date.UTC(a, m + 1, 0)).getUTCDate(),
    });
    if (++m > 11) {
      m = 0;
      a++;
    }
  }
  return mois;
}
