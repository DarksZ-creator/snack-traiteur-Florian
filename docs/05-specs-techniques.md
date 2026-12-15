# Spécifications techniques — snack-traiteur

## Schéma d'architecture

```mermaid
flowchart LR
    Utilisateurs["Client et responsable<br/>Navigateur web"]
    Interface["Interface Vue.js<br/>HTML / CSS / JavaScript"]
    API["API Express.js<br/>Node.js"]
    Prisma["Prisma ORM"]
    BDD[("PostgreSQL")]

    Utilisateurs -->|"Accès HTTPS"| Interface
    Interface -->|"Requêtes HTTPS"| API
    API --> Prisma
    Prisma --> BDD
```

## Serveur et hébergement

| Élément | Où il fonctionne | Statut |
|---|---|---|
| Interface Vue.js | Dans le navigateur du client ou du responsable ; ses fichiers sont servis par un hébergement web. | Hébergement à choisir. |
| API Express.js | Sur un serveur capable d'exécuter Node.js et accessible en HTTPS. | Hébergement à choisir. |
| PostgreSQL | Sur un serveur de base de données accessible à l'API. | Hébergement à choisir. |
| Penpot | Dans le navigateur, pour consulter ou modifier les maquettes. | [Consulter la maquette](06-maquette.md). |

Le choix du ou des hébergeurs, du nom de domaine et des coûts éventuels reste à définir avec le client, en tenant compte du budget et de son souhait de ne pas avoir d'abonnement.

## Technologies utilisées

| Élément | Technologie | Rôle dans le projet |
|---|---|---|
| Langages | **JavaScript, HTML5 et CSS3** | Développer l'application, structurer et mettre en forme ses interfaces. |
| Prototypage | **Penpot** | Concevoir les maquettes des interfaces client et responsable avant leur développement. |
| Interface utilisateur | **Vue.js** | Construire les pages de consultation des repas, de commande et de gestion. |
| Environnement JavaScript | **Node.js** | Exécuter le serveur et les outils nécessaires au développement. |
| Serveur et API | **Express.js** | Créer l'API qui traite les demandes de l'interface et les règles de commande. |
| Base de données | **PostgreSQL** | Stocker notamment les repas et les commandes. |
| Accès aux données | **Prisma ORM** | Définir les modèles de données, gérer les migrations et accéder à PostgreSQL depuis le serveur. |

## Outils complémentaires

- **Vite** : lancer le projet Vue.js en développement et produire la version destinée à la mise en ligne.
- **npm** : installer les dépendances et lancer les commandes du projet.
- **Git et GitHub** : suivre les modifications du code et partager le dépôt.
- **Variables d'environnement** : configurer notamment la connexion à la base de données sans inscrire les identifiants dans le code source.

## Organisation générale

1. Les interfaces sont d'abord conçues dans Penpot.
2. Le client et le responsable utilisent l'interface Vue.js depuis leur navigateur.
3. Vue.js communique avec l'API Express.js exécutée par Node.js.
4. L'API utilise Prisma pour lire et enregistrer les données dans PostgreSQL.

## Interface responsive

- **HTML5 et CSS3** : utiliser une balise viewport, des tailles adaptables, Flexbox ou Grid et des media queries pour adapter l'interface aux téléphones, tablettes et ordinateurs.
- **Vue.js** : concevoir des composants réutilisables avec des boutons lisibles et faciles à utiliser au tactile.
- Vérifier l'affichage et les parcours de commande et de gestion sur plusieurs tailles d'écran.

## Protection des données — RGPD

- Limiter les données collectées aux informations nécessaires à la commande et définir leur durée de conservation avec le responsable.
- Informer les clients de l'utilisation de leurs données et des moyens d'exercer leurs droits ; prévoir la suppression ou l'anonymisation lorsque les données ne sont plus nécessaires.
- Limiter l'accès aux commandes au responsable autorisé et choisir un hébergement adapté au traitement des données.
- Identifier les traitements et les prestataires utilisés ; vérifier les obligations et les éventuels transferts de données avant la mise en ligne.

Référence : [guide RGPD du développeur de la CNIL](https://www.cnil.fr/fr/technologies/guide-rgpd-du-developpeur).

## Cybersécurité

- **HTTPS/TLS** : chiffrer les échanges entre navigateur et serveur.
- **Authentification et autorisations** : protéger l'espace du responsable et vérifier les droits côté serveur pour chaque opération sensible.
- **Argon2id** : si un mot de passe est utilisé, stocker uniquement son hachage avec un sel, jamais le mot de passe en clair. [Recommandations OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- **Sessions** : utiliser des cookies sécurisés (`HttpOnly`, `Secure`, `SameSite`) et une protection CSRF adaptée ; ne pas stocker les identifiants de session dans le stockage local du navigateur.
- **Helmet et CSP** : configurer les en-têtes HTTP de sécurité pour Express ; limiter les origines autorisées si CORS est nécessaire.
- **Validation serveur** : contrôler les données reçues et les images envoyées ; utiliser les requêtes Prisma de manière sûre et éviter d'afficher du contenu HTML non fiable.
- **Limitation des requêtes** : protéger notamment la connexion et les routes de commande contre les abus.
- **Maintenance** : mettre à jour les dépendances, vérifier leurs vulnérabilités, protéger les secrets et effectuer des sauvegardes testées de la base de données.

Ces mesures réduisent les risques mais ne garantissent pas une sécurité à 100 %. La conformité RGPD dépend aussi des pratiques et de l'organisation du responsable, au-delà des technologies utilisées.
