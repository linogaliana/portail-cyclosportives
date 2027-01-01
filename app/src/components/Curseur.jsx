import { useId } from "react";

// Curseur à deux poignées : deux champs natifs superposés, utilisables au clavier.
// bornes = { min, max, pas } ; placée à max, la poignée haute ne limite plus rien.
export default function Curseur({ libelle, unite, bornes, valeur, onChange }) {
  const id = useId();
  const { min, max, pas } = bornes;
  const [bas, haut] = valeur;
  const fmt = (n) => `${n.toLocaleString("fr-FR")} ${unite}`;
  const pct = (n) => ((n - min) / (max - min)) * 100;

  let resume = "Toutes valeurs";
  if (bas > min && haut < max)
    resume = `${bas.toLocaleString("fr-FR")} à ${fmt(haut)}`;
  else if (bas > min) resume = `${fmt(bas)} et plus`;
  else if (haut < max) resume = `Jusqu’à ${fmt(haut)}`;

  return (
    <div className="curseur" role="group" aria-labelledby={id}>
      <div className="curseur-texte">
        <span id={id}>{libelle}</span>
        <span className="curseur-valeur">{resume}</span>
      </div>
      <div className="curseur-piste">
        <span
          className="curseur-plage"
          aria-hidden="true"
          style={{ left: `${pct(bas)}%`, right: `${100 - pct(haut)}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={pas}
          value={bas}
          // Poignées réunies à droite : celle du bas doit rester saisissable.
          style={{ zIndex: pct(bas) > 50 ? 2 : 1 }}
          aria-label={`${libelle} minimum`}
          aria-valuetext={fmt(bas)}
          onChange={(e) =>
            onChange([Math.min(Number(e.target.value), haut - pas), haut])
          }
        />
        <input
          type="range"
          min={min}
          max={max}
          step={pas}
          value={haut}
          style={{ zIndex: 1 }}
          aria-label={`${libelle} maximum`}
          aria-valuetext={haut === max ? `${fmt(max)} et plus` : fmt(haut)}
          onChange={(e) =>
            onChange([bas, Math.max(Number(e.target.value), bas + pas)])
          }
        />
      </div>
    </div>
  );
}
