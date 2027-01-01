import { useEffect, useId, useMemo, useRef, useState } from "react";
import { dateUTC, nomMois } from "../lib/dates.js";
import { plageMois } from "../lib/filtres.js";
import "../styles/entete.css";

const JOUR_MS = 86400000;
const MARGE_HAUTE = 26; // place de l'étiquette du sommet
const ABREGES = [
  "Janv.",
  "Févr.",
  "Mars",
  "Avr.",
  "Mai",
  "Juin",
  "Juil.",
  "Août",
  "Sept.",
  "Oct.",
  "Nov.",
  "Déc.",
];
const SEMAINE = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

// Nombre de courses par semaine (lundi à dimanche), semaines vides comprises.
function parSemaine(evenements, debut, fin) {
  const lundi = debut - ((new Date(debut).getUTCDay() + 6) % 7) * JOUR_MS;
  const semaines = [];
  for (let t = lundi; t < fin; t += 7 * JOUR_MS) semaines.push({ t, n: 0 });
  for (const e of evenements) {
    const i = Math.floor((dateUTC(e.date).getTime() - lundi) / (7 * JOUR_MS));
    if (semaines[i]) semaines[i].n++;
  }
  return semaines;
}

function useLargeur() {
  const ref = useRef(null);
  const [largeur, setLargeur] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new ResizeObserver(([entree]) =>
      setLargeur(entree.contentRect.width),
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, largeur];
}

// toutes fixe l'axe des mois ; evenements (filtrés hors mois) dessine le relief.
export default function Profil({ toutes, evenements, moisActif, onMois }) {
  const [ref, largeur] = useLargeur();
  const idClip = `profil-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const mois = useMemo(() => plageMois(toutes), [toutes]);
  if (!mois.length) return null;

  const debut = Date.UTC(mois[0].a, mois[0].m - 1, 1);
  const dernier = mois[mois.length - 1];
  const fin = Date.UTC(dernier.a, dernier.m, 1);
  const semaines = parSemaine(evenements, debut, fin);
  const sommet = semaines.reduce((x, s) => (s.n > x.n ? s : x), semaines[0]);

  const hauteur = largeur < 600 ? 100 : 150;
  const echelle = Math.max(4, sommet.n);
  const x = (t) =>
    Math.min(largeur, Math.max(0, ((t - debut) / (fin - debut)) * largeur));
  const y = (n) => hauteur - (n / echelle) * (hauteur - MARGE_HAUTE);
  const milieu = (s) => x(s.t + 3.5 * JOUR_MS);
  const trace = `M0 ${hauteur}${semaines
    .map((s) => `L${milieu(s)} ${y(s.n)}`)
    .join("")}L${largeur} ${hauteur}Z`;

  const actif = mois.find((m) => m.valeur === moisActif);
  const etiquette = sommet.n
    ? `${sommet.n} course${sommet.n > 1 ? "s" : ""}, semaine du ${SEMAINE.format(new Date(sommet.t))}`
    : "";
  // Largeur estimée du texte, pour le garder dans le cadre.
  const largeurTexte = etiquette.length * 7.2;
  const xTexte = Math.max(
    0,
    Math.min(largeur - largeurTexte, milieu(sommet) - largeurTexte / 2),
  );
  const compact = largeur / mois.length < 44;

  return (
    <div className="profil">
      <div className="conteneur">
        <div ref={ref} className="profil-relief" style={{ height: hauteur }}>
          {largeur > 0 && (
            <svg
              width={largeur}
              height={hauteur}
              role="img"
              aria-label={`Nombre de courses par semaine. ${etiquette ? `Maximum : ${etiquette}.` : "Aucune course."}`}
            >
              {actif && (
                <clipPath id={idClip}>
                  <rect
                    x={x(Date.UTC(actif.a, actif.m - 1, 1))}
                    y={0}
                    width={(actif.jours * JOUR_MS * largeur) / (fin - debut)}
                    height={hauteur}
                  />
                </clipPath>
              )}
              <path
                d={trace}
                className={`profil-trace${actif ? " profil-attenue" : ""}`}
              />
              {actif && (
                <path
                  d={trace}
                  className="profil-trace"
                  clipPath={`url(#${idClip})`}
                />
              )}
              {etiquette && (
                <text x={xTexte} y={y(sommet.n) - 8} className="profil-sommet">
                  {etiquette}
                </text>
              )}
            </svg>
          )}
        </div>
      </div>
      <div className="profil-base">
        <div className="conteneur">
          <div
            className="profil-mois"
            role="group"
            aria-label="Filtrer par mois"
            style={{
              gridTemplateColumns: mois
                .map((m) => `minmax(0, ${m.jours}fr)`)
                .join(" "),
            }}
          >
            {mois.map((m) => {
              const n = evenements.filter((e) =>
                e.date?.startsWith(`${m.a}-${m.valeur}`),
              ).length;
              const presse = m.valeur === moisActif;
              return (
                <button
                  key={`${m.a}-${m.valeur}`}
                  type="button"
                  className={`profil-bouton${n ? "" : " profil-vide"}`}
                  aria-pressed={presse}
                  aria-label={`${nomMois(m.m)} : ${n} course${n > 1 ? "s" : ""}`}
                  onClick={() => onMois(presse ? "" : m.valeur)}
                >
                  <span>
                    {compact ? nomMois(m.m).charAt(0) : ABREGES[m.m - 1]}
                  </span>
                  {!compact && <span className="profil-compte">{n}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
