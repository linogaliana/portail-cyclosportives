import { dateUTC, lienSur, nomMois } from "../lib/dates.js";
import { plageMois } from "../lib/filtres.js";
import "../styles/entete.css";

const JOUR = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function periode(epreuves) {
  const mois = plageMois(epreuves);
  if (!mois.length) return "";
  const nom = (x) => nomMois(x.m).toLowerCase();
  const premier = nom(mois[0]);
  const dernier = nom(mois[mois.length - 1]);
  if (mois.length === 1) return `, en ${premier}`;
  const de = /^[ao]/.test(premier) ? "d’" : "de ";
  return `, ${de}${premier} à ${dernier}`;
}

// donnees absente pendant le chargement ou après une erreur.
export default function Entete({ donnees, children }) {
  const lien = lienSur(donnees?.source);
  const genere = donnees ? dateUTC(donnees.genere_le) : null;
  const n = donnees?.epreuves.length ?? 0;
  return (
    <header className="entete">
      <div className="conteneur entete-texte">
        <h1 className="entete-titre">Cyclosportives 2027</h1>
        {donnees && (
          <div>
            <p className="entete-accroche">
              {n} course{n > 1 ? "s" : ""} en France
              {periode(donnees.epreuves)}.
            </p>
            <p className="entete-source">
              Données{" "}
              {lien ? (
                <a href={lien} target="_blank" rel="noopener">
                  velo-cyclosport.com
                </a>
              ) : (
                "velo-cyclosport.com"
              )}
              {Number.isFinite(genere.getTime()) && `, ${JOUR.format(genere)}`}
            </p>
          </div>
        )}
      </div>
      {children}
    </header>
  );
}
