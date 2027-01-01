import { useRef } from "react";
import "../styles/filtres.css";

const idOnglet = (base, id) => `${base}-tab-${id}`;
const idPanneau = (base, id) => `${base}-panel-${id}`;

// Onglets accessibles. base (useId) relie la liste à ses panneaux.
export function OngletsListe({ base, items, actif, onChange }) {
  const boutons = useRef([]);
  const n = items.length;

  function clavier(e, i) {
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % n;
    else if (e.key === "ArrowLeft") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    if (j === null) return;
    e.preventDefault();
    onChange(items[j].id);
    boutons.current[j]?.focus();
  }

  return (
    <div role="tablist" aria-label="Vues" className="filtres-onglets">
      {items.map((it, i) => (
        <button
          key={it.id}
          ref={(el) => {
            boutons.current[i] = el;
          }}
          type="button"
          role="tab"
          id={idOnglet(base, it.id)}
          aria-controls={idPanneau(base, it.id)}
          aria-selected={actif === it.id}
          tabIndex={actif === it.id ? 0 : -1}
          className="filtres-onglet"
          onClick={() => onChange(it.id)}
          onKeyDown={(e) => clavier(e, i)}
        >
          {it.libelle}
        </button>
      ))}
    </div>
  );
}

// Le panneau reste monté (attribut hidden) pour conserver l'état de la carte.
export function OngletPanneau({ base, id, actif, children }) {
  return (
    <div
      role="tabpanel"
      id={idPanneau(base, id)}
      aria-labelledby={idOnglet(base, id)}
      hidden={actif !== id}
      tabIndex={0}
      className="filtres-panneau"
    >
      {children}
    </div>
  );
}
