# Remédiation de l'historique Git IQRAA

Le dépôt a été identifié comme public alors que plusieurs PDF de livres apparaissent dans des commits historiques. Les règles `.gitignore` empêchent les nouveaux ajouts mais ne retirent pas les objets Git déjà publiés.

## Mesures requises

1. Passer le dépôt en privé immédiatement dans GitHub Settings → General → Danger Zone → Change repository visibility.
2. Vérifier l'accès aux collaborateurs et activer MFA.
3. Réécrire l'historique avec `git filter-repo --path-glob '*.pdf' --invert-paths` sur un clone miroir contrôlé, puis pousser les refs réécrites avec une coordination explicite.
4. Révoquer les anciennes URLs partagées et vérifier les caches/miroirs éventuels.
5. Garder les PDF maîtres dans le bucket Supabase privé `book-sources`, jamais dans Git ou dans `public/`.
6. Vérifier que les PDF historiques ne sont plus accessibles par les anciennes URLs de commits.

## État

La branche de travail ne peut pas effacer les objets historiques de `main`. Le connecteur GitHub utilisé pour ce travail n'expose pas l'opération de changement de visibilité ni la réécriture d'historique. Ces deux opérations de sécurité restent donc à exécuter dans les paramètres GitHub / un clone miroir, avant de remettre le dépôt public ou de considérer les PDF comme retirés.
