# Cahier de recette — Chez Payet

[Retour au README](../README.md) · [Spécifications fonctionnelles](04-spec-fonctionnelles.md) · [Maquette](06-maquette.md)

Chaque ligne vérifie un critère d’acceptation. La colonne « US liée » reprend les identifiants du backlog et précise le besoin testé. Les scénarios couvrent la carte, le panier, la gestion et le suivi des commandes de la version actuelle.

**Date** — … · **Testeur** — … · **Version ou commit** — … · **Environnement et appareil** — …

## Préparer la recette

- Pour les essais qui modifient les données, utiliser une base de test et la [carte de démonstration locale](../README.md#installation-locale). Réserver les contrôles de production aux consultations sans modification.
- Ouvrir la carte dans un navigateur client et la gestion dans un second navigateur. Utiliser des coordonnées fictives et conserver les numéros des commandes envoyées.
- Partir d’un panier vide pour chaque scénario indépendant. Activer le cari poulet à 8,50 € et le rougail saucisse à 9,00 €, tous deux disponibles. Activer le grain et le piment. Rétablir ces réglages après chaque essai.
- Effectuer les envois entre 9 h et 11 h ou entre 17 h et 19 h, heure de La Réunion, sauf pour les tests de fermeture.
- Saisir le résultat observé dans « Obtenu », puis remplacer « À tester » par « Conforme », « Non conforme » ou « Bloqué ». En cas d’écart, noter la référence de l’anomalie.

## Carte et panier

| Id | US liée | Étapes | Résultat attendu | Obtenu | Statut |
| --- | --- | --- | --- | --- | --- |
| R-01 | M1 · Accéder à la carte | Scanner le QR code du snack avec un téléphone. | La carte s’ouvre dans le navigateur sans installation. | — | À tester |
| R-02 | M2 · Identifier un plat | Repérer le cari poulet sur la carte de test. | Le nom, la photo et le prix de 8,50 € sont visibles. | — | À tester |
| R-03 | M2 · Lire les allergènes | Lire la mention sous le cari poulet de démonstration. | La fiche indique le soja. | — | À tester |
| R-04 | M2 · Consulter une longue carte | Sur un écran de 320 × 568 px, faire défiler huit plats puis ouvrir le panier après un ajout. | Le dernier plat et le panier restent accessibles. Le panier s’ouvre en haut à la même hauteur d’écran. | — | À tester |
| R-05 | M3 · Ajouter un repas | Appuyer sur + pour le cari poulet. | La quantité passe à 1 et le panier affiche 8,50 €. | — | À tester |
| R-06 | M3 · Calculer le total | Ajouter deux caris poulet et un rougail saucisse. | Le panier affiche trois repas pour 26,00 €. | — | À tester |
| R-07 | M3 · Réduire une quantité | Dans un panier contenant deux caris, appuyer sur − une fois. | Il reste un cari à 8,50 €. | — | À tester |
| R-08 | M3 · Retirer le dernier repas | Retirer le seul repas du panier. | La carte réapparaît avec le panier vide à 0,00 €. | — | À tester |
| R-09 | M3 · Choisir les accompagnements | Ajouter les deux plats. Cocher uniquement le grain pour le cari et uniquement le piment pour le rougail. | Les choix restent indépendants au-dessus du total de 17,50 €. | — | À tester |

## Envoi et suivi

| Id | US liée | Étapes | Résultat attendu | Obtenu | Statut |
| --- | --- | --- | --- | --- | --- |
| R-10 | M4 · Connaître les horaires | Lire le bandeau de la carte. | Les deux plages de commande sont affichées. | — | À tester |
| R-11 | M4 · Respecter la fermeture | Ouvrir un panier rempli à 11 h puis à 19 h. | Le bouton indique « Commandes fermées » et bloque l’envoi. | — | À tester |
| R-12 | M4 · Vérifier les coordonnées | En période ouverte, essayer sans prénom puis avec un téléphone de trois chiffres. | Chaque tentative est bloquée et aucune commande n’est créée. | — | À tester |
| R-13 | M4 · Prévoir le paiement | Consulter le panier avant envoi. | La mention « Paiement en espèces uniquement » est visible. | — | À tester |
| R-14 | M4 · Transmettre la commande | Reprendre les choix de R-09, saisir les coordonnées de test et envoyer une fois. | Un numéro unique et un récapitulatif de 17,50 € confirment l’envoi avec les bons accompagnements. | — | À tester |
| R-15 | M5 · Lire une commande | Dans « Commandes du jour », retrouver le numéro de R-14. | Le ticket en attente affiche le prénom, le téléphone, l’heure, les deux plats, leurs quantités, les choix et le total. | — | À tester |
| R-16 | S1 · Valider une commande | Sur un ticket en attente, appuyer sur « Valider » puis actualiser la liste. | Le statut « Validée » persiste et les boutons de décision disparaissent. | — | À tester |
| R-17 | S2 · Suivre une validation | Dans le navigateur ayant passé la commande de R-16, ouvrir « Mes commandes » puis actualiser. | Le même numéro apparaît avec le statut « Validée ». | — | À tester |
| R-18 | S1 · Refuser avec un motif | Créer une autre commande, saisir « Rupture de poulet » sur son ticket puis appuyer sur « Refuser ». | Le ticket affiche « Refusée » et conserve le motif. | — | À tester |
| R-19 | S2 · Lire le motif | Actualiser « Mes commandes » dans le navigateur de R-18. | Le client voit « Refusée » et « Rupture de poulet » sur la bonne commande. | — | À tester |
| R-20 | S1 · Refuser sans motif | Refuser une nouvelle commande en laissant le message vide. | Le refus est enregistré sans message. | — | À tester |
| R-21 | S2 · Séparer les historiques | Ouvrir « Mes commandes » dans un profil de navigateur vierge. | Les commandes du premier profil sont absentes. | — | À tester |

## Gestion des repas

| Id | US liée | Étapes | Résultat attendu | Obtenu | Statut |
| --- | --- | --- | --- | --- | --- |
| R-22 | M5 · Protéger la gestion | Depuis la carte sans session, chercher un accès responsable puis ouvrir /responsable et saisir un mot de passe erroné. | La carte ne propose aucun lien de gestion. La connexion échoue et aucun ticket n’est affiché. | — | À tester |
| R-23 | M6 · Ajouter une fiche | Se connecter, ouvrir « Repas », ajouter un plat de test à 7,50 € avec une photo JPEG de moins de 1 Mo et un allergène, puis enregistrer. | La fiche créée apparaît avec les valeurs saisies après rechargement. | — | À tester |
| R-24 | M6 · Modifier une fiche | Sur la fiche de R-23, changer le prix à 8,00 €, la photo et les allergènes. Enregistrer et recharger la carte. | Les nouvelles informations remplacent les anciennes sur la même fiche. | — | À tester |
| R-25 | M6 · Retrouver un repas | Faire défiler une longue liste, rechercher « roug » puis effacer la recherche. | Le rougail est accessible avec ses deux interrupteurs puis la liste complète revient. | — | À tester |
| R-26 | M7 · Retirer du jour | Désactiver « Actif aujourd’hui » pour le cari, puis actualiser la carte. | Le cari disparaît de la carte et reste dans la gestion. | — | À tester |
| R-27 | M7 · Signaler une rupture | Activer le cari pour la journée, couper « Disponible » et actualiser la carte. | Le cari reste visible avec « Épuisé » et ne peut plus être ajouté. | — | À tester |
| R-28 | M7 · Remettre en vente | Réactiver « Disponible » pour le cari du jour et actualiser la carte. | Le bouton + permet de nouveau l’ajout. | — | À tester |
| R-29 | M7 · Gérer le grain | Désactiver seulement le grain, recharger la carte et ouvrir un panier rempli. | Le grain reste visible, grisé et marqué « Non disponible ». Le piment reste sélectionnable. | — | À tester |
| R-30 | M7 · Gérer le piment | Désactiver seulement le piment, recharger la carte et ouvrir un panier rempli. | Le piment reste visible, grisé et marqué « Non disponible ». Le grain reste sélectionnable. | — | À tester |
| R-31 | M7 · Contrôler le stock à l’envoi | Ajouter un cari puis le déclarer épuisé depuis la gestion. Envoyer le panier sans le recharger. | Le serveur refuse la commande et le client est informé de la rupture. | — | À tester |

## Déploiement Render et Neon

| Id | US liée | Étapes | Résultat attendu | Obtenu | Statut |
| --- | --- | --- | --- | --- | --- |
| R-32 | M1 · Ouvrir le site déployé | Après déploiement, ouvrir [la carte publique](https://snack-traiteur-florian.onrender.com/). | La page Chez Payet se charge en HTTPS. | — | À tester |
| R-33 | M2 · Vérifier la connexion à Neon | Consulter [la liste des repas](https://snack-traiteur-florian.onrender.com/api/meals) et comparer avec la carte. | L’API répond en HTTP 200 avec une liste JSON. Les plats activés correspondent à la carte. | — | À tester |
| R-34 | M5 · Protéger les commandes | Ouvrir [l’API des commandes](https://snack-traiteur-florian.onrender.com/api/orders) sans session responsable. | Le serveur renvoie HTTP 401 sans divulguer de commande. | — | À tester |
