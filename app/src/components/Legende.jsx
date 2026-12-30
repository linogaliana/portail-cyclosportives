import { CLASSES } from "../lib/difficulte.js";

// Pastille de couleur : décorative, la valeur numérique porte l'information.
export function Pastille({ classe }) {
  return (
    <span
      className="pastille"
      aria-hidden="true"
      style={{ background: classe.fond }}
    />
  );
}

export default function Legende() {
  return (
    <div
      className="legende"
      role="group"
      aria-label="Légende : indice de difficulté"
    >
      <span className="legende-titre">Indice de difficulté</span>
      {CLASSES.map((c) => (
        <span key={c.id} className="legende-item">
          <Pastille classe={c} />
          {c.libelle}
        </span>
      ))}
    </div>
  );
}
