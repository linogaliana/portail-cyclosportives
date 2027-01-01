# Portail cyclosportives

Site : <https://cyclo.linogaliana.fr>

Explorer les cyclosportives françaises de 2027 sur un calendrier, une carte et une liste, avec des filtres communs (région, mois, difficulté, distance).

Données : [velo-cyclosport.com](https://www.velo-cyclosport.com/agenda/cyclosportives-2027.html). Départements et régions : [geo.api.gouv.fr](https://geo.api.gouv.fr).

## Installation

```bash
./init.sh
```

Le script installe Node s'il manque (dans `~/.local`, sans droits root), les dépendances Python et JavaScript, puis les hooks git de formatage. Il ajoute `~/.local/bin` au `PATH` dans `~/.bashrc` si besoin. Seul prérequis : [uv](https://docs.astral.sh/uv/).

## Mettre à jour les données

```bash
uv run scraper/agenda.py
```

Le script écrit deux fichiers :

- un parquet, à l'emplacement `data_path` de [`config.toml`](config.toml), local ou S3 (`s3://bucket/dossier/fichier.parquet`). Les identifiants S3 sont lus dans les variables d'environnement `AWS_*`, déjà fournies par Onyxia. `--data-path` remplace cette valeur le temps d'une exécution ;
- `app/public/data/cyclosportives.json`, lu par le site.

Le script attend 1,5 s entre deux pages pour ménager le site source : comptez environ 3 minutes. En développement, `--cache <dossier>` évite de retélécharger les pages.

## Lancer le site

```bash
cd app
npm run dev     # développement
npm run build   # site statique dans app/dist
```

Le serveur de développement écoute sur le port 5000. Sur Onyxia, activez la redirection de ce port dans la configuration du service.

## Tests

```bash
uv run pytest            # collecte et export
cd app && npm test       # filtres, données publiées et interface
```

GitHub les lance à chaque pull request, à chaque push sur `dev` et avant chaque déploiement.

## Déploiement

Chaque push sur `main` publie le site sur GitHub Pages ([`pages.yml`](.github/workflows/pages.yml)), si les tests passent. Le site publié reprend le fichier `cyclosportives.json` versionné : le déploiement ne relance pas la collecte.

À régler une seule fois :

1. dans le DNS de `linogaliana.fr`, un enregistrement `CNAME` de `cyclo` vers `linogaliana.github.io.` ;
2. dans **Settings > Pages** du dépôt, **Source** sur « GitHub Actions » et **Custom domain** sur `cyclo.linogaliana.fr`, puis **Enforce HTTPS** une fois le certificat émis.
