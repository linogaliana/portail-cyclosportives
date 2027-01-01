import { useEffect, useMemo, useState } from "react";
import ApercuListe from "./ApercuListe.jsx";
import Indice from "./Indice.jsx";
import { dateUTC, nombre } from "../lib/dates.js";
import "../styles/liste.css";

const SEMAINE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  timeZone: "UTC",
});
const JOUR_MOIS = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const COLONNES = [
  { cle: "date", libelle: "Date" },
  { cle: "nom", libelle: "Nom" },
  { cle: "lieu", libelle: "Lieu" },
  { cle: "region", libelle: "Région" },
  {
    cle: "distance_max",
    libelle: "Distance max",
    court: "Distance",
    num: true,
  },
  { cle: "dplus_max", libelle: "D+ max", num: true },
  { cle: "difficulte", libelle: "Difficulté", court: "Indice", num: true },
];

// Les valeurs absentes restent en fin de liste, quel que soit le sens.
function comparer(a, b, tri) {
  const va = a[tri.cle];
  const vb = b[tri.cle];
  const na = va == null || va === "";
  const nb = vb == null || vb === "";
  if (na || nb) return na === nb ? 0 : na ? 1 : -1;
  const num = COLONNES.find((c) => c.cle === tri.cle)?.num;
  const r = num
    ? va - vb
    : String(va).localeCompare(String(vb), "fr", {
        sensitivity: "base",
        numeric: true,
      });
  return tri.sens * r;
}

function Fleche({ sens }) {
  return (
    <svg
      className="liste-fleche"
      viewBox="0 0 10 12"
      width="10"
      height="12"
      aria-hidden="true"
    >
      <path
        d={sens > 0 ? "M5 11V1M1 5l4-4 4 4" : "M5 1v10M1 7l4 4 4-4"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export default function Liste({ evenements, selectionId, onSelect }) {
  const [tri, setTri] = useState({ cle: "date", sens: 1 });
  const lignes = useMemo(
    () => [...evenements].sort((a, b) => comparer(a, b, tri)),
    [evenements, tri],
  );
  // Référence des barres de distance.
  const kmMax = useMemo(
    () => evenements.reduce((m, e) => Math.max(m, e.distance_max ?? 0), 0),
    [evenements],
  );

  const [survol, setSurvol] = useState(null);
  // Une ligne retirée par les filtres ne signale pas la sortie de la souris.
  const apercu = survol && evenements.includes(survol.epreuve) ? survol : null;

  // La bulle est fixe à l'écran : elle ne suivrait pas sa ligne.
  useEffect(() => {
    if (!survol) return;
    const fermer = () => setSurvol(null);
    window.addEventListener("scroll", fermer, true);
    return () => window.removeEventListener("scroll", fermer, true);
  }, [survol]);

  function survoler(ev, epreuve) {
    if (ev.pointerType !== "mouse") return;
    const { top, bottom } = ev.currentTarget.getBoundingClientRect();
    setSurvol({ epreuve, x: ev.clientX, haut: top, bas: bottom });
  }

  function trier(cle) {
    setTri((t) => (t.cle === cle ? { cle, sens: -t.sens } : { cle, sens: 1 }));
  }

  return (
    <>
      <div className="liste-cadre">
        <table className="liste-table">
          <caption className="sr-only">
            Cyclosportives filtrées, triables
          </caption>
          <thead>
            <tr>
              {COLONNES.map((c) => (
                <th
                  key={c.cle}
                  scope="col"
                  className={`liste-col-${c.cle}${c.num ? " liste-num" : ""}`}
                  aria-sort={
                    tri.cle === c.cle
                      ? tri.sens > 0
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    className="liste-tri"
                    onClick={() => trier(c.cle)}
                  >
                    <span className={c.court ? "liste-long" : undefined}>
                      {c.libelle}
                    </span>
                    {c.court && <span className="liste-court">{c.court}</span>}
                    {tri.cle === c.cle && <Fleche sens={tri.sens} />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((e) => {
              const date = dateUTC(e.date);
              const lieu = e.lieu
                ? `${e.lieu}${e.dept_code ? ` (${e.dept_code})` : ""}`
                : null;
              return (
                <tr
                  key={e.id}
                  tabIndex={0}
                  aria-current={e.id === selectionId ? "true" : undefined}
                  onClick={() => {
                    setSurvol(null);
                    onSelect(e);
                  }}
                  onPointerEnter={(ev) => survoler(ev, e)}
                  onPointerLeave={() => setSurvol(null)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onSelect(e);
                    }
                  }}
                >
                  <td className="liste-col-date">
                    <span className="liste-semaine">
                      {SEMAINE.format(date)}
                    </span>{" "}
                    <span className="liste-jour">{JOUR_MOIS.format(date)}</span>
                  </td>
                  <td className="liste-col-nom">
                    <span className="liste-nom">{e.nom}</span>
                    {lieu && <span className="liste-sous">{lieu}</span>}
                  </td>
                  <td className="liste-col-lieu">{lieu ?? "–"}</td>
                  <td className="liste-col-region">{e.region ?? "–"}</td>
                  <td className="liste-col-distance_max liste-num">
                    {e.distance_max != null ? (
                      <>
                        <span className="liste-chiffre">
                          {nombre(e.distance_max)} km
                        </span>
                        <span className="liste-barre" aria-hidden="true">
                          <span
                            style={{
                              width: `${kmMax ? (e.distance_max / kmMax) * 100 : 0}%`,
                            }}
                          />
                        </span>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className="liste-col-dplus_max liste-num">
                    <span className="liste-chiffre">
                      {e.dplus_max != null ? `${nombre(e.dplus_max)} m` : "–"}
                    </span>
                  </td>
                  <td className="liste-col-difficulte liste-num">
                    <Indice valeur={e.difficulte} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {apercu && <ApercuListe key={apercu.epreuve.id} {...apercu} />}
    </>
  );
}
