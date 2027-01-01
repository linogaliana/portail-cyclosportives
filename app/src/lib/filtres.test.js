import { describe, expect, it } from "vitest";
import { classeDe } from "./difficulte.js";
import { grilleMois, lienSur } from "./dates.js";
import {
  FILTRES_INITIAUX,
  filtrer,
  filtresActifs,
  listeRegions,
  resumePlage,
  BORNES,
} from "./filtres.js";

const course = (id, champs) => ({
  id,
  nom: `Course ${id}`,
  date: "2027-05-16",
  lieu: null,
  dept_code: null,
  dept_nom: null,
  region: null,
  difficulte: null,
  parcours: [],
  distance_max: null,
  dplus_max: null,
  ...champs,
});

const COURSES = [
  course("a", {
    nom: "L'Étape des Cévennes",
    region: "Occitanie",
    difficulte: 13,
    parcours: [
      { km: 180, dplus: 3500 },
      { km: 90, dplus: 1200 },
    ],
    distance_max: 180,
    dplus_max: 3500,
  }),
  course("b", {
    date: "2027-06-06",
    region: "Bretagne",
    difficulte: 9.9,
    parcours: [{ km: 120, dplus: null }],
    distance_max: 120,
  }),
  course("c", {
    region: "Grand Est",
    difficulte: 16,
    parcours: [{ km: 330, dplus: 8300 }],
    distance_max: 330,
    dplus_max: 8300,
  }),
  course("d", {}),
];

const ids = (patch) =>
  filtrer(COURSES, { ...FILTRES_INITIAUX, ...patch }).map((e) => e.id);

describe("filtrer", () => {
  it("garde tout sans filtre, dans l'ordre et sans modifier les courses", () => {
    expect(filtrer(COURSES, FILTRES_INITIAUX)).toEqual(COURSES);
    expect(filtresActifs(FILTRES_INITIAUX)).toBe(false);
  });

  it("cherche sans tenir compte des accents ni de la casse", () => {
    expect(ids({ texte: "etape CEVENNES" })).toEqual(["a"]);
    expect(ids({ texte: "etape bretagne" })).toEqual([]);
  });

  it("additionne les régions choisies et croise les autres filtres", () => {
    expect(ids({ regions: ["Occitanie", "Bretagne"] })).toEqual(["a", "b"]);
    expect(ids({ regions: ["Occitanie", "Bretagne"], mois: "06" })).toEqual([
      "b",
    ]);
    expect(ids({ classes: ["13-16", "non-renseignee"] })).toEqual(["a", "d"]);
  });

  it("exige que le même parcours respecte distance et dénivelé", () => {
    // a : 90 km a trop peu de D+, 180 km est trop long.
    expect(ids({ km: [0, 100], dplus: [3000, 5000] })).toEqual([]);
    expect(ids({ km: [150, 200], dplus: [3000, 5000] })).toEqual(["a"]);
  });

  it("affiche les maximums des seuls parcours retenus", () => {
    const [a] = filtrer(COURSES, { ...FILTRES_INITIAUX, km: [80, 100] });
    expect(a).toMatchObject({ id: "a", distance_max: 90, dplus_max: 1200 });
    expect(a.retenus).toEqual([COURSES[0].parcours[1]]);
    expect(COURSES[0].distance_max).toBe(180);
  });

  it("inclut les bornes, et les extrêmes quand la poignée haute est au bout", () => {
    expect(ids({ km: [120, 180] })).toEqual(["a", "b"]);
    expect(ids({ km: [200, 250] })).toEqual(["c"]);
    expect(ids({ km: [200, 240] })).toEqual([]);
  });

  it("écarte les dénivelés inconnus dès que ce filtre sert", () => {
    expect(ids({ dplus: [0, 4900] })).toEqual(["a"]);
  });
});

it("trie les régions sans doublon ni valeur vide", () => {
  expect(listeRegions([...COURSES, COURSES[0]])).toEqual([
    "Bretagne",
    "Grand Est",
    "Occitanie",
  ]);
});

it("résume une plage en toutes lettres", () => {
  const r = (v) => resumePlage(v, BORNES.km, "km");
  expect(r([0, 250])).toBe("Toutes valeurs");
  expect(r([80, 120])).toBe("80 à 120 km");
  expect(r([80, 250])).toBe("80 km et plus");
  expect(r([0, 120])).toBe("Jusqu’à 120 km");
});

it("range chaque borne de difficulté dans la classe du dessus", () => {
  const classe = (v) => classeDe(v).id;
  expect([9.9, 10, 13, 16, null].map(classe)).toEqual([
    "moins-de-10",
    "10-13",
    "13-16",
    "16-plus",
    "non-renseignee",
  ]);
});

it("commence les semaines le lundi", () => {
  // 1er mai 2027 : samedi. 1er février 2027 : lundi.
  expect(grilleMois("2027-05")).toEqual({ decalage: 5, nbJours: 31 });
  expect(grilleMois("2027-02")).toEqual({ decalage: 0, nbJours: 28 });
});

it("n'accepte que les liens http(s)", () => {
  expect(lienSur("https://exemple.fr/")).toBeTruthy();
  expect(lienSur("javascript:alert(1)")).toBeFalsy();
  expect(lienSur(null)).toBeFalsy();
});
