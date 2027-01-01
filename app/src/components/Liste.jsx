import { useMemo, useState } from "react";
import { classeDe } from "../lib/difficulte.js";
import { dateTableau, nombre } from "../lib/dates.js";
import { Pastille } from "./Legende.jsx";

const COLONNES = [
  { cle: "date", libelle: "Date" },
  { cle: "nom", libelle: "Nom" },
  { cle: "lieu", libelle: "Lieu" },
  { cle: "region", libelle: "Région" },
  { cle: "distance_max", libelle: "Distance max", num: true },
  { cle: "dplus_max", libelle: "D+ max", num: true },
  { cle: "difficulte", libelle: "Difficulté", num: true },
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

export default function Liste({ evenements, selectionId, onSelect }) {
  const [tri, setTri] = useState({ cle: "date", sens: 1 });
  const lignes = useMemo(
    () => [...evenements].sort((a, b) => comparer(a, b, tri)),
    [evenements, tri],
  );

  function trier(cle) {
    setTri((t) => (t.cle === cle ? { cle, sens: -t.sens } : { cle, sens: 1 }));
  }

  return (
    <div className="table-wrap">
      <table className="liste-table">
        <caption className="sr-only">Cyclosportives filtrées, triables</caption>
        <thead>
          <tr>
            {COLONNES.map((c) => (
              <th
                key={c.cle}
                scope="col"
                className={c.num ? "num" : undefined}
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
                  className="tri"
                  onClick={() => trier(c.cle)}
                >
                  {c.libelle}
                  {tri.cle === c.cle && (
                    <span aria-hidden="true">{tri.sens > 0 ? " ▲" : " ▼"}</span>
                  )}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((e) => {
            const classe = classeDe(e.difficulte);
            return (
              <tr
                key={e.id}
                tabIndex={0}
                className={e.id === selectionId ? "actif" : undefined}
                aria-current={e.id === selectionId ? "true" : undefined}
                onClick={() => onSelect(e)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter") {
                    ev.preventDefault();
                    onSelect(e);
                  }
                }}
              >
                <td>{dateTableau(e.date)}</td>
                <td>{e.nom}</td>
                <td>
                  {e.lieu ?? "–"}
                  {e.dept_code ? ` (${e.dept_code})` : ""}
                </td>
                <td>{e.region ?? "–"}</td>
                <td className="num">
                  {e.distance_max != null
                    ? `${nombre(e.distance_max)} km`
                    : "–"}
                </td>
                <td className="num">
                  {e.dplus_max != null ? `${nombre(e.dplus_max)} m` : "–"}
                </td>
                <td className="num">
                  <Pastille classe={classe} />
                  {nombre(e.difficulte, 1)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
