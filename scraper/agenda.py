"""Récupère le calendrier des cyclosportives françaises (velo-cyclosport.com).

Écrit le JSON lu par le site et un fichier parquet, à l'emplacement data_path de config.toml.

Usage : uv run scraper/agenda.py [--data-path CHEMIN] [--cache DIR] [--annee 2027]
"""

import argparse
import codecs
import json
import re
import sys
import time
import unicodedata
from datetime import date
from pathlib import Path

import requests
from bs4 import BeautifulSoup
from export import ErreurExport, ecrire_parquet, lire_data_path, ouvrir_destination

RACINE = Path(__file__).resolve().parent.parent
SORTIE_PAR_DEFAUT = RACINE / "app" / "public" / "data" / "cyclosportives.json"

BASE_URL = "https://www.velo-cyclosport.com"
URL_DETAIL = BASE_URL + "/agenda/index.php?var={id}&nav3=2"
URL_GEO = "https://geo.api.gouv.fr/communes"
HEADERS = {
    "User-Agent": "cyclo-agenda-bot/0.1",
    "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
    "Accept-Language": "fr",
}
TIMEOUT = 30
PAUSE = 1.5
PAUSE_GEO = 0.15
RETRIES = 2

REGIONS = [
    "Auvergne-Rhône-Alpes", "Bourgogne-Franche-Comté", "Bretagne",
    "Centre-Val de Loire", "Corse", "Grand Est", "Hauts-de-France",
    "Île-de-France", "Normandie", "Nouvelle-Aquitaine", "Occitanie",
    "Pays de la Loire", "Provence-Alpes-Côte d'Azur",
]  # fmt: skip

# Les pages sont en utf-8 mais contiennent quelques octets cp1252 isolés.
codecs.register_error(
    "cp1252_fallback",
    lambda exc: (exc.object[exc.start : exc.end].decode("cp1252", "replace"), exc.end),
)

_DERNIER_ENVOI = 0.0


def decoder(contenu: bytes) -> str:
    return contenu.decode("utf-8", "cp1252_fallback")


def normaliser(texte: str) -> str:
    """Clé de comparaison : sans accents, en majuscules, apostrophes homogènes."""
    sans_accent = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore")
    return " ".join(sans_accent.decode().upper().replace("’", "'").split())


REGIONS_PAR_CLE = {normaliser(r): r for r in REGIONS}


def _attendre(pause: float) -> None:
    global _DERNIER_ENVOI
    reste = pause - (time.monotonic() - _DERNIER_ENVOI)
    if reste > 0:
        time.sleep(reste)
    _DERNIER_ENVOI = time.monotonic()


def telecharger(session: requests.Session, url: str) -> bytes:
    """GET avec pause entre requêtes ; relance seulement sur erreur réseau ou 5xx."""
    for essai in range(RETRIES + 1):
        _attendre(PAUSE)
        try:
            rep = session.get(url, timeout=TIMEOUT)
        except requests.RequestException:
            if essai == RETRIES:
                raise
            continue
        if rep.status_code >= 500 and essai < RETRIES:
            continue
        rep.raise_for_status()
        return rep.content
    raise RuntimeError("inatteignable")


def charger_page(
    session: requests.Session, cache: Path | None, nom: str, url: str
) -> str:
    """Lit la page dans le cache si elle y est, sinon la télécharge (et la met en cache)."""
    if cache is not None and (cache / nom).exists():
        return decoder((cache / nom).read_bytes())
    contenu = telecharger(session, url)
    if cache is not None:
        (cache / nom).write_bytes(contenu)
    return decoder(contenu)


def _nombre(texte: str) -> int | float:
    valeur = float(texte.replace(",", "."))
    return int(valeur) if valeur.is_integer() else valeur


def _entier(texte: str) -> int:
    return int(re.sub(r"[\s.]", "", texte))


def _date_iso(texte: str) -> str | None:
    """'14-03-2027' -> '2027-03-14'."""
    m = re.fullmatch(r"\s*(\d{2})-(\d{2})-(\d{4})\s*", texte)
    if not m:
        return None
    jour, mois, annee = m.groups()
    return date(int(annee), int(mois), int(jour)).isoformat()


def parse_lieu(texte: str) -> tuple[str | None, str | None, str | None]:
    """'Lieu : Ambert (Puy-de-Dôme - 63)' -> (lieu, dept_nom, dept_code)."""
    texte = re.sub(r"^Lieu\s*:\s*", "", " ".join(texte.split()))
    m = re.search(r"\(([^()]*)\)\s*$", texte)
    if not m:
        return texte or None, None, None
    lieu = texte[: m.start()].strip() or None
    contenu = m.group(1)
    nom, _, code = contenu.rpartition("-")
    code = code.strip()
    if re.fullmatch(r"\d{2}|\d{3}|2[AB]", code):
        return lieu, nom.strip() or None, code
    return lieu, contenu.strip() or None, None


def parse_liste(html: str) -> list[dict]:
    """Extrait les épreuves de la page liste (id, date, nom, lieu, région source)."""
    soup = BeautifulSoup(html, "html.parser")
    region_source = None
    epreuves = []
    for balise in soup.find_all(["font", "a"]):
        # Titres de région en majuscules (les sous-titres anciens sont en casse mixte).
        if balise.name == "font" and balise.get("color") == "green":
            titre = " ".join(balise.get_text().split())
            if titre.isupper():
                region_source = titre
            continue
        m = re.search(r"var=(\d+)", balise.get("href", ""))
        ligne = balise.find_parent("tr")
        if m is None or ligne is None:
            continue
        cellules = ligne.find_all("td")
        if len(cellules) < 3:
            print(
                f"Avertissement : ligne inattendue pour l'épreuve {m.group(1)}",
                file=sys.stderr,
            )
            continue
        lieu, dept_nom, dept_code = parse_lieu(cellules[2].get_text())
        epreuves.append(
            {
                "id": int(m.group(1)),
                "nom": " ".join(cellules[1].get_text().split()) or None,
                "date": _date_iso(balise.get_text()),
                "lieu": lieu,
                "dept_code": dept_code,
                "dept_nom": dept_nom,
                "region_source": REGIONS_PAR_CLE.get(
                    normaliser(region_source or ""), region_source
                ),
            }
        )
    return epreuves


# "11,5 km à 7,3%" décrit une montée, pas un parcours.
_KM_RE = re.compile(r"(?<![\d&])(\d+(?:[.,]\d+)?)\s*kms?\b(?!\s*à\s*\d)", re.IGNORECASE)
# Le D+ doit suivre immédiatement la distance : évite l'altitude "(2326 m)" d'un col cité plus loin.
_DPLUS_RE = re.compile(
    r"^(?:\s|\(|,|-|:|/|\b(?:et|ou|avec|soit|de)\b)*(\d{1,3}(?:[ \u00a0\u202f.]\d{3})+|\d+)\s*m\b",
    re.IGNORECASE,
)
# Totaux multi-jours : "sur 2 jours (212 km et 3970 m D+)".
_MULTI_JOURS_RE = re.compile(r"\bsur\s+\d+\s+jours?\s*\(?\s*$", re.IGNORECASE)
# Longueur d'un tour de circuit : "circuit de 4,4 km", "5 tours de 17 km".
_CIRCUIT_RE = re.compile(
    r"\b(?:circuit|boucles?|tours?)\b(?:\s+[\w’'-]+){0,2}\s+de\s*$", re.IGNORECASE
)


def parse_parcours(texte: str) -> list[dict]:
    """Liste {km, dplus} triée par km décroissant, sans doublon de km."""
    distances = list(_KM_RE.finditer(texte))
    par_km: dict[int | float, int | None] = {}
    for i, m in enumerate(distances):
        avant = texte[: m.start()]
        if _MULTI_JOURS_RE.search(avant) or _CIRCUIT_RE.search(avant):
            continue
        fin = distances[i + 1].start() if i + 1 < len(distances) else len(texte)
        dm = _DPLUS_RE.match(texte[m.end() : fin])
        km = _nombre(m.group(1))
        dplus = _entier(dm.group(1)) if dm else None
        if km not in par_km or (par_km[km] is None and dplus is not None):
            par_km[km] = dplus
    return [{"km": km, "dplus": par_km[km]} for km in sorted(par_km, reverse=True)]


_EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_TEL_RE = re.compile(r"(?:(?:\+|00)33\s?|0)[1-9](?:[ .\-]?\d{2}){4}")
_FIN_DESCRIPTION_RE = re.compile(
    r"\b(?:Contact|Adresse|Tél|Mail|Site web|Facebook|Instagram|Strava|Localisation)\b"
)


def nettoyer_description(texte: str) -> str | None:
    texte = _EMAIL_RE.sub("", texte)
    texte = _TEL_RE.sub("", texte)
    texte = " ".join(texte.split())
    return texte or None


# Liens sociaux ou vers velo-cyclosport : jamais le site de l'épreuve.
_HORS_SITE_RE = re.compile(
    r"velo-cyclosport|facebook\.com|instagram\.com|strava\.com", re.IGNORECASE
)


def parse_detail(html: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    texte_page = soup.get_text(" ")
    resultat: dict = {
        "difficulte": None,
        "lat": None,
        "lon": None,
        "description": None,
        "site": None,
        "parcours": [],
    }

    m = re.search(r"Indice\s+difficult\w*\s*:\s*(\d+(?:[.,]\d+)?)", texte_page)
    if m and float(m.group(1).replace(",", ".")) > 0:
        resultat["difficulte"] = float(m.group(1).replace(",", "."))

    site_officiel = site_url = None
    for lien in soup.find_all("a", href=True):
        libelle = " ".join(lien.get_text().split())
        if "localisation" in libelle.lower():
            m = re.search(r"[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)", lien["href"])
            if m:
                resultat["lat"], resultat["lon"] = float(m.group(1)), float(m.group(2))
        if re.fullmatch(r"site\s+(web|internet)", libelle, re.IGNORECASE):
            site_officiel = site_officiel or lien["href"]
        elif libelle.lower().startswith(("http", "www")) and not _HORS_SITE_RE.search(
            lien["href"]
        ):
            site_url = site_url or lien["href"]
    resultat["site"] = site_officiel or site_url

    # Le bloc "Lieu / Région" est le plus petit td qui contient les deux.
    candidats = [
        td
        for td in soup.find_all("td")
        if "Région" in td.get_text() and "Lieu" in td.get_text()
    ]
    if candidats:
        bloc = min(candidats, key=lambda td: len(td.get_text())).get_text("\n")
        m = re.search(r"Région\s*:\s*[^\n]*", bloc)
        if m:
            reste = bloc[m.end() :]
            fin = _FIN_DESCRIPTION_RE.search(reste)
            if fin:
                reste = reste[: fin.start()]
            resultat["description"] = nettoyer_description(reste)
            resultat["parcours"] = parse_parcours(resultat["description"] or "")
    return resultat


def interroger_geo(session: requests.Session, lat: float, lon: float) -> dict | None:
    """Département et région via geo.api.gouv.fr ; None si la requête échoue."""
    try:
        time.sleep(PAUSE_GEO)
        rep = session.get(
            URL_GEO,
            params={"lat": lat, "lon": lon, "fields": "nom,departement,region"},
            timeout=TIMEOUT,
        )
        rep.raise_for_status()
        communes = rep.json()
    except (requests.RequestException, ValueError):
        return None
    if not communes:
        return None
    dep = communes[0].get("departement") or {}
    reg = communes[0].get("region") or {}
    return {
        "dept_code": dep.get("code"),
        "dept_nom": dep.get("nom"),
        "region": reg.get("nom"),
    }


def charger_geo_cache(cache: Path | None) -> dict:
    if cache is not None and (cache / "geo.json").exists():
        return json.loads((cache / "geo.json").read_text(encoding="utf-8"))
    return {}


def sauver_geo_cache(cache: Path | None, geo_cache: dict) -> None:
    if cache is not None:
        (cache / "geo.json").write_text(
            json.dumps(geo_cache, ensure_ascii=False, indent=2), encoding="utf-8"
        )


def construire(
    epreuves_liste: list[dict], details: dict, geo_cache: dict, session
) -> list[dict]:
    epreuves = []
    for ep in epreuves_liste:
        det = details.get(ep["id"], {})
        parcours = det.get("parcours", [])
        dplus_connus = [p["dplus"] for p in parcours if p["dplus"] is not None]
        region = ep["region_source"]
        dept_code, dept_nom = ep["dept_code"], ep["dept_nom"]

        if det.get("lat") is not None:
            cle = f"{det['lat']},{det['lon']}"
            if cle not in geo_cache:
                resultat = interroger_geo(session, det["lat"], det["lon"])
                if resultat is not None:
                    geo_cache[cle] = resultat
            geo = geo_cache.get(cle)
            if geo:
                if (
                    ep["dept_code"]
                    and geo["dept_code"]
                    and geo["dept_code"] != ep["dept_code"]
                ):
                    print(
                        f"Avertissement : {ep['id']} {ep['nom']} : département source "
                        f"{ep['dept_code']} ({ep['dept_nom']}) != API {geo['dept_code']} "
                        f"({geo['dept_nom']}) ; coordonnées à vérifier",
                        file=sys.stderr,
                    )
                dept_code, dept_nom = geo["dept_code"], geo["dept_nom"]
                region = geo["region"] or region

        epreuves.append(
            {
                "id": ep["id"],
                "nom": ep["nom"],
                "date": ep["date"],
                "lieu": ep["lieu"],
                "dept_code": dept_code,
                "dept_nom": dept_nom,
                "region": region,
                "lat": det.get("lat"),
                "lon": det.get("lon"),
                "difficulte": det.get("difficulte"),
                "parcours": parcours,
                "distance_max": parcours[0]["km"] if parcours else None,
                "dplus_max": max(dplus_connus) if dplus_connus else None,
                "description": det.get("description"),
                "site": det.get("site"),
                "url_source": URL_DETAIL.format(id=ep["id"]),
            }
        )
    epreuves.sort(key=lambda e: (e["date"] or "", e["nom"] or ""))
    return epreuves


def creer_session() -> requests.Session:
    session = requests.Session()
    session.headers.update(HEADERS)
    return session


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument(
        "--cache",
        type=Path,
        help="dossier de pages HTML (lu s'il existe, sinon rempli)",
    )
    parser.add_argument(
        "--data-path", help="fichier parquet, local ou s3:// (défaut : config.toml)"
    )
    parser.add_argument(
        "--sortie", type=Path, default=SORTIE_PAR_DEFAUT, help="JSON lu par le site"
    )
    parser.add_argument("--annee", type=int, default=2027)
    args = parser.parse_args(argv)

    try:
        data_path = args.data_path or lire_data_path()
        destination = ouvrir_destination(data_path)
    except ErreurExport as exc:
        print(f"Erreur : {exc}", file=sys.stderr)
        return 1

    cache = args.cache
    if cache is not None:
        cache.mkdir(parents=True, exist_ok=True)
    session = creer_session()
    url_liste = f"{BASE_URL}/agenda/cyclosportives-{args.annee}.html"

    liste = parse_liste(charger_page(session, cache, "agenda.html", url_liste))
    if not liste:
        print(
            "Erreur : aucune épreuve trouvée dans la liste, sortie non écrite",
            file=sys.stderr,
        )
        return 1

    details = {}
    for ep in liste:
        try:
            html = charger_page(
                session, cache, f"{ep['id']}.html", URL_DETAIL.format(id=ep["id"])
            )
            details[ep["id"]] = parse_detail(html)
        except Exception as exc:  # noqa: BLE001 - une page défaillante ne doit pas arrêter le scraping
            print(
                f"Avertissement : épreuve {ep['id']} non récupérée ({exc})",
                file=sys.stderr,
            )

    geo_cache = charger_geo_cache(cache)
    epreuves = construire(liste, details, geo_cache, session)
    sauver_geo_cache(cache, geo_cache)

    donnees = {
        "source": url_liste,
        "genere_le": date.today().isoformat(),
        "annee": args.annee,
        "epreuves": epreuves,
    }
    args.sortie.parent.mkdir(parents=True, exist_ok=True)
    args.sortie.write_text(
        json.dumps(donnees, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    try:
        ecrire_parquet(donnees, *destination)
    except ErreurExport as exc:
        print(f"Erreur : {exc}", file=sys.stderr)
        return 1

    def manquants(cle: str) -> int:
        return sum(1 for e in epreuves if not e[cle])

    print(
        f"{len(epreuves)} épreuves écrites dans {data_path} et {args.sortie} | sans coordonnées : "
        f"{sum(1 for e in epreuves if e['lat'] is None)}, sans difficulté : {manquants('difficulte')}, "
        f"sans parcours : {manquants('parcours')}, sans site : {manquants('site')}",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
