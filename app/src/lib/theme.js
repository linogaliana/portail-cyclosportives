import { useEffect, useState } from "react";

// Choix enregistré par l'utilisateur ; absent tant qu'il n'a pas basculé.
const CLE = "theme";
const REQUETE_SOMBRE = "(prefers-color-scheme: dark)";
const COULEUR = { light: "#ffd21f", dark: "#1b1e25" };

function valideOuNull(valeur) {
  return valeur === "light" || valeur === "dark" ? valeur : null;
}

function lireChoix() {
  try {
    return valideOuNull(localStorage.getItem(CLE));
  } catch {
    return null;
  }
}

function preferenceSysteme() {
  return window.matchMedia(REQUETE_SOMBRE).matches ? "dark" : "light";
}

// Thème courant : attribut posé dans index.html, sinon le même calcul.
function themeInitial() {
  return (
    valideOuNull(document.documentElement.dataset.theme) ??
    lireChoix() ??
    preferenceSysteme()
  );
}

// Renvoie [theme, basculer] ; basculer enregistre le choix de l'utilisateur.
export function useTheme() {
  const [theme, setTheme] = useState(themeInitial);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", COULEUR[theme]);
  }, [theme]);

  // Sans choix enregistré, le thème suit la préférence système en direct.
  useEffect(() => {
    const requete = window.matchMedia(REQUETE_SOMBRE);
    const suivre = () => {
      if (lireChoix() === null) setTheme(preferenceSysteme());
    };
    requete.addEventListener("change", suivre);
    return () => requete.removeEventListener("change", suivre);
  }, []);

  function basculer() {
    const nouveau = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(CLE, nouveau);
    } catch {
      // Stockage indisponible : le choix vaut pour cette page seulement.
    }
    setTheme(nouveau);
  }

  return [theme, basculer];
}
