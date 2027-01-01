import { classeDe } from "../lib/difficulte.js";

// Pastille de difficulté : la couleur double toujours une valeur lisible.
export default function Indice({ valeur }) {
  const classe = classeDe(valeur);
  const connu = Number.isFinite(valeur);
  const texte = connu
    ? valeur.toLocaleString("fr-FR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    : "–";
  return (
    <span
      className="indice"
      style={{ background: classe.fond, color: classe.texte }}
      title={`Indice de difficulté : ${connu ? texte : "non renseigné"}`}
    >
      {texte}
    </span>
  );
}
