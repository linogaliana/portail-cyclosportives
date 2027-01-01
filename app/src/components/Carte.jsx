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
import { classeDe } from "../lib/difficulte.js";
import { dateLongue } from "../lib/dates.js";

const FRANCE = [
  [41.2, -5.5],
  [51.3, 9.8],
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

function Marqueurs({ localises, selectionId, onSelect }) {
  const carte = useMap();
  const [version, setVersion] = useState(0);
  useMapEvents({ zoomend: () => setVersion((v) => v + 1) });
  const positions = useMemo(
    () => positionner(carte, localises),
    [carte, localises, version],
  );
  return positions.map(({ e, pos }) => {
    const classe = classeDe(e.difficulte);
    const actif = e.id === selectionId;
    return (
      <CircleMarker
        key={e.id}
        center={pos}
        radius={actif ? 12 : 8}
        pathOptions={{
          color: actif ? "#1f2328" : "#ffffff",
          weight: actif ? 3 : 2,
          fillColor: classe.fond,
          fillOpacity: 1,
        }}
        eventHandlers={{ click: () => onSelect(e) }}
      >
        <Tooltip direction="top" offset={[0, -8]}>
          <strong>{e.nom}</strong>
          <br />
          {dateLongue(e.date)}
          <br />
          {[e.lieu, e.dept_code].filter(Boolean).join(" · ")}
        </Tooltip>
      </CircleMarker>
    );
  });
}

// Pilotage de la carte : invalidateSize à l'affichage, centrage sur demande uniquement.
function Pilotage({ visible, demande }) {
  const carte = useMap();
  const ajustee = useRef(false);
  const dernierJeton = useRef(null);

  useEffect(() => {
    if (!visible) return;
    carte.invalidateSize();
    if (!ajustee.current) {
      carte.fitBounds(FRANCE);
      ajustee.current = true;
    }
  }, [visible, carte]);

  useEffect(() => {
    if (!demande || !visible || demande.jeton === dernierJeton.current) return;
    dernierJeton.current = demande.jeton;
    carte.setView([demande.lat, demande.lon], Math.max(carte.getZoom(), 9));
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
      <div
        className="carte-zone"
        role="region"
        aria-label="Carte des cyclosportives"
      >
        <MapContainer
          center={[46.6, 2.5]}
          zoom={5}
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
