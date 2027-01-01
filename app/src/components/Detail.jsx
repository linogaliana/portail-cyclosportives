import { useEffect, useMemo, useRef } from "react";
import { telechargerICS } from "../lib/agenda.js";
import { classeDe } from "../lib/difficulte.js";
import { dateLongue, lienSur, nombre } from "../lib/dates.js";
import Indice from "./Indice.jsx";
import MiniCalendrier from "./MiniCalendrier.jsx";
import MiniCarte from "./MiniCarte.jsx";
import "../styles/detail.css";

// La mini carte du volet ne survole rien : écouteur vide, stable.
const aucunSurvol = () => {};

// retenus : parcours conformes aux curseurs ; les autres sont estompés.
function Parcours({ parcours, retenus }) {
  const courses = (Array.isArray(parcours) ? parcours : [])
    .filter(Boolean)
    .sort((a, b) => (b.km ?? 0) - (a.km ?? 0));
  if (!courses.length) {
    return <p className="detail-vide">Parcours non renseigné.</p>;
  }
  const plusLong = courses[0].km;
  return (
    <ul className="detail-courses">
      {courses.map((p, i) => (
        <li
          key={i}
          className={`detail-course${retenus && !retenus.includes(p) ? " detail-course-hors" : ""}`}
        >
          <span className="detail-km">
            {p.km != null ? `${nombre(p.km, 1)} km` : "– km"}
            {retenus && !retenus.includes(p) && <small>hors filtres</small>}
          </span>
          <span className="detail-piste" aria-hidden="true">
            {p.km > 0 && (
              <span
                className="detail-barre"
                style={{ width: `${(p.km / plusLong) * 100}%` }}
              />
            )}
          </span>
          {p.dplus != null && (
            <span className="detail-denivele">
              <strong>{nombre(p.dplus)} m D+</strong>
              {p.km > 0 && <span>{nombre(p.dplus / p.km)} m/km</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Detail({ epreuve, onVoirCarte, onFermer }) {
  const corps = useRef(null);
  const ouvert = Boolean(epreuve);

  useEffect(() => {
    if (corps.current) corps.current.scrollTop = 0;
  }, [epreuve?.id]);

  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (ev) => {
      // Un champ qui a déjà traité Échap garde la priorité.
      if (ev.key === "Escape" && !ev.defaultPrevented) onFermer();
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [ouvert, onFermer]);

  // Avant le retour anticipé, pour garder le même ordre des hooks.
  const miniEvenements = useMemo(() => (epreuve ? [epreuve] : []), [epreuve]);

  if (!epreuve) return null;

  const e = epreuve;
  const classe = classeDe(e.difficulte);
  const site = lienSur(e.site);
  const fiche = lienSur(e.url_source);
  const lieu = [e.lieu, e.dept_nom, e.region].filter(Boolean).join(", ");
  const localisee = Number.isFinite(e.lat) && Number.isFinite(e.lon);

  return (
    <aside className="detail-volet" aria-label="Détail de la course">
      <header className="detail-entete">
        <button
          type="button"
          className="detail-fermer"
          aria-label="Fermer le détail"
          onClick={onFermer}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="M5 5l14 14M19 5L5 19"
              stroke="currentColor"
              strokeWidth="2.5"
            />
          </svg>
        </button>
        <button
          type="button"
          className="detail-agenda"
          aria-label="Ajouter à mon agenda"
          title="Ajouter à mon agenda"
          onClick={() => telechargerICS(e)}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              d="M4 5.5h16v15H4zM4 10h16M8 2.5v5M16 2.5v5M12 12.5v5.5M9.25 15.25h5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
        </button>
        <p className="detail-jour">{dateLongue(e.date)}</p>
        <h2 className="detail-nom">{e.nom}</h2>
        {lieu && <p>{lieu}</p>}
      </header>

      <div className="detail-corps" ref={corps}>
        <section className="detail-section">
          <h3 className="detail-titre">Difficulté</h3>
          <p className="detail-difficulte" aria-hidden="true">
            <Indice valeur={e.difficulte} />
            <span>Classe {classe.libelle}</span>
          </p>
          <p className="sr-only">
            Indice de difficulté{" "}
            {Number.isFinite(e.difficulte)
              ? `${nombre(e.difficulte, 1)}, classe ${classe.libelle}`
              : "non renseigné"}
            .
          </p>
        </section>

        <section className="detail-section">
          <h3 className="detail-titre">Parcours</h3>
          <Parcours parcours={e.parcours} retenus={e.retenus} />
        </section>

        {e.description && (
          <p className="detail-section detail-description">{e.description}</p>
        )}

        <section className="detail-section detail-reperes">
          <MiniCalendrier date={e.date} difficulte={e.difficulte} />
          {localisee && (
            <MiniCarte
              evenements={miniEvenements}
              libelle={`Carte de France : ${e.nom}${e.lieu ? `, ${e.lieu}` : ""}`}
              selectionId={e.id}
              survolId={null}
              onSurvol={aucunSurvol}
              onSelect={onVoirCarte}
            />
          )}
        </section>

        <div className="detail-section detail-actions">
          {site && (
            <a
              className="detail-bouton detail-bouton-principal"
              href={site}
              target="_blank"
              rel="noopener"
            >
              Site officiel
            </a>
          )}
          {localisee && (
            <button
              type="button"
              className="detail-bouton"
              onClick={() => onVoirCarte(e)}
            >
              Voir sur la carte
            </button>
          )}
          {fiche && (
            <a
              className="detail-lien"
              href={fiche}
              target="_blank"
              rel="noopener"
            >
              Fiche velo-cyclosport.com
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}
