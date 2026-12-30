# Portail cyclosportives

Explorer les cyclosportives françaises de 2027 sur un calendrier, une carte et une liste, avec des filtres communs (région, mois, difficulté, distance).

Données : [velo-cyclosport.com](https://www.velo-cyclosport.com/agenda/cyclosportives-2027.html). Départements et régions : [geo.api.gouv.fr](https://geo.api.gouv.fr).

## Installation

```bash
./init.sh
```

Le script installe Node s'il manque (dans `~/.local`, sans droits root), les dépendances Python et JavaScript, puis les hooks git de formatage. Il ajoute `~/.local/bin` au `PATH` dans `~/.bashrc` si besoin. Seul prérequis : [uv](https://docs.astral.sh/uv/).

## Mettre à jour les données

```bash
uv run python scraper/agenda.py
```

Le script écrit `app/public/data/cyclosportives.json`. Il attend 1,5 s entre deux pages pour ménager le site source : comptez environ 3 minutes. En développement, `--cache <dossier>` évite de retélécharger les pages.

Tests : `uv run pytest`

## Lancer le site

```bash
cd app
npm run dev     # développement
npm run build   # site statique dans app/dist
```

Le serveur de développement écoute sur le port 5000. Sur Onyxia, activez la redirection de ce port dans la configuration du service.
