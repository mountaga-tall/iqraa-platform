# IQRAA — traitement des PDF historiques Git

## Incident constaté

Le dépôt a été public et plusieurs PDF ont été retrouvés dans des commits antérieurs, même s'ils sont exclus de la branche courante par `.gitignore`. Le retrait d'un fichier dans un commit récent ne retire pas ses blobs des commits historiques.

## Mesures obligatoires avant publication des livres

1. Basculer le dépôt GitHub en **Private** immédiatement, avec accès limité aux collaborateurs indispensables.
2. Révoquer les forks, clones partagés et liens de téléchargement non autorisés lorsque cela est possible.
3. Vérifier si les PDF historiques sont des œuvres dont IQRAA détient les droits de diffusion. En cas de doute, ne pas les réimporter.
4. Télécharger et vérifier les originaux depuis une source maîtrisée avant de les placer dans un bucket privé.
5. Purger l'historique Git avec `git-filter-repo`, puis pousser la branche nettoyée avec une mise à jour forcée coordonnée.
6. Demander à GitHub le nettoyage des caches et références inaccessibles si les anciennes URL de blobs restent accessibles après la réécriture.
7. Rechercher les fichiers PDF et les chaînes sensibles dans tous les arbres, branches et tags après purge.

## Procédure de nettoyage contrôlée

À exécuter depuis un clone miroir sauvegardé, après passage du dépôt en privé :

```bash
git clone --mirror https://github.com/mountaga-tall/iqraa-platform.git iqraa-platform-clean.git
cd iqraa-platform-clean.git
git filter-repo --force --path-glob '*.pdf' --invert-paths
git for-each-ref --format='%(refname)' refs/heads refs/tags
git push --force --all
git push --force --tags
```

Ne pas exécuter cette opération tant que les collaborateurs n'ont pas été prévenus : les clones locaux devront être recréés ou réalignés. Les références des anciens commits peuvent rester accessibles dans des caches GitHub jusqu'à leur purge par la plateforme.

## Contrôle post-purge

- Aucun fichier PDF dans les arbres Git actuels.
- Aucun PDF maître dans les branches et tags.
- Aucun document privé servi depuis une URL GitHub publique.
- Dépôt privé et accès restreint.
- PDF maîtres déplacés dans un stockage objet privé, avec accès réservé au traitement serveur.
- Les imports futurs sont bloqués par le contrôle CI.
