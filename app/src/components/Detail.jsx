import { classeDe } from "../lib/difficulte.js";
import { dateLongue, lienSur, nombre } from "../lib/dates.js";
import { Pastille } from "./Legende.jsx";

export default function Detail({ epreuve, onVoirCarte, onFermer }) {
  if (!epreuve) {
    return (
      <div className="detail">
        <p className="muet">
          Sélectionnez une cyclosportive dans le calendrier, sur la carte ou
          dans la liste pour afficher son détail.
        </p>
      </div>
    );
  }
  const e = epreuve;
  const classe = classeDe(e.difficulte);
  const site = lienSur(e.site);
  const fiche = lienSur(e.url_source);
  const lieu =
    [e.lieu, e.dept_code ? `(${e.dept_code})` : null]
      .filter(Boolean)
      .join(" ") || "–";
  const parcours = Array.isArray(e.parcours) ? e.parcours : [];
  const localisee = Number.isFinite(e.lat) && Number.isFinite(e.lon);

  return (
    <article className="detail" aria-live="polite">
      <button
        type="button"
        className="fermer"
        aria-label="Fermer le détail"
        onClick={onFermer}
      >
        ×
      </button>
      <h2>{e.nom}</h2>
      <p className="detail-date">{dateLongue(e.date)}</p>
      <dl className="fiche">
        <dt>Lieu</dt>
        <dd>{lieu}</dd>
        <dt>Département</dt>
        <dd>{e.dept_nom ?? "–"}</dd>
        <dt>Région</dt>
        <dd>{e.region ?? "–"}</dd>
        <dt>Indice de difficulté</dt>
        <dd>
          <Pastille classe={classe} />
          {nombre(e.difficulte, 1)}{" "}
          <span className="muet">({classe.libelle})</span>
        </dd>
      </dl>
      <h3>Parcours</h3>
      {parcours.length ? (
        <ul>
          {parcours.map((p, i) => (
            <li key={i}>
              {nombre(p.km, 1)} km
              {p.dplus != null && ` · ${nombre(p.dplus)} m D+`}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muet">Parcours non renseigné.</p>
      )}
      {e.description && <p className="description">{e.description}</p>}
      <div className="liens">
        {site && (
          <a href={site} target="_blank" rel="noopener">
            Site officiel
          </a>
        )}
        {fiche && (
          <a href={fiche} target="_blank" rel="noopener">
            Fiche velo-cyclosport.com
          </a>
        )}
      </div>
      {localisee && (
        <button type="button" className="btn" onClick={() => onVoirCarte(e)}>
          Voir sur la carte
        </button>
      )}
    </article>
  );
}
