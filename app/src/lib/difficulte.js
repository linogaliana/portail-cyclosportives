// Classes de difficulté : définies une seule fois, réutilisées partout.
// Couleurs définies dans tokens.css, pour les deux thèmes.
export const CLASSES = [
  {
    id: "moins-de-10",
    libelle: "< 10",
    fond: "var(--diff-1)",
    texte: "var(--diff-1-texte)",
  },
  {
    id: "10-13",
    libelle: "10 à 13",
    fond: "var(--diff-2)",
    texte: "var(--diff-2-texte)",
  },
  { id: "13-16", libelle: "13 à 16", fond: "var(--diff-3)", texte: "#ffffff" },
  {
    id: "16-plus",
    libelle: "16 et plus",
    fond: "var(--diff-4)",
    texte: "#ffffff",
  },
  {
    id: "non-renseignee",
    libelle: "non renseignée",
    fond: "var(--diff-0)",
    texte: "#16181d",
  },
];

const NON_RENSEIGNEE = CLASSES[4];

// Borne basse incluse : 10 => "10 à 13", 13 => "13 à 16", 16 => "16 et plus".
export function classeDe(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return NON_RENSEIGNEE;
  if (v < 10) return CLASSES[0];
  if (v < 13) return CLASSES[1];
  if (v < 16) return CLASSES[2];
  return CLASSES[3];
}
