"""Tests unitaires du scraper : chaînes inline, sans réseau."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from agenda import decoder, nettoyer_description, parse_lieu, parse_parcours


def test_decoder_utf8_avec_octet_cp1252_isole():
    # "création" en utf-8, puis "é" codé en cp1252 seul (0xE9) : seul l'octet invalide change.
    brut = "cr\u00e9ation ok".encode("utf-8") + b" \xe9t\xe9 \xc3\xa9"
    assert decoder(brut) == "cr\u00e9ation ok \u00e9t\u00e9 \u00e9"


def test_parcours_formats_courants():
    texte = (
        "Parcours de 125 km (3272 m D+), 107 km (2150 m D+), 81 km (1692 m D+) ou 63 km"
    )
    assert parse_parcours(texte) == [
        {"km": 125, "dplus": 3272},
        {"km": 107, "dplus": 2150},
        {"km": 81, "dplus": 1692},
        {"km": 63, "dplus": None},
    ]


def test_parcours_variantes_de_dplus():
    assert parse_parcours("122 km et 1 940 m D+ (Openrunner N° 23086208)") == [
        {"km": 122, "dplus": 1940}
    ]
    assert parse_parcours("Parcours de 115 km et 930 m D+") == [
        {"km": 115, "dplus": 930}
    ]
    assert parse_parcours("Les Sucs : 241 km (4660 m)") == [{"km": 241, "dplus": 4660}]
    assert parse_parcours("Parcours de 122,5 km (1500 m D+)") == [
        {"km": 122.5, "dplus": 1500}
    ]
    assert parse_parcours("Mer Tour : 135km / 2069 m D+") == [
        {"km": 135, "dplus": 2069}
    ]


def test_parcours_exclut_altitudes_et_pieges():
    # Altitude d'un col, "km 100" (km avant le nombre), "au km 67", montée "à 7,3 %".
    assert parse_parcours(
        "Parcours de 177 km (4800 m D+) : col de la Cayolle (2326 m)"
    ) == [{"km": 177, "dplus": 4800}]
    assert parse_parcours("km 100 pour le grand parcours et au km 67") == []
    assert parse_parcours("col du Télégraphe (11,5 km à 7,3%)") == []


def test_parcours_exclut_totaux_multi_jours_et_circuits():
    texte = "sur 2 jours (212 km et 3970 m D+), sur 3 jours (345 km et 6830 m D+)"
    assert parse_parcours(texte) == []
    assert parse_parcours(
        "Parcours de 110 km (1625 m D+). 5 boucles d'un circuit de 22 km"
    ) == [{"km": 110, "dplus": 1625}]
    assert parse_parcours("85 km avec 5 tours de 17 km") == [{"km": 85, "dplus": None}]


def test_parcours_dedoublonne_en_gardant_le_dplus():
    assert parse_parcours("100 km, puis 100 km (1250 m D+)") == [
        {"km": 100, "dplus": 1250}
    ]


def test_parse_lieu():
    assert parse_lieu("Lieu : Ambert  (Puy-de-Dôme - 63)") == (
        "Ambert",
        "Puy-de-Dôme",
        "63",
    )
    assert parse_lieu("Lieu : Saint-Jean (Savoie -73)") == (
        "Saint-Jean",
        "Savoie",
        "73",
    )
    assert parse_lieu("Lieu : Saint-Vulbas - Ain (Ain - 01)") == (
        "Saint-Vulbas - Ain",
        "Ain",
        "01",
    )
    assert parse_lieu("Lieu : Ajaccio (Corse - 2A)") == ("Ajaccio", "Corse", "2A")


def test_nettoyage_contacts_en_securite():
    texte = "Belle épreuve. Info : jean.dupont@example.fr ou 06 85 13 44 33 ou +33 6 85 13 44 33."
    propre = nettoyer_description(texte)
    assert "@" not in propre
    assert "06 85" not in propre and "+33" not in propre
    assert propre.startswith("Belle épreuve.")
