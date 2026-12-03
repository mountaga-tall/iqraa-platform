# IQRAA — import et lecture Flipbook

## Architecture du lecteur

Le lecteur reçoit uniquement les images des pages dérivées, jamais le PDF maître. Les couvertures dérivées sont dans le bucket public `book-covers`; les images des pages sont conservées dans le bucket Supabase privé `book-pages`; le PDF source est stocké dans `book-sources`, également privé. La route `GET /api/library/:bookId/pages` exige une session active et un droit de bibliothèque non suspendu avant de produire des URL signées de courte durée.

Le composant `FlipbookReader` fournit la navigation, le mode double page sur écran large, la navigation tactile, les raccourcis clavier, le sommaire extrait des signets PDF, le zoom, le plein écran, la progression et un filigrane nominatif discret. Le navigateur ne reçoit pas de lien de téléchargement vers le PDF source. Les captures d'écran et photographies restent techniquement possibles : aucune protection web ne peut les empêcher totalement.

## Préparation des fichiers

1. Un administrateur charge le PDF original dans le bucket privé `book-sources`.
2. Un processus de rendu fiable convertit chaque page en WebP/JPEG optimisé et conserve l'ordre et les dimensions.
3. Les images sont chargées dans `book-pages` sous des clés non prévisibles et enregistrées dans `book_pages`.
4. L'administrateur vérifie le nombre de pages, les marges, l'orientation, le texte arabe et la qualité avant publication.
5. Le lecteur ne sert les pages qu'après contrôle du droit d'accès.

**Important :** la migration crée le stockage privé et la table des pages, mais l'outil d'import/conversion PDF et son écran d'administration restent à connecter avant de pouvoir importer les 50 ouvrages. Ne pas publier de livres tant que ce pipeline n'a pas été testé avec les PDF originaux.
