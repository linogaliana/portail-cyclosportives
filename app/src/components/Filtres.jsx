import { CLASSES } from "../lib/difficulte.js";
import { FILTRES_INITIAUX } from "../lib/filtres.js";

// Filtres contrôlés : valeur + onChange(nouvelleValeur), partagés par toutes les vues.
export default function Filtres({ valeur, onChange, regions, mois, plafond }) {
  const maj = (patch) => onChange({ ...valeur, ...patch });
  return (
    <form
      className="filtres"
      role="search"
      aria-label="Filtres des cyclosportives"
      onSubmit={(e) => e.preventDefault()}
    >
      <label className="champ champ-texte">
        <span>Recherche</span>
        <input
          type="search"
          value={valeur.texte}
          placeholder="Nom, lieu, département…"
          autoComplete="off"
          onChange={(e) => maj({ texte: e.target.value })}
        />
      </label>
      <label className="champ">
        <span>Région</span>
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
      <label className="champ">
        <span>Mois</span>
        <select
          value={valeur.mois}
          onChange={(e) => maj({ mois: e.target.value })}
        >
          <option value="">Toute l'année</option>
          {mois.map((m) => (
            <option key={m.valeur} value={m.valeur}>
              {m.libelle}
            </option>
          ))}
        </select>
      </label>
      <label className="champ">
        <span>Difficulté</span>
        <select
          value={valeur.classe}
          onChange={(e) => maj({ classe: e.target.value })}
        >
          <option value="">Toutes les difficultés</option>
          {CLASSES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.libelle}
            </option>
          ))}
        </select>
      </label>
      <label className="champ champ-plage">
        <span>
          Distance min. de la plus longue course :{" "}
          <output>
            {valeur.minKm > 0 ? `${valeur.minKm} km` : "aucun minimum"}
          </output>
        </span>
        <input
          type="range"
          min={0}
          max={plafond}
          step={10}
          value={valeur.minKm}
          onChange={(e) => maj({ minKm: Number(e.target.value) })}
        />
      </label>
      <button
        type="button"
        className="reset"
        onClick={() => onChange(FILTRES_INITIAUX)}
      >
        Réinitialiser
      </button>
    </form>
  );
}
