import { lienAgenda } from "../lib/agenda.js";
import "../styles/agenda.css";

// Icône d'ajout à l'agenda. Un vrai lien : le téléphone ouvre son agenda.
export default function LienAgenda({ epreuve, className = "" }) {
  const { href, externe } = lienAgenda(epreuve);
  return (
    <a
      className={`agenda-lien ${className}`}
      href={href}
      aria-label={`Ajouter à mon agenda : ${epreuve.nom}`}
      title="Ajouter à mon agenda"
      {...(externe ? { target: "_blank", rel: "noopener" } : {})}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          d="M4 5.5h16v15H4zM4 10h16M8 2.5v5M16 2.5v5M12 12.5v5.5M9.25 15.25h5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    </a>
  );
}
