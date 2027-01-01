# Cyclosportives 2027

[![Site](https://img.shields.io/badge/site-cyclo.linogaliana.fr-ffd21f)](https://cyclo.linogaliana.fr)
[![Mise en ligne](https://github.com/linogaliana/portail-cyclosportives/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/linogaliana/portail-cyclosportives/actions/workflows/pages.yml)
[![Tests](https://github.com/linogaliana/portail-cyclosportives/actions/workflows/tests.yml/badge.svg?branch=dev)](https://github.com/linogaliana/portail-cyclosportives/actions/workflows/tests.yml)
[![Version](https://img.shields.io/github/v/tag/linogaliana/portail-cyclosportives?label=version&color=16181d)](CHANGELOG.md)
![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-3776ab?logo=python&logoColor=white)
![React 19](https://img.shields.io/badge/react-19-61dafb?logo=react&logoColor=black)

Toutes les cyclosportives françaises de 2027 réunies au même endroit, pour choisir ses courses de la saison.

**➜ [cyclo.linogaliana.fr](https://cyclo.linogaliana.fr)**

<p align="center">
  <img src="docs/images/calendrier-clair.webp" width="49%" alt="Vue calendrier, en thème clair : le nombre de courses par semaine en profil d'étape, puis les courses de chaque mois">
  <img src="docs/images/carte-sombre.webp" width="49%" alt="Vue carte, en thème sombre : chaque course est un point coloré selon sa difficulté">
</p>

## Ce qu'on peut y faire

- **Parcourir la saison** sur un calendrier, une carte ou une liste triable.
- **Filtrer** par région, mois, distance, dénivelé et difficulté. Les filtres s'appliquent aux trois vues.
- **Ouvrir la fiche d'une course** : parcours, difficulté, situation en France et lien vers le site officiel.
- **L'ajouter à son agenda**, sur téléphone comme sur ordinateur.
- **Passer en thème sombre** avec le bouton sous le logo GitHub.

## D'où viennent les données

Les courses viennent de l'agenda de [velo-cyclosport.com](https://www.velo-cyclosport.com/agenda/cyclosportives-2027.html), les départements et régions de [geo.api.gouv.fr](https://geo.api.gouv.fr), et le fond de carte d'[OpenStreetMap](https://www.openstreetmap.org/copyright).

Ces données sont une photographie de l'agenda, à la date indiquée en haut du site. Certaines courses n'ont pas encore de dénivelé ou de difficulté, et des distances peuvent être fausses : **vérifiez toujours sur le site officiel avant de vous inscrire.**

## Lancer le projet chez soi

Il faut [uv](https://docs.astral.sh/uv/), sous Linux ou macOS. Le script installe le reste, sans droits root : Node s'il manque, les dépendances et les hooks git de formatage.

```bash
git clone https://github.com/linogaliana/portail-cyclosportives.git
cd portail-cyclosportives
./init.sh
cd app
npm run dev
```

Le site est alors sur <http://localhost:5000>. Sur Onyxia, activez plutôt la redirection du port 5000 dans la configuration du service, puis ouvrez l'adresse fournie.

### Comment c'est rangé

| Dossier | Rôle |
| --- | --- |
| [`scraper/`](scraper) | Collecte des courses, en Python |
| [`app/`](app) | Site statique, en React avec Vite et Leaflet |
| [`app/public/data/cyclosportives.json`](app/public/data/cyclosportives.json) | Les données, seul lien entre les deux |

### Mettre à jour les données

```bash
uv run scraper/agenda.py
```

Comptez environ 3 minutes : le script fait une pause entre deux pages pour ménager le site source. Il écrit le JSON lu par le site et un fichier parquet, à l'emplacement `data_path` de [`config.toml`](config.toml).

| Option | Effet |
| --- | --- |
| `--data-path <chemin>` | Écrit le parquet ailleurs, le temps d'une exécution |
| `--cache <dossier>` | Garde les pages téléchargées, utile en développement |

Le parquet peut aller sur S3 (`s3://bucket/dossier/fichier.parquet`). Les identifiants sont lus dans les variables d'environnement `AWS_*`, déjà fournies par Onyxia.

### Lancer les tests

Depuis la racine du dépôt :

```bash
uv run pytest          # collecte et export
(cd app && npm test)   # site et données publiées
```
