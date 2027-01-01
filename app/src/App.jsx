import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Filtres from "./components/Filtres.jsx";
import Tuiles from "./components/Tuiles.jsx";
import Onglets from "./components/Onglets.jsx";
import Legende from "./components/Legende.jsx";
import Calendrier from "./components/Calendrier.jsx";
import Carte from "./components/Carte.jsx";
import Liste from "./components/Liste.jsx";
import Detail from "./components/Detail.jsx";
import { dateLongue, lienSur } from "./lib/dates.js";
import {
  FILTRES_INITIAUX,
  filtrer,
  listeRegions,
  moisPresents,
  plafondKm,
} from "./lib/filtres.js";

const URL_DONNEES = `${import.meta.env.BASE_URL}data/cyclosportives.json`;

export default function App() {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [filtres, setFiltres] = useState(FILTRES_INITIAUX);
  const [onglet, setOnglet] = useState("calendrier");
  const [selectionId, setSelectionId] = useState(null);
  const [demande, setDemande] = useState(null);
  const vue = useRef(null);

  useEffect(() => {
    let annule = false;
    fetch(URL_DONNEES)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        if (!Array.isArray(d?.epreuves)) throw new Error("format inattendu");
        if (!annule) setDonnees(d);
      })
      .catch((e) => {
        if (!annule) setErreur(e);
      });
    return () => {
      annule = true;
    };
  }, []);

  const toutes = useMemo(() => donnees?.epreuves ?? [], [donnees]);
  const regions = useMemo(() => listeRegions(toutes), [toutes]);
  const mois = useMemo(() => moisPresents(toutes), [toutes]);
  const plafond = useMemo(() => plafondKm(toutes), [toutes]);
  const evenements = useMemo(() => filtrer(toutes, filtres), [toutes, filtres]);
  // Dérivée : une épreuve exclue par les filtres n'est plus sélectionnée.
  const selection = useMemo(
    () => evenements.find((e) => e.id === selectionId) ?? null,
    [evenements, selectionId],
  );

  const choisir = useCallback((e) => setSelectionId(e ? e.id : null), []);

  const voirCarte = useCallback((e) => {
    setSelectionId(e.id);
    setOnglet("carte");
    setDemande({ lat: e.lat, lon: e.lon, jeton: `${e.id}-${Date.now()}` });
    // Sur petit écran, la carte peut être loin du point de lecture.
    vue.current?.scrollIntoView({ block: "start" });
  }, []);

  if (erreur) {
    return (
      <main className="app">
        <h1>Cyclosportives 2027</h1>
        <p role="alert">
          Impossible de charger les données ({erreur.message}).
        </p>
      </main>
    );
  }
  if (!donnees) {
    return (
      <main className="app">
        <h1>Cyclosportives 2027</h1>
        <p role="status">Chargement des données…</p>
      </main>
    );
  }

  const lienSource = lienSur(donnees.source);
  const items = [
    {
      id: "calendrier",
      libelle: "Calendrier",
      contenu: (
        <Calendrier
          toutes={toutes}
          evenements={evenements}
          selectionId={selection?.id ?? null}
          onSelect={choisir}
        />
      ),
    },
    {
      id: "carte",
      libelle: "Carte",
      contenu: (
        <Carte
          evenements={evenements}
          selectionId={selection?.id ?? null}
          onSelect={choisir}
          visible={onglet === "carte"}
          demande={demande}
        />
      ),
    },
    {
      id: "liste",
      libelle: "Liste",
      contenu: (
        <Liste
          evenements={evenements}
          selectionId={selection?.id ?? null}
          onSelect={choisir}
        />
      ),
    },
  ];

  return (
    <main className="app">
      <header>
        <h1>Cyclosportives 2027</h1>
        <p className="intro">
          {toutes.length} cyclosportives 2027 recensées sur{" "}
          {lienSource ? (
            <a href={lienSource} target="_blank" rel="noopener">
              velo-cyclosport.com
            </a>
          ) : (
            "velo-cyclosport.com"
          )}
          , données du {dateLongue(donnees.genere_le)}.
        </p>
      </header>

      <Filtres
        valeur={filtres}
        onChange={setFiltres}
        regions={regions}
        mois={mois}
        plafond={plafond}
      />
      <Tuiles evenements={evenements} />

      <div className="mise">
        <div className="vue" ref={vue}>
          <Legende />
          <Onglets items={items} actif={onglet} onChange={setOnglet} />
        </div>
        <aside
          className={`cote${selection ? " ouverte" : ""}`}
          aria-label="Détail de la cyclosportive"
        >
          <Detail
            epreuve={selection}
            onVoirCarte={voirCarte}
            onFermer={() => choisir(null)}
          />
        </aside>
      </div>

      <footer>Données : velo-cyclosport.com. Carte : © OpenStreetMap.</footer>
    </main>
  );
}
