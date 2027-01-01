"""Export des épreuves en parquet, en local ou sur S3 (voir config.toml)."""

import os
import tomllib
from datetime import date
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq
from pyarrow import fs

RACINE = Path(__file__).resolve().parent.parent
CONFIG = RACINE / "config.toml"

SCHEMA = pa.schema(
    [
        ("id", pa.int64()),
        ("nom", pa.string()),
        ("date", pa.date32()),
        ("lieu", pa.string()),
        ("dept_code", pa.string()),
        ("dept_nom", pa.string()),
        ("region", pa.string()),
        ("lat", pa.float64()),
        ("lon", pa.float64()),
        ("difficulte", pa.float64()),
        (
            "parcours",
            pa.list_(pa.struct([("km", pa.float64()), ("dplus", pa.int32())])),
        ),
        ("distance_max", pa.float64()),
        ("dplus_max", pa.int32()),
        ("description", pa.string()),
        ("site", pa.string()),
        ("url_source", pa.string()),
        ("genere_le", pa.date32()),
    ]
)


class ErreurExport(Exception):
    """Configuration invalide ou destination inaccessible."""


def lire_data_path(config: Path = CONFIG) -> str:
    try:
        contenu = tomllib.loads(config.read_text(encoding="utf-8"))
    except (OSError, tomllib.TOMLDecodeError) as exc:
        raise ErreurExport(f"lecture de {config} impossible ({exc})") from exc
    chemin = contenu.get("data_path")
    if not isinstance(chemin, str) or not chemin:
        raise ErreurExport(f"data_path manquant dans {config}")
    return chemin


def ouvrir_destination(data_path: str) -> tuple[fs.FileSystem, str]:
    """Système de fichiers et chemin ; vérifie l'accès S3 avant de lancer le scraping."""
    if not data_path.endswith(".parquet"):
        raise ErreurExport(
            f"data_path doit désigner un fichier .parquet, reçu : {data_path}"
        )
    if not data_path.startswith("s3://"):
        if "://" in data_path:
            raise ErreurExport(f"protocole non pris en charge : {data_path}")
        # Un chemin absolu ou en ~ l'emporte sur la racine du projet.
        chemin = RACINE / Path(data_path).expanduser()
        return fs.LocalFileSystem(), str(chemin)

    # Onyxia fournit l'adresse de MinIO dans l'environnement ; les identifiants
    # AWS_* sont lus directement par pyarrow.
    endpoint = os.environ.get("AWS_ENDPOINT_URL") or os.environ.get("AWS_S3_ENDPOINT")
    systeme = fs.S3FileSystem(
        endpoint_override=endpoint.rstrip("/") if endpoint else None,
        region=os.environ.get("AWS_DEFAULT_REGION", "us-east-1"),
    )
    chemin = data_path.removeprefix("s3://")
    bucket = chemin.split("/", 1)[0]
    try:
        systeme.get_file_info(chemin)
        absent = systeme.get_file_info(bucket).type == fs.FileType.NotFound
    except OSError as exc:
        raise ErreurExport(
            f"accès refusé ou impossible à {data_path} (identifiants expirés ?) : {exc}"
        ) from exc
    if absent:
        raise ErreurExport(f"le bucket {bucket} n'existe pas")
    return systeme, chemin


def en_table(donnees: dict) -> pa.Table:
    genere_le = date.fromisoformat(donnees["genere_le"])
    lignes = [
        {
            **e,
            "date": date.fromisoformat(e["date"]) if e["date"] else None,
            "genere_le": genere_le,
        }
        for e in donnees["epreuves"]
    ]
    return pa.Table.from_pylist(lignes, schema=SCHEMA)


def ecrire_parquet(donnees: dict, systeme: fs.FileSystem, chemin: str) -> None:
    if isinstance(systeme, fs.LocalFileSystem):
        Path(chemin).parent.mkdir(parents=True, exist_ok=True)
    try:
        pq.write_table(en_table(donnees), chemin, filesystem=systeme)
    except OSError as exc:
        raise ErreurExport(f"écriture de {chemin} impossible : {exc}") from exc
