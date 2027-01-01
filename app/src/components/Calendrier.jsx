import { useMemo, useRef, useState } from "react";
import Indice from "./Indice.jsx";
import LienAgenda from "./LienAgenda.jsx";
import MiniCarte from "./MiniCarte.jsx";
import { classeDe } from "../lib/difficulte.js";
import {
  dateLongue,
  dateUTC,
  grilleMois,
  nombre,
  nomMois,
} from "../lib/dates.js";
import "../styles/calendrier.css";

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];
const JOUR_COURT = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  timeZone: "UTC",
});
const pad = (n) => String(n).padStart(2, "0");
const courses = (n) => `${n} course${n > 1 ? "s" : ""}`;

// Mois puis jours, dans l'ordre chronologique.
function organiser(evenements) {
  const mois = new Map();
  const tries = [...evenements].sort((a, b) => a.date.localeCompare(b.date));
  for (const e of tries) {
    const cle = e.date.slice(0, 7);
    if (!mois.has(cle)) mois.set(cle, { cle, total: 0, jours: new Map() });
    const m = mois.get(cle);
    m.total++;
    if (!m.jours.has(e.date)) m.jours.set(e.date, []);
    m.jours.get(e.date).push(e);
  }
  return [...mois.values()];
}

// Couleur d'un jour : celle de son épreuve la plus difficile.
function plusDifficile(evs) {
  return evs.reduce((x, e) =>
    (e.difficulte ?? -Infinity) > (x.difficulte ?? -Infinity) ? e : x,
  );
}

function MiniMois({ mois, selectionId, onJour }) {
  const { decalage, nbJours } = grilleMois(mois.cle);

  return (
    <div className="cal-grille">
      {JOURS.map((j, i) => (
        <span key={i} className="cal-entete" aria-hidden="true">
          {j}
        </span>
      ))}
      {Array.from({ length: decalage }, (_, i) => (
        <span key={`b${i}`} />
      ))}
      {Array.from({ length: nbJours }, (_, i) => {
        const iso = `${mois.cle}-${pad(i + 1)}`;
        const evs = mois.jours.get(iso);
        if (!evs) {
          return (
            <span key={iso} className="cal-case" aria-hidden="true">
              {i + 1}
            </span>
          );
        }
        const classe = classeDe(plusDifficile(evs).difficulte);
        const actif = evs.some((e) => e.id === selectionId);
        return (
          <button
            key={iso}
            type="button"
            className={`cal-case cal-case-evt${actif ? " cal-case-actif" : ""}`}
            style={{ background: classe.fond, color: classe.texte }}
            aria-label={`${dateLongue(iso)} : ${courses(evs.length)}`}
            onClick={() => onJour(iso, evs)}
          >
            {i + 1}
            {evs.length > 1 && <sup className="cal-compte">{evs.length}</sup>}
          </button>
        );
      })}
    </div>
  );
}

function Chiffre({ valeur, unite, absent }) {
  if (valeur == null) {
    return (
      <span className="cal-chiffre">
        <span aria-hidden="true">–</span>
        <span className="sr-only">{absent}</span>
      </span>
    );
  }
  return (
    <span className="cal-chiffre">
      {nombre(valeur)} {unite}
    </span>
  );
}

function Ligne({ e, actif, premier, survole, onSurvol, onSelect }) {
  const lieu = [e.lieu, e.dept_nom].filter(Boolean).join(", ");
  return (
    <button
      type="button"
      className={`cal-ligne${survole ? " cal-ligne-survol" : ""}`}
      aria-current={actif ? "true" : undefined}
      data-jour={premier ? e.date : undefined}
      onClick={() => onSelect(e)}
      onPointerEnter={(ev) => {
        if (ev.pointerType === "mouse") onSurvol(e.id);
      }}
      onPointerLeave={() => onSurvol(null)}
      onFocus={() => onSurvol(e.id)}
      onBlur={() => onSurvol(null)}
    >
      <span className="cal-texte">
        <span className="cal-nom">{e.nom}</span>
        {lieu && <span className="cal-lieu">{lieu}</span>}
      </span>
      <Chiffre
        valeur={e.distance_max}
        unite="km"
        absent="distance non renseignée"
      />
      <Chiffre
        valeur={e.dplus_max}
        unite="m D+"
        absent="dénivelé non renseigné"
      />
      <span className="cal-indice">
        <span className="sr-only">
          indice de difficulté
          {e.difficulte == null ? " non renseigné" : ""}
        </span>
        <Indice valeur={e.difficulte} />
      </span>
    </button>
  );
}

function Mois({ mois, selectionId, onSelect, onJour }) {
  const [survolId, setSurvolId] = useState(null);
  const evenements = useMemo(() => [...mois.jours.values()].flat(), [mois]);
  const nom = nomMois(Number(mois.cle.slice(5))).toLowerCase();

  return (
    <section className="cal-mois" aria-labelledby={`cal-${mois.cle}`}>
      <div className="cal-cote">
        <div className="cal-agenda">
          <h3 id={`cal-${mois.cle}`} className="cal-titre">
            {nomMois(Number(mois.cle.slice(5)))}
          </h3>
          <p className="cal-total">{courses(mois.total)}</p>
          <MiniMois mois={mois} selectionId={selectionId} onJour={onJour} />
        </div>
        <MiniCarte
          evenements={evenements}
          libelle={`Carte de France : ${courses(mois.total)} en ${nom}`}
          selectionId={selectionId}
          survolId={survolId}
          onSurvol={setSurvolId}
          onSelect={onSelect}
        />
      </div>
      <div className="cal-jours">
        {[...mois.jours].map(([iso, evs]) => (
          <div key={iso} className="cal-jour">
            <h4 className="cal-date">
              <span aria-hidden="true" className="cal-semaine">
                {JOUR_COURT.format(dateUTC(iso))}
              </span>
              <span aria-hidden="true" className="cal-numero">
                {Number(iso.slice(8))}
              </span>
              <span className="sr-only">{dateLongue(iso)}</span>
            </h4>
            <ul className="cal-lignes">
              {evs.map((e, i) => (
                <li key={e.id} className="cal-item">
                  <Ligne
                    e={e}
                    actif={e.id === selectionId}
                    premier={i === 0}
                    survole={e.id === survolId}
                    onSurvol={setSurvolId}
                    onSelect={onSelect}
                  />
                  <LienAgenda epreuve={e} className="cal-ajout" />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Calendrier({ evenements, selectionId, onSelect }) {
  const mois = useMemo(() => organiser(evenements), [evenements]);
  const racine = useRef(null);

  if (!mois.length) return null;

  function clicJour(iso, evs) {
    if (evs.length === 1) {
      onSelect(evs[0]);
      return;
    }
    const ligne = racine.current?.querySelector(`[data-jour="${iso}"]`);
    if (!ligne) return;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ligne.focus({ preventScroll: true });
    ligne.scrollIntoView({
      block: "start",
      behavior: calme ? "auto" : "smooth",
    });
  }

  return (
    <div className="cal-racine" ref={racine}>
      {mois.map((m) => (
        <Mois
          key={m.cle}
          mois={m}
          selectionId={selectionId}
          onSelect={onSelect}
          onJour={clicJour}
        />
      ))}
    </div>
  );
}
