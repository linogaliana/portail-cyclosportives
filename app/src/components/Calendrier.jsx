import { useMemo, useState } from "react";
import { classeDe } from "../lib/difficulte.js";
import { dateCourte, dateLongue, moisAnnee } from "../lib/dates.js";

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];
const pad = (n) => String(n).padStart(2, "0");

// Tous les mois entre la première et la dernière épreuve du jeu complet.
function plageMois(epreuves) {
  if (!epreuves.length) return [];
  const dates = epreuves.map((e) => e.date).sort();
  let [a, m] = dates[0].split("-").map(Number);
  const [a2, m2] = dates[dates.length - 1].split("-").map(Number);
  const mois = [];
  while (a < a2 || (a === a2 && m <= m2)) {
    mois.push({ a, m });
    if (++m > 12) {
      m = 1;
      a++;
    }
  }
  return mois;
}

function groupper(evenements, cle) {
  const map = new Map();
  for (const e of evenements) {
    const k = cle(e);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(e);
  }
  return map;
}

export default function Calendrier({
  toutes,
  evenements,
  selectionId,
  onSelect,
}) {
  const plage = useMemo(() => plageMois(toutes), [toutes]);
  const parMois = useMemo(
    () => groupper(evenements, (e) => e.date.slice(0, 7)),
    [evenements],
  );
  const parJour = useMemo(
    () => groupper(evenements, (e) => e.date),
    [evenements],
  );
  const [jourOuvert, setJourOuvert] = useState(null);
  // Le jour ouvert n'existe plus si les filtres le vident.
  const jour = jourOuvert && parJour.has(jourOuvert) ? jourOuvert : null;

  function clicJour(iso, evs) {
    if (evs.length === 1) {
      onSelect(evs[0]);
      setJourOuvert(null);
    } else {
      setJourOuvert((j) => (j === iso ? null : iso));
    }
  }

  function bouton(e) {
    const actif = e.id === selectionId;
    return (
      <button
        type="button"
        className={`ev${actif ? " actif" : ""}`}
        aria-current={actif ? "true" : undefined}
        onClick={() => onSelect(e)}
      >
        <span className="ev-date">{dateCourte(e.date)}</span>
        <span className="ev-nom">{e.nom}</span>
        <span className="ev-dept">{e.dept_code ?? ""}</span>
      </button>
    );
  }

  return (
    <div className="calendrier">
      {plage.map(({ a, m }) => {
        const cle = `${a}-${pad(m)}`;
        const evs = parMois.get(cle) ?? [];
        const decalage = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
        const nbJours = new Date(Date.UTC(a, m, 0)).getUTCDate();
        const cases = [];
        for (let i = 0; i < decalage; i++) {
          cases.push(<span key={`b${i}`} className="case blanc" />);
        }
        for (let d = 1; d <= nbJours; d++) {
          const iso = `${cle}-${pad(d)}`;
          const jEvs = parJour.get(iso) ?? [];
          if (!jEvs.length) {
            cases.push(
              <span key={iso} className="case vide-jour">
                {d}
              </span>,
            );
            continue;
          }
          // Couleur : l'épreuve la plus difficile du jour.
          const difficile = jEvs.reduce(
            (x, e) =>
              (e.difficulte ?? -Infinity) > (x.difficulte ?? -Infinity) ? e : x,
            jEvs[0],
          );
          const classe = classeDe(difficile.difficulte);
          const n = jEvs.length;
          const tipId = `tip-${iso}`;
          const col = (decalage + d - 1) % 7;
          cases.push(
            <span key={iso} className={`case-wrap${col >= 4 ? " droite" : ""}`}>
              <button
                type="button"
                className="case case-evt"
                style={{ background: classe.fond, color: classe.texte }}
                aria-label={`${dateLongue(iso)} : ${n} cyclosportive${n > 1 ? "s" : ""}`}
                aria-describedby={tipId}
                onClick={() => clicJour(iso, jEvs)}
              >
                <span className="num">{d}</span>
                <span className="cpt">{n}</span>
              </button>
              <span role="tooltip" id={tipId} className="infobulle">
                {jEvs.map((e) => (
                  <span key={e.id} className="ligne">
                    {e.nom}
                    {e.lieu ? ` — ${e.lieu}` : ""}
                  </span>
                ))}
              </span>
            </span>,
          );
        }
        const jourDuMois = jour && jour.startsWith(cle) ? jour : null;
        return (
          <section
            key={cle}
            className={`mois${evs.length ? "" : " vide"}`}
            aria-labelledby={`mois-${cle}`}
          >
            <h3 id={`mois-${cle}`}>{moisAnnee(a, m)}</h3>
            <div className="grille">
              {JOURS.map((j, i) => (
                <span key={i} className="entete" aria-hidden="true">
                  {j}
                </span>
              ))}
              {cases}
            </div>
            {jourDuMois && (
              <div className="jour-detail">
                <h4>
                  {dateLongue(jourDuMois)} · {parJour.get(jourDuMois).length}{" "}
                  cyclosportive
                  {parJour.get(jourDuMois).length > 1 ? "s" : ""}
                </h4>
                <ul className="liste-mois">
                  {parJour.get(jourDuMois).map((e) => (
                    <li key={e.id}>{bouton(e)}</li>
                  ))}
                </ul>
              </div>
            )}
            {evs.length ? (
              <ul className="liste-mois">
                {evs.map((e) => (
                  <li key={e.id}>{bouton(e)}</li>
                ))}
              </ul>
            ) : (
              <p className="muet">Aucune cyclosportive ce mois-ci.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
