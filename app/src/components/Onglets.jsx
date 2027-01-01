import { useId, useRef } from "react";

// Onglets accessibles. Les panneaux restent montés (attribut hidden) pour
// conserver l'état de la carte (zoom, position) quand l'onglet est masqué.
export default function Onglets({ items, actif, onChange }) {
  const base = useId();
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
    <div className="onglets-zone">
      <div role="tablist" aria-label="Vues" className="onglets">
        {items.map((it, i) => (
          <button
            key={it.id}
            ref={(el) => {
              boutons.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${it.id}`}
            aria-controls={`${base}-panel-${it.id}`}
            aria-selected={actif === it.id}
            tabIndex={actif === it.id ? 0 : -1}
            className={`onglet${actif === it.id ? " actif" : ""}`}
            onClick={() => onChange(it.id)}
            onKeyDown={(e) => clavier(e, i)}
          >
            {it.libelle}
          </button>
        ))}
      </div>
      {items.map((it) => (
        <div
          key={it.id}
          role="tabpanel"
          id={`${base}-panel-${it.id}`}
          aria-labelledby={`${base}-tab-${it.id}`}
          hidden={actif !== it.id}
          tabIndex={0}
          className="panneau-onglet"
        >
          {it.contenu}
        </div>
      ))}
    </div>
  );
}
