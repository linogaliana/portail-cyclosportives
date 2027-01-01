# Cyclosportives 2027

Toutes les cyclosportives françaises de 2027 réunies au même endroit, pour choisir ses courses de la saison.

**➜ [cyclo.linogaliana.fr](https://cyclo.linogaliana.fr)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/calendrier-sombre.webp">
  <img src="docs/images/calendrier-clair.webp" alt="Vue calendrier : le nombre de courses par semaine en profil d'étape, puis les courses de chaque mois">
</picture>

## Ce qu'on peut y faire

- **Parcourir la saison** sur un calendrier, une carte ou une liste triable.
- **Filtrer** par région, mois, distance, dénivelé et difficulté. Les filtres s'appliquent aux trois vues.
- **Ouvrir la fiche d'une course** : parcours, difficulté, situation en France et lien vers le site officiel.
- **L'ajouter à son agenda**, sur téléphone comme sur ordinateur.
- **Passer en thème sombre** avec le bouton sous le logo GitHub.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/carte-sombre.webp">
  <img src="docs/images/carte-clair.webp" alt="Vue carte : chaque course est un point coloré selon sa difficulté">
</picture>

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

## Mise en ligne

Le développement se fait sur `dev`. Chaque pull request fusionnée dans `main` publie le site sur GitHub Pages, si les tests passent. La collecte n'est pas relancée : le site reprend le JSON versionné dans le dépôt.

Les nouveautés de chaque version sont dans le [changelog](CHANGELOG.md).

<details>
<summary>Réglages du nom de domaine, à faire une seule fois</summary>

1. Dans le DNS de `linogaliana.fr`, créer un enregistrement `CNAME` de `cyclo` vers `linogaliana.github.io.`
2. Dans **Settings > Pages** du dépôt, mettre **Source** sur « GitHub Actions » et **Custom domain** sur `cyclo.linogaliana.fr`.
3. Cocher **Enforce HTTPS** une fois le certificat émis.

</details>
