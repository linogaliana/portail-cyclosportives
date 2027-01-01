import MiniCalendrier from "./MiniCalendrier.jsx";
import MiniCarte from "./MiniCarte.jsx";

const rien = () => {};

// Bulle de survol d'une ligne : calendrier et position de la course. Réservée à
// la souris : au toucher et au clavier, le volet de détail montre la même chose.
export default function ApercuListe({ epreuve: e, x, haut, bas }) {
  // Sous la ligne dans la moitié haute de l'écran, au-dessus sinon.
  const vertical =
    bas > window.innerHeight / 2
      ? { bottom: window.innerHeight - haut + 6 }
      : { top: bas + 6 };
  return (
    <div
      className="liste-apercu"
      aria-hidden="true"
      style={{ left: `min(${x}px, calc(100vw - 25rem))`, ...vertical }}
    >
      <MiniCalendrier date={e.date} difficulte={e.difficulte} />
      {Number.isFinite(e.lat) && Number.isFinite(e.lon) && (
        <MiniCarte
          evenements={[e]}
          libelle=""
          selectionId={e.id}
          survolId={null}
          onSurvol={rien}
          onSelect={rien}
        />
      )}
    </div>
  );
}
