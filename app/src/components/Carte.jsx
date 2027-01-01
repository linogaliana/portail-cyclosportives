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

function Bulle({ e }) {
  const chiffres = [
    e.distance_max != null && `${nombre(e.distance_max, 1)} km`,
    e.dplus_max != null && `${nombre(e.dplus_max)} m D+`,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Tooltip className="carte-bulle" direction="top" offset={[0, -10]}>
      <strong className="carte-bulle-nom">{e.nom}</strong>
      <span>{dateLongue(e.date)}</span>
      <span>{[e.lieu, e.dept_code].filter(Boolean).join(", ")}</span>
      {chiffres && <span>{chiffres}</span>}
      <Indice valeur={e.difficulte} />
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
