import { classeDe } from "./difficulte.js";
import { nomMois, normaliser } from "./dates.js";

// Valeurs initiales (jamais mutées).
export const FILTRES_INITIAUX = Object.freeze({
  texte: "",
  region: "",
  mois: "",
  classe: "",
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
    if (f.classe && classeDe(e.difficulte).id !== f.classe) return false;
    if (f.minKm > 0 && !(e.distance_max != null && e.distance_max >= f.minKm))
      return false;
    return true;
  });
}

export function listeRegions(epreuves) {
  return [...new Set(epreuves.map((e) => e.region).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "fr"),
  );
}

export function moisPresents(epreuves) {
  const mois = [...new Set(epreuves.map((e) => (e.date ?? "").slice(5, 7)))]
    .filter((m) => /^\d\d$/.test(m))
    .sort();
  return mois.map((valeur) => ({ valeur, libelle: nomMois(Number(valeur)) }));
}

// Plafond du curseur : multiple de 10 supérieur à la plus longue course (minimum 10 km).
export function plafondKm(epreuves) {
  const max = Math.max(0, ...epreuves.map((e) => e.distance_max ?? 0));
  return Math.max(10, Math.ceil(max / 10) * 10);
}
