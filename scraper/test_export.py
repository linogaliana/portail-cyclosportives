"""Tests de l'export parquet, en local uniquement."""

import sys
from datetime import date
from pathlib import Path

import pyarrow.parquet as pq
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))

from export import (
    SCHEMA,
    ErreurExport,
    ecrire_parquet,
    lire_data_path,
    ouvrir_destination,
)

EPREUVE = {nom: None for nom in SCHEMA.names if nom != "genere_le"} | {
    "id": 1,
    "nom": "Les Copains",
    "date": "2027-07-03",
    "parcours": [{"km": 122.5, "dplus": 3272}, {"km": 63, "dplus": None}],
}


def test_aller_retour_local(tmp_path):
    cible = tmp_path / "sous" / "dossier" / "x.parquet"
    donnees = {"genere_le": "2026-12-30", "epreuves": [EPREUVE]}
    ecrire_parquet(donnees, *ouvrir_destination(str(cible)))
    table = pq.read_table(cible)
    assert table.schema.equals(SCHEMA)
    ligne = table.to_pylist()[0]
    assert ligne["date"] == date(2027, 7, 3)
    assert ligne["genere_le"] == date(2026, 12, 30)
    assert ligne["parcours"] == EPREUVE["parcours"]
    assert ligne["region"] is None


def test_lire_data_path(tmp_path):
    config = tmp_path / "config.toml"
    config.write_text('data_path = "s3://bucket/x.parquet"')
    assert lire_data_path(config) == "s3://bucket/x.parquet"
    for invalide in ("", 'data_path = ""', "data_path ="):
        config.write_text(invalide)
        with pytest.raises(ErreurExport):
            lire_data_path(config)


@pytest.mark.parametrize("chemin", ["s3://bucket/dossier/", "gs://b/x.parquet", "x"])
def test_destination_invalide(chemin):
    with pytest.raises(ErreurExport):
        ouvrir_destination(chemin)
