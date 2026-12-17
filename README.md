# Chez Payet

Site de commande Vue, Express et PostgreSQL. Les illustrations SVG et la typographie reprennent le [prototype Penpot](docs/06-maquette.md).

## Installation locale

1. Installer Node.js 24.7 ou plus récent et exécuter `npm ci`.
2. Pour une nouvelle installation, copier `.env.example` dans `.env`. Définir un mot de passe de gestion unique et les identifiants PostgreSQL. Avec Docker Compose, définir `POSTGRES_PASSWORD` puis utiliser la même valeur encodée dans `DATABASE_URL` avec l’utilisateur `snack`, le port 5433 et la base `snack_traiteur`.
3. Démarrer PostgreSQL avec `docker compose up -d db` ou utiliser une base existante.
4. Exécuter `npm run db:generate` puis `npx prisma db push` pour une base vide.
5. Pour reproduire la carte de démonstration en local, exécuter `node prisma/seed.js`. Les fiches de même nom conservent leurs valeurs et les photos manquantes sont complétées. Les allergènes, prix et disponibilités de démonstration doivent être vérifiés avant utilisation réelle.
6. Lancer `npm run build` puis `npm start` et ouvrir [la carte](http://127.0.0.1:3000). Pour le développement, utiliser `npm run dev` à la place et ouvrir [Vite](http://localhost:5173).

L’espace responsable est accessible sous le panier. Les sessions expirent après huit heures ou au redémarrage du serveur. L’API accepte les commandes de 9 h à 11 h et de 17 h à 19 h, heure de La Réunion. Le paiement se fait en espèces.

Le serveur écoute sur la boucle locale par défaut. Avant mise en ligne, configurer l’hébergement, le HTTPS, les secrets et la conservation des données clients.
