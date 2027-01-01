import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import Entete from "./components/Entete.jsx";
import Profil from "./components/Profil.jsx";
import Filtres from "./components/Filtres.jsx";
import { OngletPanneau, OngletsListe } from "./components/Onglets.jsx";
import Calendrier from "./components/Calendrier.jsx";
import Carte from "./components/Carte.jsx";
import Liste from "./components/Liste.jsx";
import Detail from "./components/Detail.jsx";
import { FILTRES_INITIAUX, filtrer, listeRegions } from "./lib/filtres.js";

const URL_DONNEES = `${import.meta.env.BASE_URL}data/cyclosportives.json`;
const VUES = [
  { id: "calendrier", libelle: "Calendrier" },
  { id: "carte", libelle: "Carte" },
  { id: "liste", libelle: "Liste" },
];

export default function App() {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [filtres, setFiltres] = useState(FILTRES_INITIAUX);
  const [onglet, setOnglet] = useState("calendrier");
  const [selectionId, setSelectionId] = useState(null);
  const [demande, setDemande] = useState(null);
  const [volet, setVolet] = useState(true);
  const vue = useRef(null);
  const base = useId();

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
  const evenements = useMemo(() => filtrer(toutes, filtres), [toutes, filtres]);
  // Le profil ignore le filtre de mois pour montrer toute la saison.
  const saison = useMemo(
    () => filtrer(toutes, { ...filtres, mois: "" }),
    [toutes, filtres],
  );
  // Dérivée : une épreuve exclue par les filtres n'est plus sélectionnée.
  const selection = useMemo(
    () => evenements.find((e) => e.id === selectionId) ?? null,
    [evenements, selectionId],
  );

  const choisir = useCallback((e) => {
    setSelectionId(e ? e.id : null);
    setVolet(true);
  }, []);
  const effacer = useCallback(() => setFiltres(FILTRES_INITIAUX), []);
  const choisirMois = useCallback(
    (mois) => setFiltres((f) => ({ ...f, mois })),
    [],
  );

  const voirCarte = useCallback((e) => {
    setSelectionId(e.id);
    setOnglet("carte");
    setDemande({ lat: e.lat, lon: e.lon, jeton: `${e.id}-${Date.now()}` });
    // Sur téléphone, le volet recouvrirait le point : il se rouvre en le touchant.
    setVolet(window.matchMedia("(min-width: 720px)").matches);
  }, []);

  // La carte occupe l'écran : on l'amène sous la barre de filtres.
  useEffect(() => {
    if (onglet === "carte") vue.current?.scrollIntoView({ block: "start" });
  }, [onglet, demande]);

  if (erreur || !donnees) {
    return (
      <main>
        <Entete />
        <p className="conteneur entete-etat" role={erreur ? "alert" : "status"}>
          {erreur
            ? `Impossible de charger les données (${erreur.message}).`
            : "Chargement des données…"}
        </p>
      </main>
    );
  }

  const vide = evenements.length === 0;
  const props = {
    evenements,
    selectionId: selection?.id ?? null,
    onSelect: choisir,
  };

  return (
    <>
      <Entete donnees={donnees}>
        <Profil
          toutes={toutes}
          evenements={saison}
          moisActif={filtres.mois}
          onMois={choisirMois}
        />
      </Entete>

      <main>
        <Filtres
          valeur={filtres}
          onChange={setFiltres}
          onEffacer={effacer}
          regions={regions}
          total={evenements.length}
        >
          <OngletsListe
            base={base}
            items={VUES}
            actif={onglet}
            onChange={setOnglet}
          />
        </Filtres>

        <div className="conteneur filtres-resultats" ref={vue}>
          {vide && (
            <div className="filtres-vide" role="status">
              <p>Aucune course ne correspond à ces filtres.</p>
              <button type="button" onClick={effacer}>
                Tout effacer
              </button>
            </div>
          )}
          {/* Masqués et non démontés : la carte garde son état. */}
          <div hidden={vide}>
            <OngletPanneau base={base} id="calendrier" actif={onglet}>
              <Calendrier {...props} />
            </OngletPanneau>
            <OngletPanneau base={base} id="carte" actif={onglet}>
              <Carte
                {...props}
                visible={onglet === "carte" && !vide}
                demande={demande}
              />
            </OngletPanneau>
            <OngletPanneau base={base} id="liste" actif={onglet}>
              <Liste {...props} />
            </OngletPanneau>
          </div>
        </div>
      </main>

      <footer className="conteneur entete-pied">
        Données : velo-cyclosport.com. Fond de carte : © les contributeurs
        d’OpenStreetMap. Contours des régions : IGN, Admin Express 2018 (Licence
        ouverte).
      </footer>

      <Detail
        epreuve={volet ? selection : null}
        onVoirCarte={voirCarte}
        onFermer={() => choisir(null)}
      />
    </>
  );
}
