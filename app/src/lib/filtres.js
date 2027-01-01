import { classeDe } from "./difficulte.js";
import { dateUTC, normaliser } from "./dates.js";

// Curseurs : les rares parcours au-delà de max restent inclus quand la poignée
// haute est au bout (sinon quelques extrêmes écraseraient toute l'échelle).
export const BORNES = Object.freeze({
  km: Object.freeze({ min: 0, max: 250, pas: 10 }),
  dplus: Object.freeze({ min: 0, max: 5000, pas: 100 }),
});
const plageEntiere = ({ min, max }) => Object.freeze([min, max]);
export const limite = ([bas, haut], { min, max }) => bas > min || haut < max;

// « 80 à 120 km », « 80 km et plus », « Jusqu’à 120 km » ou « Toutes valeurs ».
export function resumePlage([bas, haut], { min, max }, unite) {
  const n = (v) => v.toLocaleString("fr-FR");
  if (bas > min && haut < max) return `${n(bas)} à ${n(haut)} ${unite}`;
  if (bas > min) return `${n(bas)} ${unite} et plus`;
  if (haut < max) return `Jusqu’à ${n(haut)} ${unite}`;
  return "Toutes valeurs";
}

const dans = (v, [bas, haut], { min, max }) =>
  !limite([bas, haut], { min, max }) ||
  (v != null && v >= bas && (haut >= max || v <= haut));

// Valeurs initiales (jamais mutées). classes ou regions vide = toutes.
export const FILTRES_INITIAUX = Object.freeze({
  texte: "",
  regions: Object.freeze([]),
  mois: "",
  classes: Object.freeze([]),
  km: plageEntiere(BORNES.km),
  dplus: plageEntiere(BORNES.dplus),
});

function maximum(valeurs) {
  const connues = valeurs.filter((v) => v != null);
  return connues.length ? Math.max(...connues) : null;
}

// Recherche : tous les mots doivent apparaître dans nom, lieu ou département.
// Distance et dénivelé : un même parcours doit respecter les deux plages. Les
// épreuves gardées portent alors `retenus` (ces parcours) et leurs maximums ne
// comptent qu'eux. Une valeur non renseignée exclut le parcours.
export function filtrer(epreuves, f) {
  const mots = normaliser(f.texte).split(/\s+/).filter(Boolean);
  const gardees = epreuves.filter((e) => {
    if (mots.length) {
      const texte = normaliser(
        [e.nom, e.lieu, e.dept_nom, e.dept_code, e.region]
          .filter(Boolean)
          .join(" "),
      );
      if (!mots.every((m) => texte.includes(m))) return false;
    }
    if (f.regions.length && !f.regions.includes(e.region)) return false;
    if (f.mois && (e.date ?? "").slice(5, 7) !== f.mois) return false;
    if (f.classes.length && !f.classes.includes(classeDe(e.difficulte).id))
      return false;
    return true;
  });
  if (!limite(f.km, BORNES.km) && !limite(f.dplus, BORNES.dplus))
    return gardees;
  return gardees.flatMap((e) => {
    const retenus = (e.parcours ?? []).filter(
      (p) =>
        dans(p.km, f.km, BORNES.km) && dans(p.dplus, f.dplus, BORNES.dplus),
    );
    if (!retenus.length) return [];
    return {
      ...e,
      retenus,
      distance_max: maximum(retenus.map((p) => p.km)),
      dplus_max: maximum(retenus.map((p) => p.dplus)),
    };
  });
}

export function filtresActifs(f) {
  return Boolean(
    f.texte ||
    f.regions.length ||
    f.mois ||
    f.classes.length ||
    limite(f.km, BORNES.km) ||
    limite(f.dplus, BORNES.dplus),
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
