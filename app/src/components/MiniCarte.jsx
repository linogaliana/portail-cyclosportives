import { memo, useMemo } from "react";
import { HAUTEUR, LARGEUR, REGIONS, projeter } from "../lib/france.js";
import { classeDe } from "../lib/difficulte.js";
import "../styles/minicarte.css";

// Tracé des régions : ne dépend d'aucune donnée, il ne se redessine jamais.
const Regions = memo(function Regions() {
  return (
    <g>
      {REGIONS.map((d, i) => (
        <path key={i} className="minicarte-region" d={d} />
      ))}
    </g>
  );
});

// Difficulté absente = -Infinity, donc en tête du tri (la plus facile).
const difficulte = (e) =>
  Number.isFinite(e.difficulte) ? e.difficulte : -Infinity;
const parDifficulte = (a, b) => {
  const x = difficulte(a);
  const y = difficulte(b);
  return x === y ? 0 : x < y ? -1 : 1;
};

export default function MiniCarte({
  evenements,
  libelle,
  selectionId,
  survolId,
  onSurvol,
  onSelect,
}) {
  // Les points sont dessinés dans l'ordre : le plus difficile en dernier,
  // puis la course sélectionnée, puis celle survolée (au-dessus de tout).
  // Les courses aux mêmes coordonnées sont décalées côte à côte (9 unités),
  // l'écart étant calculé sur l'ordre de difficulté seul pour rester stable.
  const points = useMemo(() => {
    const valides = evenements
      .filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon))
      .sort(parDifficulte);
    const cle = (e) => `${e.lat},${e.lon}`;
    const nombre = new Map();
    for (const e of valides) {
      nombre.set(cle(e), (nombre.get(cle(e)) ?? 0) + 1);
    }
    const rangs = new Map();
    const base = valides.map((e) => {
      const k = cle(e);
      const i = rangs.get(k) ?? 0;
      rangs.set(k, i + 1);
      const decalage = (i - (nombre.get(k) - 1) / 2) * 9;
      const { x, y } = projeter(e.lat, e.lon);
      return { e, x: x + decalage, y, classe: classeDe(e.difficulte) };
    });
    const rang = (p) =>
      p.e.id === survolId ? 2 : p.e.id === selectionId ? 1 : 0;
    return base.sort((a, b) => rang(a) - rang(b));
  }, [evenements, selectionId, survolId]);

  const survol = points.find((p) => p.e.id === survolId);
  // Bulle rapprochée des bords pour rester dans la carte.
  const tx = !survol
    ? "-50%"
    : survol.x < 0.25 * LARGEUR
      ? "-15%"
      : survol.x > 0.75 * LARGEUR
        ? "-85%"
        : "-50%";

  return (
    <div className="minicarte">
      <svg
        viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
        role="img"
        aria-label={libelle}
      >
        <Regions />
        {/* Pas d'élément focusable dans la carte : les lignes du calendrier
            donnent déjà accès au clavier à chaque course. */}
        {points.map(({ e, x, y, classe }) => {
          const actif = e.id === selectionId;
          const survole = e.id === survolId;
          const mis = actif || survole;
          return (
            <g
              key={e.id}
              className="minicarte-point"
              onClick={() => onSelect(e)}
              onPointerEnter={(ev) => {
                if (ev.pointerType === "mouse") onSurvol(e.id);
              }}
              onPointerLeave={() => onSurvol(null)}
            >
              <circle className="minicarte-zone" cx={x} cy={y} r={9} />
              {mis && <circle className="minicarte-halo" cx={x} cy={y} r={9} />}
              <circle
                className="minicarte-pastille"
                cx={x}
                cy={y}
                r={mis ? 6 : 5}
                fill={classe.fond}
              />
            </g>
          );
        })}
      </svg>
      {survol && (
        <div
          className="minicarte-bulle"
          aria-hidden="true"
          style={{
            left: `${(survol.x / LARGEUR) * 100}%`,
            top: `${(survol.y / HAUTEUR) * 100}%`,
            transform: `translate(${tx}, calc(-100% - 12px))`,
          }}
        >
          {survol.e.nom}
        </div>
      )}
    </div>
  );
}
