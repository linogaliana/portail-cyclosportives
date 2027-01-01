import { useEffect, useId, useRef, useState } from "react";
import Curseur from "./Curseur.jsx";
import { CLASSES } from "../lib/difficulte.js";
import { nomMois } from "../lib/dates.js";
import { BORNES, filtresActifs, limite, resumePlage } from "../lib/filtres.js";
import "../styles/filtres.css";

const BUREAU = "(min-width: 721px)";

// Filtres contrôlés ; children = sélecteur de vue, placé en tête de barre.
// Seule la recherche et le bouton « Filtrer » restent visibles ; le reste
// vit dans un panneau ouvert par ce bouton.
export default function Filtres({
  valeur,
  onChange,
  onEffacer,
  regions,
  total,
  children,
}) {
  const [ouvert, setOuvert] = useState(false);
  const idPanneau = useId();
  const idRegions = useId();
  const idParcours = useId();
  const idDifficulte = useId();
  const barre = useRef(null);
  const bouton = useRef(null);

  const maj = (patch) => onChange({ ...valeur, ...patch });
  // Retire un filtre, puis rend le focus au bouton pour ne pas le perdre.
  const retirer = (patch) => {
    maj(patch);
    bouton.current?.focus();
  };
  const fermer = () => {
    setOuvert(false);
    bouton.current?.focus();
  };
  const basculer = (liste, id) =>
    liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id];

  // Échap ferme le panneau. Capture : passe avant le volet de détail.
  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      fermer();
    };
    document.addEventListener("keydown", surTouche, true);
    return () => document.removeEventListener("keydown", surTouche, true);
  }, [ouvert]);

  // Clic hors de la barre et du panneau : fermeture (bureau seulement).
  useEffect(() => {
    if (!ouvert) return;
    const horsBarre = (ev) => {
      if (!window.matchMedia(BUREAU).matches) return;
      if (!barre.current?.contains(ev.target)) setOuvert(false);
    };
    document.addEventListener("pointerdown", horsBarre);
    return () => document.removeEventListener("pointerdown", horsBarre);
  }, [ouvert]);

  const nbChoix =
    valeur.regions.length +
    valeur.classes.length +
    (limite(valeur.km, BORNES.km) ? 1 : 0) +
    (limite(valeur.dplus, BORNES.dplus) ? 1 : 0);

  // Étiquettes des filtres actifs, chacune avec le patch qui la retire.
  const etiquettes = [];
  if (valeur.texte)
    etiquettes.push({
      cle: "texte",
      libelle: `« ${valeur.texte} »`,
      patch: { texte: "" },
    });
  for (const r of valeur.regions)
    etiquettes.push({
      cle: `region-${r}`,
      libelle: r,
      patch: { regions: valeur.regions.filter((x) => x !== r) },
    });
  for (const c of CLASSES.filter((c) => valeur.classes.includes(c.id)))
    etiquettes.push({
      cle: `classe-${c.id}`,
      libelle: `Difficulté ${c.libelle}`,
      point: c.fond,
      patch: { classes: valeur.classes.filter((x) => x !== c.id) },
    });
  if (limite(valeur.km, BORNES.km))
    etiquettes.push({
      cle: "km",
      libelle: resumePlage(valeur.km, BORNES.km, "km"),
      patch: { km: [BORNES.km.min, BORNES.km.max] },
    });
  if (limite(valeur.dplus, BORNES.dplus))
    etiquettes.push({
      cle: "dplus",
      libelle: `${resumePlage(valeur.dplus, BORNES.dplus, "m")} D+`,
      patch: { dplus: [BORNES.dplus.min, BORNES.dplus.max] },
    });
  if (valeur.mois)
    etiquettes.push({
      cle: "mois",
      libelle: nomMois(Number(valeur.mois)),
      patch: { mois: "" },
    });

  const libelleVoir =
    total === 0
      ? "Aucune course"
      : total === 1
        ? "Voir la course"
        : `Voir les ${total} courses`;

  return (
    <form
      ref={barre}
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
          <button
            ref={bouton}
            type="button"
            className="filtres-ouvrir"
            aria-expanded={ouvert}
            aria-controls={idPanneau}
            onClick={() => setOuvert((o) => !o)}
          >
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
              <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="8" cy="17" r="2" />
            </svg>
            Filtrer
            {nbChoix > 0 && (
              <>
                <span className="filtres-badge" aria-hidden="true">
                  {nbChoix}
                </span>
                <span className="sr-only">
                  {nbChoix} actif{nbChoix > 1 ? "s" : ""}
                </span>
              </>
            )}
          </button>
          <p className="filtres-compte" aria-live="polite">
            {total} course{total > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {filtresActifs(valeur) && (
        <div className="conteneur filtres-actifs">
          <ul className="filtres-liste">
            {etiquettes.map((e) => (
              <li key={e.cle}>
                <button
                  type="button"
                  className="filtres-etiquette"
                  aria-label={`Retirer le filtre : ${e.libelle}`}
                  onClick={() => retirer(e.patch)}
                >
                  {e.point && (
                    <span
                      className="filtres-point"
                      aria-hidden="true"
                      style={{ background: e.point }}
                    />
                  )}
                  <span>{e.libelle}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="filtres-effacer"
            onClick={() => {
              onEffacer();
              bouton.current?.focus();
            }}
          >
            Tout effacer
          </button>
        </div>
      )}

      {ouvert && (
        <div
          id={idPanneau}
          className="filtres-panneau-choix"
          role="group"
          aria-label="Filtres"
        >
          <div className="conteneur filtres-choix-corps">
            <section
              className="filtres-section filtres-section-regions"
              aria-labelledby={idRegions}
            >
              <h3 id={idRegions} className="filtres-titre">
                Régions
              </h3>
              <p className="filtres-aide">Toutes si aucune n'est choisie</p>
              <div className="filtres-puces">
                {regions.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className="filtres-puce"
                    aria-pressed={valeur.regions.includes(r)}
                    onClick={() =>
                      maj({ regions: basculer(valeur.regions, r) })
                    }
                  >
                    {r}
                  </button>
                ))}
              </div>
            </section>

            <section className="filtres-section" aria-labelledby={idParcours}>
              <h3 id={idParcours} className="filtres-titre">
                Parcours
              </h3>
              <div className="filtres-parcours">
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
              </div>
            </section>

            <section className="filtres-section" aria-labelledby={idDifficulte}>
              <h3 id={idDifficulte} className="filtres-titre">
                Difficulté
              </h3>
              <div className="filtres-puces">
                {CLASSES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="filtres-puce"
                    aria-pressed={valeur.classes.includes(c.id)}
                    onClick={() =>
                      maj({ classes: basculer(valeur.classes, c.id) })
                    }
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
            </section>

            <div className="filtres-pied">
              <button
                type="button"
                className="filtres-valider"
                onClick={fermer}
              >
                {libelleVoir}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
