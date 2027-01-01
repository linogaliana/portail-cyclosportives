import { classeDe } from "../lib/difficulte.js";
import { grilleMois, nomMois } from "../lib/dates.js";
import "../styles/minicalendrier.css";

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];

// Mois d'une course, avec son jour en évidence. Purement visuel : la date est
// écrite en toutes lettres à côté, d'où aria-hidden.
export default function MiniCalendrier({ date, difficulte }) {
  const cle = date.slice(0, 7);
  const [a, m] = cle.split("-").map(Number);
  const jour = Number(date.slice(8, 10));
  const { decalage, nbJours } = grilleMois(cle);
  const classe = classeDe(difficulte);

  return (
    <div className="minical" aria-hidden="true">
      <p className="minical-titre">{`${nomMois(m)} ${a}`}</p>
      <div className="minical-grille">
        {JOURS.map((j, i) => (
          <span key={i} className="minical-entete">
            {j}
          </span>
        ))}
        {Array.from({ length: decalage }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: nbJours }, (_, i) => {
          const n = i + 1;
          if (n !== jour) {
            return (
              <span key={n} className="minical-jour">
                {n}
              </span>
            );
          }
          return (
            <span
              key={n}
              className="minical-jour minical-jour-course"
              style={{ background: classe.fond, color: classe.texte }}
            >
              {n}
            </span>
          );
        })}
      </div>
    </div>
  );
}
