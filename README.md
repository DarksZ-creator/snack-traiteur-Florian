# Chez Payet

Site de commande Vue, Express et PostgreSQL. Les illustrations SVG et la typographie reprennent le [prototype Penpot](docs/06-maquette.md).

[Ouvrir la carte](https://snack-traiteur-florian.onrender.com/) · [Accéder à la gestion](https://snack-traiteur-florian.onrender.com/responsable)

Les clients composent leur panier et suivent leurs commandes dans « Mes commandes » depuis le navigateur utilisé pour commander. Le responsable gère la carte du jour et valide ou refuse les commandes.

## Documentation

| Document                                                             | Contenu                                      |
| -------------------------------------------------------------------- | -------------------------------------------- |
| [01 · Cadrage du besoin](docs/01-cadrage.md)                         | Objectifs et contraintes du snack            |
| [02 · Compte rendu](docs/02-compte-rendu.md)                         | Besoins exprimés par le responsable          |
| [03 · Utilisateurs](docs/03-utilisateurs.md)                         | Profils et usages                            |
| [04 · Spécifications fonctionnelles](docs/04-spec-fonctionnelles.md) | Cas d’utilisation, parcours et priorités     |
| [05 · Spécifications techniques](docs/05-specs-techniques.md)        | Architecture, technologies et sécurité       |
| [06 · Maquette](docs/06-maquette.md)                                 | Wireframe et prototypes Penpot               |
| [07 · Cahier de recette](docs/07-cahier-de-recette.md)               | Tests d’acceptation et résultats à consigner |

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

## Tests automatisés

Installer les dépendances avec npm ci, démarrer Docker Desktop puis installer le navigateur de test avec npx playwright install chromium.

- npm test exécute les tests de l’API et les parcours utilisateur.
- npm run test:api vérifie les accès, commandes, limites de requêtes et anonymisation.
- npm run test:e2e compile le site puis vérifie les parcours client et responsable dans Chromium.

Chaque suite crée une base PostgreSQL temporaire avec des données fictives et arrête son conteneur après le test. Le port local 3028 est utilisé par le test API et 3029 par le test navigateur. Les tests ne modifient pas Neon. Les règles et les fichiers à maintenir sont expliqués dans la section « Reprise technique » ci-dessous.

La limitation des requêtes est appliquée par adresse IP et par instance. Elle est remise à zéro lors d’un redémarrage du serveur. Le suivi des commandes utilise un jeton transmis dans un en-tête HTTP et conservé dans le navigateur du client.

Les commandes sont anonymisées 30 jours après leur création. Le prénom est remplacé et le téléphone, le message de refus et le jeton de suivi sont effacés. Les lignes et les montants sont conservés. L’anonymisation est exécutée au démarrage puis toutes les six heures lorsque le serveur fonctionne.

## Reprise technique

### Présentation

Chez Payet permet au client de consulter la carte et de transmettre une commande. Le responsable actualise les repas et accepte ou refuse les commandes. Le suivi client fonctionne dans le navigateur qui a passé la commande.

L’application utilise Vue 3 et Vite pour l’interface, Express et Node.js pour l’API, Prisma et PostgreSQL pour les données. Render sert l’application compilée et Neon héberge la base. Les commandes de démarrage et les liens utiles figurent dans le [README](README.md).

### Se repérer dans le dépôt

| Fichier ou dossier                                                     | Rôle                                                                                                                                         |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [src/App.vue](src/App.vue)                                             | Écrans et composants Vue. L’état et les actions partagés se trouvent dans [src/composables/useSnack.js](src/composables/useSnack.js).        |
| [src/Plate.vue](src/Plate.vue) et [src/Quantity.vue](src/Quantity.vue) | Assiette et sélecteur de quantité réutilisables.                                                                                             |
| [src/style.css](src/style.css) et src/art/                             | Mise en page responsive et illustrations du prototype.                                                                                       |
| [server/index.js](server/index.js)                                     | Démarrage du serveur, authentification et protections. Les routes sont séparées dans server/routes/ par repas, commandes et accompagnements. |
| [server/retention.js](server/retention.js)                             | Anonymisation des commandes après 30 jours.                                                                                                  |
| [server/prestart.js](server/prestart.js)                               | Application des migrations au démarrage sur Render.                                                                                          |
| [prisma/schema.prisma](prisma/schema.prisma)                           | Modèles PostgreSQL et relations. Les migrations sont dans prisma/migrations/.                                                                |
| [prisma/seed.js](prisma/seed.js)                                       | Repas de démonstration, uniquement pour une base locale.                                                                                     |
| [tests/security.cjs](tests/security.cjs)                               | Tests d’intégration de l’API, des accès, des limites et de la conservation.                                                                  |
| [tests/user-journey.cjs](tests/user-journey.cjs)                       | Parcours dans Chromium avec un client et un responsable.                                                                                     |
| [render.yaml](render.yaml)                                             | Configuration reproductible du service Render.                                                                                               |

### Parcours des données

1. Au chargement, l’interface lit les repas et les disponibilités avec l’API. Le panier et les accompagnements sont conservés dans l’état Vue jusqu’à l’envoi.
2. Le client saisit son prénom, son téléphone et l’heure souhaitée. POST /api/orders vérifie les horaires de commande à La Réunion, les champs, les repas, les disponibilités et les prix. Le serveur calcule le total et enregistre la commande avec ses lignes dans une transaction.
3. La réponse contient un jeton de suivi. L’interface le conserve dans localStorage et le transmet ensuite dans l’en-tête X-Order-Token à GET /api/my-orders. Changer de navigateur ou effacer son stockage local fait perdre cet accès au suivi.
4. Le responsable s’authentifie par POST /api/login. La session utilise un cookie HttpOnly et expire après huit heures ou un redémarrage. GET /api/orders retourne les commandes du jour, puis PUT /api/orders/:id/status enregistre une validation ou un refus et son éventuel message.
5. Les repas sont créés et modifiés par POST /api/meals et PUT /api/meals/:id. Le champ enabled contrôle la présence sur la carte du jour. Le champ available indique si le repas est commandable. Settings contrôle séparément le grain et le piment.

L’indicateur du snack suit 10 h–14 h et 18 h–21 h. L’API accepte les commandes de 9 h à 11 h et de 17 h à 19 h, heure de La Réunion. Pour changer ces règles, vérifier ensemble tick() dans src/composables/useSnack.js, le contrôle horaire dans server/index.js, les textes et les tests.

### Données et migrations

Meal contient la fiche et sa photo encodée. Order contient le statut, l’heure souhaitée, les coordonnées et le jeton de suivi. OrderItem conserve le nom et le prix au moment de la commande, la quantité et les choix. Settings contient les disponibilités globales.

Pour une évolution de schéma, modifier prisma/schema.prisma puis créer une migration en développement avec la commande ci-dessous. Examiner le SQL généré et conserver les migrations déjà appliquées. Sur Render, npm start lance server/prestart.js, qui exécute npm run db:deploy avant le serveur.

```bash
npm run db:migrate -- --name nom_du_changement
```

Le service de production reçoit DATABASE_URL et ADMIN_PASSWORD dans les variables d’environnement Render. Ces secrets ne doivent pas être placés dans les fichiers suivis par Git. La base locale et la base Neon sont distinctes. Les migrations et les tests se font d’abord sur une base de test.

### Sécurité et exploitation

Les routes de gestion exigent une session responsable. Le serveur utilise Helmet, des contrôles d’origine, un cookie de session et des limites par adresse IP. Les sessions et compteurs sont en mémoire et disparaissent au redémarrage. Les commandes sont anonymisées au démarrage puis toutes les six heures lorsque le service fonctionne. Le prénom est remplacé et le téléphone, le message de refus et le jeton de suivi sont effacés après 30 jours.

Pour diagnostiquer un incident, vérifier le statut et les journaux du service Render, puis la disponibilité de Neon. Une erreur de démarrage Prisma peut venir d’une variable de connexion ou d’une migration. Ne pas copier de secrets ou de données clients dans les journaux ou tickets. L’offre gratuite Render peut se mettre en veille après une période d’inactivité.

Le service Render existant suit main et redéploie après un push. Le fichier render.yaml décrit une configuration reproductible, mais une modification locale de ce fichier ne met pas à elle seule à jour un service créé séparément. Vérifier la configuration effective dans Render avant de compter sur un changement de commande ou de variable.

### Vérifier une modification

Suivre les instructions du README pour installer les dépendances et lancer les tests. npm test exécute les tests d’API puis les parcours Chromium. Chaque suite utilise une base PostgreSQL temporaire avec des données fictives. Les tests navigateur démarrent un serveur local, utilisent une heure simulée pour la plage de commande et ferment le navigateur et le conteneur après le test.

Les tests automatisés couvrent les principaux parcours mais ne remplacent pas la [recette manuelle](docs/07-cahier-de-recette.md), notamment les photos, les tailles d’écran supplémentaires et la vérification des données réelles. Tester les changements sur une base isolée avant publication.
