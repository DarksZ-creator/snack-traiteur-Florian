# Chez Payet

Site de commande Vue, Express et PostgreSQL. Les illustrations SVG et la typographie reprennent le [prototype Penpot](docs/06-maquette.md).

[Ouvrir la carte](https://snack-traiteur-florian.onrender.com/) · [Accéder à la gestion](https://snack-traiteur-florian.onrender.com/responsable)

Les clients composent leur panier et suivent leurs commandes dans « Mes commandes » depuis le navigateur utilisé pour commander. Le responsable gère la carte du jour et valide ou refuse les commandes.

## Documentation

| Document | Contenu |
| --- | --- |
| [01 · Cadrage du besoin](docs/01-cadrage.md) | Objectifs et contraintes du snack |
| [02 · Compte rendu](docs/02-compte-rendu.md) | Besoins exprimés par le responsable |
| [03 · Utilisateurs](docs/03-utilisateurs.md) | Profils et usages |
| [04 · Spécifications fonctionnelles](docs/04-spec-fonctionnelles.md) | Cas d’utilisation, parcours et priorités |
| [05 · Spécifications techniques](docs/05-specs-techniques.md) | Architecture, technologies et sécurité |
| [06 · Maquette](docs/06-maquette.md) | Wireframe et prototypes Penpot |
| [07 · Cahier de recette](docs/07-cahier-de-recette.md) | Tests d’acceptation et résultats à consigner |

## Déploiement sur Render et Neon

[Render](https://dashboard.render.com/web/srv-dchoqq40916s73e2boi0) héberge le serveur Express qui sert l’interface Vue et l’API. [Neon](https://console.neon.tech/app/projects/frosty-art-72111986) héberge PostgreSQL. Les deux services utilisent les offres gratuites à Francfort.

Le service existant suit la branche `main` de GitHub. Un envoi sur cette branche déclenche le déploiement. Pour vérifier ou reproduire la configuration, suivre ces étapes.

1. Dans Neon, ouvrir **Connect** et copier l’adresse de connexion PostgreSQL directe avec SSL. Pour une nouvelle installation, choisir une base vide.
2. Dans Render, ouvrir le service web Node.js relié au dépôt. Dans **Environment**, renseigner `DATABASE_URL` avec l’adresse Neon et `ADMIN_PASSWORD` avec le mot de passe du responsable. Conserver ces valeurs hors du dépôt.
3. Vérifier les commandes du service. La compilation utilise `npm install && npm run build` et le démarrage utilise `npm run start`. Le fichier [render.yaml](render.yaml) permet de reproduire le service avec `npm ci --include=dev` pour installer les versions verrouillées.
4. Dans les journaux Render, vérifier la génération du client Prisma et la compilation Vue. Au démarrage, [prestart.js](server/prestart.js) applique les migrations avec `prisma migrate deploy` avant de lancer Express.
5. Quand Render indique **Live**, ouvrir la carte et vérifier que [l’API des repas](https://snack-traiteur-florian.onrender.com/api/meals) renvoie une liste. Une base neuve renvoie `[]` jusqu’à la création du premier repas dans la gestion.


## Installation locale

1. Installer Node.js 24.7 ou plus récent et exécuter `npm ci`.
2. Pour une nouvelle installation, copier `.env.example` dans `.env`. Définir un mot de passe de gestion unique et les identifiants PostgreSQL. Avec Docker Compose, définir `POSTGRES_PASSWORD` puis utiliser la même valeur encodée dans `DATABASE_URL` avec l’utilisateur `snack`, le port 5433 et la base `snack_traiteur`.
3. Démarrer PostgreSQL avec `docker compose up -d db` ou utiliser une base existante.
4. Exécuter `npm run db:generate` puis `npx prisma db push` pour une base vide.
5. Pour reproduire la carte de démonstration en local, exécuter `node prisma/seed.js`. Les fiches de même nom conservent leurs valeurs et les photos manquantes sont complétées. Les allergènes, prix et disponibilités de démonstration doivent être vérifiés avant utilisation réelle.
6. Lancer `npm run build` puis `npm start` et ouvrir [la carte](http://127.0.0.1:3000). Pour le développement, utiliser `npm run dev` à la place et ouvrir [Vite](http://localhost:5173).

Ouvrir directement [l’espace responsable](http://127.0.0.1:3000/responsable) pour gérer les repas et les commandes. Les sessions expirent après huit heures ou au redémarrage du serveur. L’API accepte les commandes de 9 h à 11 h et de 17 h à 19 h, heure de La Réunion. Le paiement se fait en espèces.
