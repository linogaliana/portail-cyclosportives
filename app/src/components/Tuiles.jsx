import { nombre } from "../lib/dates.js";

function meilleur(evenements, cle) {
  let best = null;
  for (const e of evenements) {
    if (e[cle] != null && (!best || e[cle] > best[cle])) best = e;
  }
  return best;
}

function Tuile({ valeur, libelle, detail }) {
  return (
    <div className="tuile">
      <p className="tuile-valeur">{valeur}</p>
      <p className="tuile-label">{libelle}</p>
      {detail && <p className="tuile-detail">{detail}</p>}
    </div>
  );
}

export default function Tuiles({ evenements }) {
  const regions = new Set(evenements.map((e) => e.region).filter(Boolean)).size;
  const longue = meilleur(evenements, "distance_max");
  const grimpeur = meilleur(evenements, "dplus_max");
  return (
    <>
      <section className="resume" aria-label="Résumé des épreuves filtrées">
        <Tuile valeur={evenements.length} libelle="cyclosportives" />
        <Tuile valeur={regions} libelle="régions" />
        <Tuile
          valeur={longue ? `${nombre(longue.distance_max)} km` : "–"}
          libelle="course la plus longue"
          detail={longue?.nom}
        />
        <Tuile
          valeur={grimpeur ? `${nombre(grimpeur.dplus_max)} m D+` : "–"}
          libelle="plus gros dénivelé"
          detail={grimpeur?.nom}
        />
      </section>
      {evenements.length === 0 && (
        <p className="vide" role="status">
          Aucune cyclosportive ne correspond à ces filtres.
        </p>
      )}
    </>
  );
}
