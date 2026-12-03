# IQRAA — spécification d'implémentation du Flipbook

## Expérience de lecture

Le lecteur utilise une animation de feuilletage, une mise en page adaptative, la navigation clavier/tactile, le zoom, le plein écran, la reprise de lecture et un indicateur de page. Sur mobile, le lecteur doit passer en portrait et présenter une page à la fois ; sur grand écran, il présente une double page lorsque la largeur le permet.

## Chaîne de publication des ouvrages

1. L'administrateur téléverse le PDF maître vers un bucket privé, jamais vers Git ni vers un bucket public.
2. Un traitement serveur vérifie le fichier, extrait le nombre de pages et génère des images WebP optimisées à une résolution adaptée.
3. Les images dérivées sont stockées dans un bucket privé distinct ou un préfixe privé du même bucket.
4. La base conserve uniquement les clés d'objet, le nombre de pages, les dimensions et les métadonnées.
5. Le navigateur demande les pages à une route serveur. Cette route doit vérifier la session, le statut du compte, l'existence d'un droit actif et l'absence de suspension avant de lire l'objet privé.
6. Les URL publiques permanentes et l'accès direct au PDF source sont interdits.

## Routes HTTP requises

- `GET /api/reader/:bookId/manifest` — session + droit actif ; renvoie titre, nombre de pages et progression, jamais les clés de stockage.
- `GET /api/reader/:bookId/pages/:page` — session + droit actif ; renvoie une seule image dérivée avec cache privé et durée courte.
- `PUT /api/reader/:bookId/progress` — session + droit actif ; valide une page entière comprise entre 1 et le nombre de pages.
- `POST /api/admin/books/:bookId/import` — ADMIN uniquement ; import privé, validation du type réel, taille maximale, traitement asynchrone et journal d'audit.

## Conditions de sécurité

- Le lecteur ne reçoit jamais le PDF maître, une clé de stockage ou une URL signée durable.
- Les routes refusent par défaut et ne se basent jamais sur un identifiant de livre fourni par le client pour accorder un accès.
- Les images ne sont pas mises en cache dans un CDN public ; en-têtes `Cache-Control: private, no-store` pour les pages sensibles.
- Le nombre de pages, l'ID de compte et les droits sont contrôlés côté serveur.
- Une preuve de paiement déposée par un client ne donne jamais accès au livre avant approbation manuelle.
- La protection ne peut empêcher une capture d'écran ou une photographie d'un contenu affiché à un lecteur autorisé.

## État

Le composant d'interface de feuilletage est ajouté dans `src/components/flipbook-reader.tsx`. Il attend les routes protégées ci-dessus et des images dérivées. Il ne doit pas être exposé dans une page client tant que les routes d'autorisation et le pipeline privé de conversion ne sont pas opérationnels.
