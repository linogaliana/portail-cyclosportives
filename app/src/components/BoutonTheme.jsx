import { useTheme } from "../lib/theme.js";

// Lune en thème clair, soleil en thème sombre : l'icône montre ce que donne un clic.
export default function BoutonTheme() {
  const [theme, basculer] = useTheme();
  const sombre = theme === "dark";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={sombre}
      aria-label="Thème sombre"
      title={sombre ? "Passer au thème clair" : "Passer au thème sombre"}
      className="entete-theme"
      onClick={basculer}
    >
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        {sombre ? (
          <>
            <circle cx="10" cy="10" r="4" fill="currentColor" />
            <path
              fill="currentColor"
              d="M10 0.5v2.5M10 17v2.5M0.5 10H3M17 10h2.5M3.2 3.2l1.8 1.8M15 15l1.8 1.8M3.2 16.8L5 15M15 5l1.8-1.8"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            fill="currentColor"
            d="M12.5 2.2a8 8 0 1 0 5.3 12.6A7 7 0 0 1 12.5 2.2Z"
          />
        )}
      </svg>
    </button>
  );
}
