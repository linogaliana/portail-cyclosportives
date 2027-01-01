// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";

// Leaflet ne fonctionne pas dans jsdom : la carte est remplacée par une liste
// de boutons, un par course reçue, qui appellent onSelect au clic.
vi.mock("./components/Carte.jsx", async () => {
  const { createElement: h } = await import("react");
  return {
    default: function CarteFactice({ evenements, onSelect }) {
      return h(
        "div",
        null,
        evenements.map((e) =>
          h(
            "button",
            { key: e.id, type: "button", onClick: () => onSelect(e) },
            e.nom,
          ),
        ),
      );
    },
  };
});

if (!window.matchMedia) {
  window.matchMedia = (requete) => ({
    matches: requete.includes("min-width"),
    media: requete,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    },
  });
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Trois mois (mars, avril, mai), trois régions, cinq classes de difficulté
// (dont « non renseignée ») et une course sans difficulté ni parcours.
const FIXTURE = {
  source: "https://www.velo-cyclosport.com/agenda/cyclosportives-2027.html",
  genere_le: "2027-01-01",
  annee: 2027,
  epreuves: [
    {
      id: "cevennes",
      nom: "Étape des Cévennes",
      date: "2027-05-16",
      lieu: "Florac",
      dept_code: "48",
      dept_nom: "Lozère",
      region: "Occitanie",
      lat: 44.32,
      lon: 3.6,
      difficulte: 12.4,
      parcours: [
        { km: 120, dplus: 1200 },
        { km: 80, dplus: 2400 },
      ],
      distance_max: 120,
      dplus_max: 2400,
      description: "Une journée au cœur des Cévennes.",
      site: "https://example.org/cevennes",
      url_source: "https://www.velo-cyclosport.com/cevennes",
    },
    {
      id: "vercors",
      nom: "Tour du Vercors",
      date: "2027-04-11",
      lieu: "Villard-de-Lans",
      dept_code: "38",
      dept_nom: "Isère",
      region: "Auvergne-Rhône-Alpes",
      lat: 45.07,
      lon: 5.55,
      difficulte: 17.2,
      parcours: [{ km: 95, dplus: 2900 }],
      distance_max: 95,
      dplus_max: 2900,
      description: null,
      site: "https://example.org/vercors",
      url_source: "https://www.velo-cyclosport.com/vercors",
    },
    {
      id: "landes",
      nom: "Randonnée des Landes",
      date: "2027-03-20",
      lieu: "Mont-de-Marsan",
      dept_code: "40",
      dept_nom: "Landes",
      region: "Nouvelle-Aquitaine",
      lat: 43.89,
      lon: -0.5,
      difficulte: 8.1,
      parcours: [{ km: 60, dplus: 400 }],
      distance_max: 60,
      dplus_max: 400,
      description: null,
      site: "https://example.org/landes",
      url_source: "https://www.velo-cyclosport.com/landes",
    },
    {
      id: "gard",
      nom: "Grand Défi Gardois",
      date: "2027-04-25",
      lieu: "Alès",
      dept_code: "30",
      dept_nom: "Gard",
      region: "Occitanie",
      lat: 44.13,
      lon: 4.08,
      difficulte: 14.5,
      parcours: [
        { km: 150, dplus: 3200 },
        { km: 100, dplus: 1800 },
        { km: 60, dplus: 900 },
      ],
      distance_max: 150,
      dplus_max: 3200,
      description: null,
      site: "https://example.org/gard",
      url_source: "https://www.velo-cyclosport.com/gard",
    },
    {
      id: "marais",
      nom: "Cyclo du Marais",
      date: "2027-05-02",
      lieu: "Coulon",
      dept_code: "79",
      dept_nom: "Deux-Sèvres",
      region: "Nouvelle-Aquitaine",
      lat: 46.3,
      lon: -0.6,
      difficulte: null,
      parcours: [],
      distance_max: null,
      dplus_max: null,
      description: null,
      site: null,
      url_source: null,
    },
    {
      id: "beaujolais",
      nom: "Raid du Beaujolais",
      date: "2027-05-30",
      lieu: "Villefranche-sur-Saône",
      dept_code: "69",
      dept_nom: "Rhône",
      region: "Auvergne-Rhône-Alpes",
      lat: 45.99,
      lon: 4.72,
      difficulte: 10.6,
      parcours: [{ km: 45, dplus: 300 }],
      distance_max: 45,
      dplus_max: 300,
      description: null,
      site: "javascript:alert(1)",
      url_source: "https://www.velo-cyclosport.com/beaujolais",
    },
  ],
};

const NOMS = FIXTURE.epreuves.map((e) => e.nom);
// Tri alphabétique français (« Étape » se range avec les E, pas après les Z).
const trier = (noms) => [...noms].sort((a, b) => a.localeCompare(b, "fr"));
const OK = { ok: true, status: 200, json: () => Promise.resolve(FIXTURE) };

function stubFetch(reponse) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(reponse)),
  );
}

// Rend l'application et attend la fin du chargement (la barre de recherche).
async function lancer() {
  render(<App />);
  return screen.findByRole("search");
}

const recherche = () => screen.getByRole("searchbox", { name: "Recherche" });
const calendrier = () => screen.getByRole("tabpanel", { name: "Calendrier" });
const tiroir = () =>
  screen.getByRole("complementary", { name: "Détail de la course" });

// Compte affiché dans la barre de filtres, par exemple « 6 courses ».
const compte = (texte) => within(screen.getByRole("search")).getByText(texte);

// Noms des courses affichées dans un panneau (les cases des jours ont un
// aria-label ; les lignes de course n'en ont pas).
function nomsAffiches(panneau = calendrier()) {
  const noms = within(panneau)
    .getAllByRole("button")
    .filter((b) => !b.hasAttribute("aria-label"))
    .map((b) => NOMS.find((n) => b.textContent.includes(n)));
  return trier(noms);
}

let user;

beforeEach(() => {
  user = userEvent.setup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("calendrier", () => {
  it("affiche toutes les courses par défaut, avec le compte", async () => {
    stubFetch(OK);
    await lancer();

    expect(compte("6 courses")).not.toBeNull();
    expect(nomsAffiches()).toEqual(trier(NOMS));
  });

  it("filtre par recherche, sans tenir compte des accents ni de la casse", async () => {
    stubFetch(OK);
    await lancer();

    await user.type(recherche(), "cevennes");
    expect(compte("1 course")).not.toBeNull();
    expect(nomsAffiches()).toEqual(["Étape des Cévennes"]);

    await user.clear(recherche());
    await user.type(recherche(), "CÉVENNES");
    expect(compte("1 course")).not.toBeNull();
    expect(nomsAffiches()).toEqual(["Étape des Cévennes"]);
  });

  it("affiche un message quand aucune course ne correspond", async () => {
    stubFetch(OK);
    await lancer();

    await user.type(recherche(), "zzzz");

    const vide = screen.getByRole("status");
    expect(
      within(vide).getByText("Aucune course ne correspond à ces filtres."),
    ).not.toBeNull();
    expect(compte("0 course")).not.toBeNull();
  });

  it("filtre en cliquant sur un mois du profil de saison", async () => {
    stubFetch(OK);
    await lancer();

    await user.click(screen.getByRole("button", { name: "Avril : 2 courses" }));

    expect(
      screen
        .getByRole("button", { name: "Avril : 2 courses" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(compte("2 courses")).not.toBeNull();
    expect(nomsAffiches()).toEqual(["Grand Défi Gardois", "Tour du Vercors"]);

    await user.click(screen.getByRole("button", { name: "Avril : 2 courses" }));

    expect(compte("6 courses")).not.toBeNull();
  });
});

describe("filtres", () => {
  it("sont masqués par défaut et s'ouvrent avec « Filtrer »", async () => {
    stubFetch(OK);
    await lancer();

    expect(screen.queryByRole("group", { name: "Filtres" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Occitanie" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Filtrer" }));

    expect(screen.getByRole("group", { name: "Filtres" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Occitanie" })).not.toBeNull();
  });

  it("additionne les régions choisies, affiche leurs étiquettes et retire une seule étiquette", async () => {
    stubFetch(OK);
    await lancer();
    await user.click(screen.getByRole("button", { name: "Filtrer" }));

    await user.click(screen.getByRole("button", { name: "Occitanie" }));
    await user.click(
      screen.getByRole("button", { name: "Nouvelle-Aquitaine" }),
    );

    expect(compte("4 courses")).not.toBeNull();
    expect(nomsAffiches()).toEqual(
      trier([
        "Étape des Cévennes",
        "Grand Défi Gardois",
        "Randonnée des Landes",
        "Cyclo du Marais",
      ]),
    );
    expect(
      screen.getByRole("button", { name: "Retirer le filtre : Occitanie" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Retirer le filtre : Nouvelle-Aquitaine",
      }),
    ).not.toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Retirer le filtre : Occitanie" }),
    );

    expect(
      screen.queryByRole("button", { name: "Retirer le filtre : Occitanie" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Retirer le filtre : Nouvelle-Aquitaine",
      }),
    ).not.toBeNull();
    expect(compte("2 courses")).not.toBeNull();
    expect(nomsAffiches()).toEqual(["Cyclo du Marais", "Randonnée des Landes"]);
    expect(
      screen
        .getByRole("button", { name: "Occitanie" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("« Tout effacer » réinitialise tous les filtres", async () => {
    stubFetch(OK);
    await lancer();
    await user.click(screen.getByRole("button", { name: "Filtrer" }));
    await user.click(screen.getByRole("button", { name: "Occitanie" }));
    await user.click(
      screen.getByRole("button", { name: "Nouvelle-Aquitaine" }),
    );
    expect(compte("4 courses")).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Tout effacer" }));

    expect(compte("6 courses")).not.toBeNull();
    expect(nomsAffiches()).toEqual(trier(NOMS));
    expect(
      screen.queryByRole("button", { name: /Retirer le filtre/ }),
    ).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Nouvelle-Aquitaine" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("le curseur de distance filtre sur un seul parcours et affiche ses valeurs", async () => {
    stubFetch(OK);
    await lancer();
    await user.click(screen.getByRole("button", { name: "Filtrer" }));

    const minimum = screen.getByRole("slider", { name: "Distance minimum" });
    fireEvent.change(minimum, { target: { value: "100" } });

    expect(minimum.value).toBe("100");
    expect(
      screen.getByRole("button", {
        name: "Retirer le filtre : 100 km et plus",
      }),
    ).not.toBeNull();
    expect(compte("2 courses")).not.toBeNull();
    expect(nomsAffiches()).toEqual(
      trier(["Étape des Cévennes", "Grand Défi Gardois"]),
    );

    // Seul le parcours de 120 km est retenu : 80 km et 2 400 m D+ ne doivent
    // plus apparaître pour cette course.
    const ligne = within(calendrier()).getByRole("button", {
      name: /Étape des Cévennes/,
    });
    expect(ligne.textContent).toMatch(/120 km/);
    expect(ligne.textContent).toMatch(/1.200 m D\+/);
    expect(ligne.textContent).not.toMatch(/80 km/);
    expect(ligne.textContent).not.toMatch(/2.400 m D\+/);
  });
});

describe("vues et détail", () => {
  const VUES = [
    {
      vue: "calendrier",
      choisir: () =>
        within(calendrier()).getByRole("button", {
          name: /Étape des Cévennes/,
        }),
    },
    {
      vue: "carte",
      onglet: "Carte",
      choisir: () =>
        within(screen.getByRole("tabpanel", { name: "Carte" })).getByRole(
          "button",
          { name: "Étape des Cévennes" },
        ),
    },
    {
      vue: "liste",
      onglet: "Liste",
      choisir: () =>
        within(screen.getByRole("tabpanel", { name: "Liste" })).getByRole(
          "row",
          { name: /Étape des Cévennes/ },
        ),
    },
  ];

  it.each(VUES)(
    "ouvre le détail depuis la vue $vue, avec le site officiel en dernier",
    async ({ onglet, choisir }) => {
      stubFetch(OK);
      await lancer();
      if (onglet) await user.click(screen.getByRole("tab", { name: onglet }));

      await user.click(choisir());

      const volet = tiroir();
      const nom = within(volet).getByRole("heading", {
        level: 2,
        name: "Étape des Cévennes",
      });
      const mois = within(volet).getByText("Mai 2027");
      const carte = within(volet).getByRole("img", {
        name: /Carte de France : Étape des Cévennes/,
      });
      const site = within(volet).getByRole("link", { name: "Site officiel" });
      expect(site.getAttribute("href")).toBe("https://example.org/cevennes");
      expect(site.getAttribute("target")).toBe("_blank");
      for (const avant of [nom, mois, carte]) {
        expect(
          avant.compareDocumentPosition(site) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      }
    },
  );

  it("propose l'ajout à l'agenda sur la ligne et dans le détail", async () => {
    stubFetch(OK);
    await lancer();
    const nom = "Ajouter à mon agenda : Étape des Cévennes";
    const ligne = within(calendrier()).getByRole("link", { name: nom });
    expect(ligne.getAttribute("href")).toMatch(
      /agenda\/etape-des-cevennes-2027-05-16-cevennes\.ics$/,
    );

    await user.click(
      within(calendrier()).getByRole("button", { name: /Étape des Cévennes/ }),
    );

    const detail = within(tiroir()).getByRole("link", { name: nom });
    expect(detail.getAttribute("href")).toBe(ligne.getAttribute("href"));
  });

  it("montre le calendrier et la carte au survol d'une ligne de la liste", async () => {
    stubFetch(OK);
    await lancer();
    await user.click(screen.getByRole("tab", { name: "Liste" }));
    const ligne = within(
      screen.getByRole("tabpanel", { name: "Liste" }),
    ).getByRole("row", { name: /Étape des Cévennes/ });
    const apercu = () => document.querySelector(".liste-apercu");

    fireEvent.pointerEnter(ligne, { pointerType: "touch" });
    expect(apercu()).toBeNull();

    fireEvent.pointerEnter(ligne, { pointerType: "mouse" });
    expect(apercu().textContent).toContain("Mai 2027");
    expect(apercu().querySelectorAll(".minicarte-point")).toHaveLength(1);

    fireEvent.pointerLeave(ligne, { pointerType: "mouse" });
    expect(apercu()).toBeNull();
  });

  it("Échap ferme d'abord le panneau de filtres, puis le détail", async () => {
    stubFetch(OK);
    await lancer();
    await user.click(
      within(calendrier()).getByRole("button", { name: /Étape des Cévennes/ }),
    );
    await user.click(screen.getByRole("button", { name: "Filtrer" }));
    expect(screen.getByRole("group", { name: "Filtres" })).not.toBeNull();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("group", { name: "Filtres" })).toBeNull();
    expect(tiroir()).not.toBeNull();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("complementary", { name: "Détail de la course" }),
    ).toBeNull();
  });

  it("n'affiche pas « Site officiel » quand le lien n'est pas http(s)", async () => {
    stubFetch(OK);
    await lancer();

    await user.click(
      within(calendrier()).getByRole("button", { name: /Raid du Beaujolais/ }),
    );

    const volet = tiroir();
    expect(within(volet).getByRole("heading", { level: 2 }).textContent).toBe(
      "Raid du Beaujolais",
    );
    expect(
      within(volet).queryByRole("link", { name: "Site officiel" }),
    ).toBeNull();
    expect(
      screen
        .queryAllByRole("link")
        .filter((a) => (a.getAttribute("href") ?? "").startsWith("javascript")),
    ).toHaveLength(0);
  });
});

describe("thème", () => {
  const bascule = () => screen.getByRole("switch", { name: "Thème sombre" });

  it("bascule le thème clair et sombre et enregistre le choix", async () => {
    stubFetch(OK);
    await lancer();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(bascule().getAttribute("aria-checked")).toBe("false");

    await user.click(bascule());

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(bascule().getAttribute("aria-checked")).toBe("true");
    expect(localStorage.getItem("theme")).toBe("dark");

    await user.click(bascule());

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(bascule().getAttribute("aria-checked")).toBe("false");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("utilise le thème sombre enregistré dès le départ", async () => {
    localStorage.setItem("theme", "dark");
    stubFetch(OK);
    await lancer();

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(bascule().getAttribute("aria-checked")).toBe("true");
  });
});

describe("chargement", () => {
  it("affiche l'erreur quand les données ne se chargent pas", async () => {
    stubFetch({ ok: false, status: 500, json: () => Promise.resolve({}) });

    render(<App />);

    const alerte = await screen.findByRole("alert");
    expect(alerte.textContent).toBe(
      "Impossible de charger les données (HTTP 500).",
    );
  });
});
