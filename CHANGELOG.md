# Changelog

## v0.1.0 - 2027-01-01

Première version : collecte des cyclosportives françaises de 2027 et site pour les explorer.

### Données

- Collecte de l'agenda de velo-cyclosport.com avec `uv run scraper/agenda.py` : date, lieu, coordonnées, parcours (km et D+), indice de difficulté et site officiel. 107 courses au 30 décembre 2026.
- Départements et régions établis à partir des coordonnées, avec geo.api.gouv.fr.
- Export en parquet, en local ou sur S3, à l'emplacement `data_path` de `config.toml`.

### Site

- Vues calendrier, carte et liste triable, avec des filtres communs : recherche, région, mois, difficulté et distance.
- Fiche détaillée de chaque course, adaptée au téléphone.
- Serveur de développement sur le port 5000, pour la redirection de port d'Onyxia.

### Installation

- `init.sh` installe Node si besoin, les dépendances et les hooks git de formatage.

### Limites connues

- 7 courses n'ont pas d'indice de difficulté et 5 n'ont pas de parcours.
- Les parcours sont extraits de texte libre : quelques fiches contiennent des distances en trop.
- L'agenda 2027 de la source est encore incomplet, et les courses à l'étranger ne sont pas collectées.
