# Changelog

## v0.3.0 - 2027-01-01

Thème sombre et ajout des courses à l'agenda. Les données et leur collecte ne changent pas.

### Site

- Thème sombre : il suit le réglage de l'appareil, et un bouton sous le logo GitHub permet d'en changer. Le choix est gardé d'une visite à l'autre.
- Ajout d'une course à son agenda, depuis le calendrier et la fiche : Google Agenda sur Android, fichier `.ics` ailleurs.
- Liste : au survol d'une course, aperçu de sa date dans le mois et de sa position en France.
- Mini-carte de France plus contrastée.
- Lien vers le dépôt GitHub dans l'en-tête.

### Déploiement

- Le site est publié sur <https://cyclo.linogaliana.fr> à chaque push sur `main`, si les tests passent.

### Limites connues

- Le mode sombre de Samsung Internet peut recolorer le site malgré son propre thème. Ce comportement se règle dans le navigateur.
- Les courses sont ajoutées à l'agenda en journée entière : l'heure de départ n'est pas dans la source.

## v0.2.0 - 2027-01-01

Nouvelle interface. Les données et leur collecte ne changent pas.

### Site

- En-tête : le nombre de courses par semaine est dessiné comme un profil d'étape, et un clic sur un mois filtre tout le site.
- Calendrier : un bloc par mois, avec un mini-calendrier, une mini-carte de France et la liste des courses.
- Carte : fond atténué, légende des difficultés, et calendrier du mois dans la bulle de chaque course.
- Détail : un volet, commun aux trois vues, avec les parcours, le calendrier et la carte de la course.
- Filtres regroupés derrière un bouton « Filtrer ». Les filtres actifs s'affichent en étiquettes, à retirer une par une.
- Choix de plusieurs régions et de plusieurs niveaux de difficulté.
- Curseurs de distance et de dénivelé. Une course est gardée si l'un de ses parcours respecte les deux plages, et les chiffres affichés sont ceux des parcours retenus.

### Installation

- Nouvelles polices servies par le site : relancer `npm install` dans `app/`.

### Limites connues

- 49 parcours sur 313 n'ont pas de dénivelé dans la source : ils sont exclus dès que ce filtre est utilisé.
- L'indice de difficulté vaut pour la course entière, pas pour chaque parcours.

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
