// Classes de difficulté : définies une seule fois, réutilisées partout.
export const CLASSES = [
  { id: "moins-de-10", libelle: "< 10", fond: "#f0928a", texte: "#16181d" },
  { id: "10-13", libelle: "10 à 13", fond: "#cf3a36", texte: "#ffffff" },
  { id: "13-16", libelle: "13 à 16", fond: "#98182a", texte: "#ffffff" },
  { id: "16-plus", libelle: "16 et plus", fond: "#520b17", texte: "#ffffff" },
  {
    id: "non-renseignee",
    libelle: "non renseignée",
    fond: "#8f949d",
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
