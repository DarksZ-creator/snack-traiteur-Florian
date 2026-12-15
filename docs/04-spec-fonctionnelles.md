# Spécifications fonctionnelles — snack-traiteur

## Diagramme de cas d'utilisation

![Diagramme de cas d'utilisation : responsable à gauche, client à droite et fonctions dans le cadre de l'application](cas-utilisation.svg)

**Légende :** les acteurs sont à l'extérieur du cadre de l'application. La relation « include » indique une vérification obligatoire lors de la commande.

## Des cas d'utilisation aux user stories

| Cas d'utilisation | User story |
| --- | --- |
| Consulter les repas | En tant que client, je veux voir les repas disponibles avec leurs photos et leurs prix afin de choisir mon plat. |
| Consulter les repas | En tant que client, je veux consulter les allergènes de chaque repas afin de faire un choix adapté à mes besoins. |
| Gérer son panier | En tant que client, je veux ajouter ou retirer des repas et modifier les quantités afin de préparer ma commande. |
| Gérer son panier | En tant que client, je veux voir le total de mon panier afin de savoir combien prévoir en espèces. |
| Passer une commande | En tant que client, je veux valider mon panier et fournir les informations nécessaires afin de transmettre ma commande au snack. |
| Passer une commande | En tant que client, je veux voir que le paiement se fait en espèces afin de prévoir le montant nécessaire. |
| Vérifier les horaires de commande | En tant que client, je veux connaître les plages de commande afin de commander au bon moment. |
| Vérifier les horaires de commande | En tant que responsable, je veux que les commandes soient limitées aux horaires prévus afin de pouvoir les préparer. |
| Consulter les commandes reçues | En tant que responsable, je veux consulter les commandes et leur détail sur mon téléphone afin de préparer les repas demandés. |
| Gérer les fiches repas et leurs photos | En tant que responsable, je veux ajouter ou modifier un repas, son prix, sa photo et ses allergènes afin de garder ma carte à jour. |
| Activer ou désactiver un repas | En tant que responsable, je veux désactiver un repas épuisé et le réactiver lorsqu'il est disponible afin d'éviter les commandes impossibles à honorer. |

## Backlog MoSCoW

Cette priorisation propose un périmètre pour une première version utilisable (**MVP**). Elle s'appuie sur le compte rendu et reste à valider avec le client, notamment au regard du budget de 400 € et de l'absence d'abonnement souhaitée.

### Must — indispensable au MVP

| ID | Besoin | Résultat attendu |
| --- | --- | --- |
| M1 | Accéder au site depuis le QR code affiché au snack | Le QR code ouvre la carte sur téléphone. |
| M2 | Consulter la carte | Le client voit les repas, leurs photos, leurs prix, leurs allergènes et leur disponibilité. |
| M3 | Gérer son panier | Le client ajoute ou retire des repas, ajuste les quantités et voit le total. |
| M4 | Passer commande | Le client renseigne les informations nécessaires et envoie son panier au responsable. Les informations demandées restent à définir. |
| M5 | Consulter les commandes reçues | Le responsable retrouve les commandes et leur détail sur son téléphone. Le moyen de réception reste à préciser. |
| M6 | Gérer les fiches repas | Le responsable peut ajouter ou modifier les informations et la photo d'un repas. |
| M7 | Gérer la disponibilité | Le responsable peut activer ou désactiver un repas pour éviter la commande d'un plat indisponible. |

### Should — important, mais le MVP peut fonctionner sans

| ID | Besoin | Résultat attendu |
| --- | --- | --- |
| S1 | Accepter ou refuser une commande | Le responsable indique sa décision depuis l'application ; le fonctionnement est à confirmer. |
| S2 | Informer le client du traitement | Le client sait si sa commande a été acceptée ou refusée ; le moyen de communication est à définir. |
| S3 | Alerter le responsable | Une notification signale une nouvelle commande sur son téléphone, sans remplacer la consultation des commandes dans l'application. |
| S4 | Consulter les commandes précédentes | Le responsable retrouve un historique simple pour vérifier une commande passée. |

### Could — optionnel si le temps et le budget le permettent

| ID | Besoin | Résultat attendu |
| --- | --- | --- |
| C1 | Transmettre une alerte par WhatsApp | Le responsable reçoit une information sur une nouvelle commande ; faisabilité et coûts à vérifier. |
| C2 | Afficher un bilan simple | Le responsable consulte le nombre de commandes ou les repas les plus demandés. |
| C3 | Ajouter un commentaire à la commande | Le client peut transmettre une précision utile au responsable. |

### Won't — hors périmètre de cette première version

| ID | Besoin | Justification |
| --- | --- | --- |
| W1 | Paiement en ligne par carte | Le client a demandé un paiement uniquement en espèces. |
| W2 | Application mobile à installer | Un site accessible depuis le téléphone et le QR code répond au besoin initial. |
| W3 | Programme de fidélité et promotions avancées | Non demandés ; à réexaminer après la première version. |
| W4 | Livraison et suivi de livreur | Non confirmés dans le compte rendu ; à étudier séparément si nécessaire. |
