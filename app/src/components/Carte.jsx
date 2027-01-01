import { useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { CLASSES, classeDe } from "../lib/difficulte.js";
import { dateLongue, nombre } from "../lib/dates.js";
import Indice from "./Indice.jsx";
import MiniCalendrier from "./MiniCalendrier.jsx";
import "../styles/carte.css";

// France métropolitaine continentale.
const FRANCE = [
  [42.2, -4.8],
  [51.1, 8.3],
];
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

// Positions d'affichage : les épreuves aux coordonnées identiques sont
// réparties en cercle, en pixels, recalculé à chaque zoom.
function positionner(carte, localises) {
  const groupes = new Map();
  for (const e of localises) {
    const cle = `${e.lat},${e.lon}`;
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push(e);
  }
  const res = [];
  for (const g of groupes.values()) {
    if (g.length === 1) {
      res.push({ e: g[0], pos: [g[0].lat, g[0].lon] });
      continue;
    }
    const centre = carte.latLngToContainerPoint([g[0].lat, g[0].lon]);
    const r = 10 + 5 * g.length;
    g.forEach((e, i) => {
      const angle = (2 * Math.PI * i) / g.length;
      const ll = carte.containerPointToLatLng([
        centre.x + r * Math.cos(angle),
        centre.y + r * Math.sin(angle),
      ]);
      res.push({ e, pos: [ll.lat, ll.lng] });
    });
  }
  return res;
}

const difficulteDe = (e) => (Number.isFinite(e.difficulte) ? e.difficulte : -1);

const rayonPour = (zoom) => Math.round(Math.min(11, Math.max(7, zoom + 1)));

// Bulle : marge minimale au bord de la carte (px).
const MARGE_BULLE = 8;
// Écart vertical entre la pastille et la bulle : 10px d'offset, plus les 6px
// de marge que Leaflet met en CSS sur .leaflet-tooltip-top / -bottom.
const ECART_BULLE = 16;

// Place la bulle au-dessus ou au-dessous de la pastille (selon la moitié de
// la carte, ou l'autre côté si celui-ci manque de place), puis la décale
// horizontalement pour qu'elle reste dans la carte. Leaflet centre la bulle
// sur son point d'ancrage : le décalage passe donc par offset.
function placerBulle(carte, bulle) {
  const el = bulle.getElement();
  if (!el) return;
  const taille = carte.getSize();
  const p = carte.latLngToContainerPoint(bulle.getLatLng());
  const largeur = el.offsetWidth;
  const hauteur = el.offsetHeight;
  const tient = (sens) =>
    sens === "top"
      ? p.y - hauteur - ECART_BULLE >= MARGE_BULLE
      : p.y + hauteur + ECART_BULLE <= taille.y - MARGE_BULLE;
  let direction = p.y > taille.y / 2 ? "top" : "bottom";
  if (!tient(direction)) {
    const autre = direction === "top" ? "bottom" : "top";
    if (tient(autre)) direction = autre;
  }
  let dx = 0;
  if (p.x - largeur / 2 < MARGE_BULLE) {
    dx = MARGE_BULLE - (p.x - largeur / 2);
  } else if (p.x + largeur / 2 > taille.x - MARGE_BULLE) {
    dx = taille.x - MARGE_BULLE - (p.x + largeur / 2);
  }
  bulle.options.direction = direction;
  bulle.options.offset = [dx, direction === "top" ? -10 : 10];
  bulle.update();
}

function Bulle({ e }) {
  const chiffres = [
    e.distance_max != null && `${nombre(e.distance_max, 1)} km`,
    e.dplus_max != null && `${nombre(e.dplus_max)} m D+`,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Tooltip
      className="carte-bulle"
      opacity={1}
      direction="top"
      offset={[0, -10]}
    >
      <div className="carte-bulle-texte">
        <strong className="carte-bulle-nom">{e.nom}</strong>
        <span>{dateLongue(e.date)}</span>
        <span>{[e.lieu, e.dept_code].filter(Boolean).join(", ")}</span>
        {chiffres && <span>{chiffres}</span>}
        <Indice valeur={e.difficulte} />
      </div>
      <MiniCalendrier date={e.date} difficulte={e.difficulte} />
    </Tooltip>
  );
}

function Marqueurs({ localises, selectionId, onSelect }) {
  const carte = useMap();
  const [zoom, setZoom] = useState(() => carte.getZoom());
  const marqueurs = useRef(new Map());
  const halo = useRef(null);
  useMapEvents({ zoomend: () => setZoom(carte.getZoom()) });

  // Tri du plus facile au plus difficile : le dernier tracé est au-dessus.
  const positions = useMemo(
    () =>
      positionner(carte, localises).sort(
        (a, b) => difficulteDe(a.e) - difficulteDe(b.e),
      ),
    [carte, localises, zoom],
  );
  const rayon = rayonPour(zoom);
  const choisie = positions.find(({ e }) => e.id === selectionId);

  // Leaflet empile dans l'ordre d'ajout, pas dans l'ordre React.
  useEffect(() => {
    for (const { e } of positions) {
      marqueurs.current.get(e.id)?.bringToFront();
    }
    if (choisie) {
      halo.current?.bringToFront();
      marqueurs.current.get(choisie.e.id)?.bringToFront();
    }
  }, [positions, choisie]);

  // Placement de la bulle. Leaflet l'ouvre avant que React ait rendu son
  // contenu (largeur encore nulle) : on place donc à l'ouverture, puis à chaque
  // changement de taille de la bulle (ResizeObserver) jusqu'à sa fermeture.
  // Les portails React ne se remontent pas à la réouverture : cette écoute
  // couvre donc les deux cas sans dépendre de l'ordre des rendus.
  useEffect(() => {
    let observateur = null;
    const arreter = () => observateur?.disconnect();
    const surOuverture = (ev) => {
      const el = ev.tooltip.getElement();
      if (!el) return;
      arreter();
      placerBulle(carte, ev.tooltip);
      observateur = new ResizeObserver(() => placerBulle(carte, ev.tooltip));
      observateur.observe(el);
    };
    carte.on({ tooltipopen: surOuverture, tooltipclose: arreter });
    return () => {
      carte.off({ tooltipopen: surOuverture, tooltipclose: arreter });
      arreter();
    };
  }, [carte]);

  return (
    <>
      {choisie && (
        <CircleMarker
          ref={halo}
          center={choisie.pos}
          radius={rayon + 11}
          interactive={false}
          pathOptions={{
            stroke: false,
            fillColor: "#ffd21f", // --jaune, en dur pour l'attribut SVG
            fillOpacity: 0.85,
          }}
        />
      )}
      {positions.map(({ e, pos }) => {
        const classe = classeDe(e.difficulte);
        const actif = e.id === selectionId;
        return (
          <CircleMarker
            key={e.id}
            ref={(m) => {
              if (m) marqueurs.current.set(e.id, m);
              else marqueurs.current.delete(e.id);
            }}
            center={pos}
            radius={actif ? rayon + 3 : rayon}
            pathOptions={{
              color: actif ? "#16181d" : "#ffffff",
              weight: actif ? 4 : 1.5,
              fillColor: classe.fond,
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSelect(e) }}
          >
            <Bulle e={e} />
          </CircleMarker>
        );
      })}
    </>
  );
}

// Pilotage de la carte : invalidateSize à l'affichage, centrage sur demande uniquement.
function Pilotage({ visible, demande }) {
  const carte = useMap();
  const ajustee = useRef(false);
  const dernierJeton = useRef(null);

  useEffect(() => {
    if (!visible) return;
    carte.invalidateSize({ animate: false });
    if (!ajustee.current) {
      carte.fitBounds(FRANCE, { animate: false });
      ajustee.current = true;
    }
  }, [visible, carte]);

  useEffect(() => {
    if (!demande || !visible || demande.jeton === dernierJeton.current) return;
    dernierJeton.current = demande.jeton;
    carte.setView([demande.lat, demande.lon], Math.max(carte.getZoom(), 9), {
      animate: false,
    });
    // Recentre dans la partie que le volet de détail (420px) laisse visible.
    if (window.matchMedia("(min-width: 720px)").matches) {
      const { right } = carte.getContainer().getBoundingClientRect();
      const masque = Math.max(0, right - (window.innerWidth - 420));
      carte.panBy([masque / 2, 0], { animate: false });
    }
  }, [demande, visible, carte]);

  return null;
}

export default function Carte({
  evenements,
  selectionId,
  onSelect,
  visible,
  demande,
}) {
  const localises = useMemo(
    () =>
      evenements.filter(
        (e) => Number.isFinite(e.lat) && Number.isFinite(e.lon),
      ),
    [evenements],
  );
  const sans = evenements.length - localises.length;
  return (
    <div className="carte">
      {/* Le cadre porte la légende : en superposition sur la carte (bureau),
          ou sous elle (téléphone). La carte, elle, reste en overflow hidden. */}
      <div className="carte-cadre">
        <div
          className="carte-zone"
          role="region"
          aria-label="Carte des cyclosportives"
        >
          <MapContainer
            center={[46.6, 2.5]}
            zoom={5.5}
            zoomSnap={0.25}
            scrollWheelZoom
            className="carte-leaflet"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution={ATTRIBUTION}
              maxZoom={18}
            />
            <Pilotage visible={visible} demande={demande} />
            <Marqueurs
              localises={localises}
              selectionId={selectionId}
              onSelect={onSelect}
            />
          </MapContainer>
        </div>
        <div className="carte-legende">
          <p className="carte-legende-titre">Difficulté</p>
          <ul className="carte-legende-liste">
            {CLASSES.map((c) => (
              <li key={c.id} className="carte-legende-classe">
                <span
                  className="carte-legende-point"
                  style={{ background: c.fond }}
                />
                {c.libelle}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {sans > 0 && (
        <p className="carte-note">
          {sans} cyclosportive{sans > 1 ? "s" : ""} sans coordonnées{" "}
          {sans > 1 ? "ne sont pas affichées" : "n'est pas affichée"} sur la
          carte.
        </p>
      )}
    </div>
  );
}
