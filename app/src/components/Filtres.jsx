import { useId } from "react";
import Curseur from "./Curseur.jsx";
import { CLASSES } from "../lib/difficulte.js";
import { BORNES, filtresActifs } from "../lib/filtres.js";
import "../styles/filtres.css";

// Filtres contrôlés ; children = sélecteur de vue, placé en tête de barre.
export default function Filtres({
  valeur,
  onChange,
  onEffacer,
  regions,
  total,
  children,
}) {
  const idDifficulte = useId();
  const maj = (patch) => onChange({ ...valeur, ...patch });
  const basculer = (id) =>
    maj({
      classes: valeur.classes.includes(id)
        ? valeur.classes.filter((c) => c !== id)
        : [...valeur.classes, id],
    });

  return (
    <form
      className="filtres"
      role="search"
      aria-label="Filtres des cyclosportives"
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="conteneur filtres-rangee">
        <div className="filtres-vue">{children}</div>
        <div className="filtres-champs">
          <label className="filtres-recherche">
            <span className="sr-only">Recherche</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5 21 21" />
            </svg>
            <input
              type="search"
              value={valeur.texte}
              placeholder="Nom, lieu, département"
              autoComplete="off"
              onChange={(e) => maj({ texte: e.target.value })}
            />
          </label>
          <label className="filtres-choix">
            <span className="sr-only">Région</span>
            <select
              value={valeur.region}
              onChange={(e) => maj({ region: e.target.value })}
            >
              <option value="">Toutes les régions</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <Curseur
            libelle="Distance"
            unite="km"
            bornes={BORNES.km}
            valeur={valeur.km}
            onChange={(km) => maj({ km })}
          />
          <Curseur
            libelle="Dénivelé"
            unite="m"
            bornes={BORNES.dplus}
            valeur={valeur.dplus}
            onChange={(dplus) => maj({ dplus })}
          />
          <div
            className="filtres-puces"
            role="group"
            aria-labelledby={idDifficulte}
          >
            <span id={idDifficulte} className="filtres-legende">
              Difficulté
            </span>
            {CLASSES.map((c) => (
              <button
                key={c.id}
                type="button"
                className="filtres-puce"
                aria-pressed={valeur.classes.includes(c.id)}
                onClick={() => basculer(c.id)}
              >
                <span
                  className="filtres-point"
                  aria-hidden="true"
                  style={{ background: c.fond }}
                />
                {c.libelle}
              </button>
            ))}
          </div>
          <div className="filtres-fin">
            <p aria-live="polite">
              {total} course{total > 1 ? "s" : ""}
            </p>
            {filtresActifs(valeur) && (
              <button
                type="button"
                className="filtres-effacer"
                onClick={onEffacer}
              >
                Tout effacer
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
