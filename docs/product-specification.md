# IQRAA — Spécifications fonctionnelles initiales

## Modèle commercial

- Catalogue initial prévu : 50 livres numériques.
- Chaque livre possède son prix individuel.
- Pas de packs, lots ou ventes groupées.
- Modes de paiement initiaux : Wave et Orange Money.
- Vérification des paiements manuelle par l'administrateur.
- Après validation d'une commande, le client reçoit un droit d'accès permanent.
- La lecture client se fait exclusivement dans le Flipbook en ligne ; aucun téléchargement du PDF original n'est proposé.

## Site public

- Accueil et présentation de la bibliothèque.
- Catalogue avec recherche, catégories et filtres.
- Fiche individuelle par ouvrage : couverture, titre, auteur, description, nombre de pages, langue et prix.
- Inscription, connexion, assistance, conditions et confidentialité.
- Contenu disponible en français, arabe et anglais.

## Compte client

- Un seul compte par client.
- Profil et gestion du mot de passe.
- Bibliothèque des ouvrages acquis.
- Historique des commandes et statut des paiements.
- Reprise de lecture à la dernière page consultée.
- Accès permanent aux achats validés, même si un ouvrage est retiré du catalogue public.

## Paiement manuel

1. Le client choisit un ouvrage et un mode de paiement.
2. Le système crée une commande en attente.
3. Le client effectue le paiement via les instructions Wave ou Orange Money configurées par l'administrateur.
4. Le client transmet la référence de transaction et, facultativement, une preuve.
5. L'administrateur vérifie la transaction dans le compte marchand, puis valide ou rejette.
6. La validation crée le droit d'accès au livre et notifie le client.

Une capture ou une preuve déposée par le client ne suffit pas à elle seule à confirmer un paiement.

## Lecteur Flipbook

- Feuilletage animé et navigation par page.
- Double-page sur écran large, page simple sur mobile.
- Touches, souris et gestes tactiles.
- Sommaire, zoom, plein écran et reprise de lecture.
- Respect de la composition originale et des textes arabes.
- Filigrane nominatif discret lorsque cela est approprié.

## Protection des ouvrages

- Les PDF maîtres restent dans un stockage privé et ne sont jamais placés dans le dépôt Git.
- Les pages et ressources sont délivrées par un service contrôlant les droits d'accès.
- Pas de lien public vers le PDF original.
- Pas de commande de téléchargement ni d'impression dans le lecteur.
- Journalisation des validations, suspensions et actions administratives.

La plateforme réduit l'accès non autorisé mais ne peut garantir l'impossibilité de faire une capture d'écran ou une photographie.

## Administration

- Gestion des ouvrages, couvertures, métadonnées, prix et publication.
- Import des fichiers sources vers un stockage privé.
- Gestion des commandes et vérification manuelle des paiements.
- Gestion des clients et des droits de bibliothèque.
- Suspension ou réactivation d'un accès avec journal d'audit.
- Statistiques de ventes, consultations et paiements.

## Principes de données

Les montants sont stockés en unités monétaires entières XOF. Les droits d'accès doivent être dissociés du statut de publication du livre. Toute validation de paiement doit conserver l'administrateur, la date, la référence et le résultat.
