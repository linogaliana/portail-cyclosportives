import { dateUTC, lienSur, nomMois } from "../lib/dates.js";
import { plageMois } from "../lib/filtres.js";
import BoutonTheme from "./BoutonTheme.jsx";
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
        <div className="entete-outils">
          <a
            className="entete-github"
            href="https://github.com/linogaliana/portail-cyclosportives"
            target="_blank"
            rel="noopener"
            aria-label="Code source sur GitHub"
            title="Code source sur GitHub"
          >
            <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
              <path
                fill="currentColor"
                d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
              />
            </svg>
          </a>
          <BoutonTheme />
        </div>
      </div>
      {children}
    </header>
  );
}
