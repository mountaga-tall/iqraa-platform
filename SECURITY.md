# Sécurité — IQRAA

## Règles impératives

- Ne jamais committer de PDF maître, preuve de paiement, donnée client, secret, clé API, mot de passe ou identifiant marchand.
- Conserver les sources PDF et les pages du Flipbook dans un stockage privé, non accessible par URL publique.
- Vérifier côté serveur l'identité du client, son droit d'accès et l'état de suspension avant chaque délivrance de page.
- Ne jamais accorder un accès sur la seule base d'une capture d'écran ou d'un reçu transmis par le client.
- Vérifier les paiements dans le compte marchand Wave ou Orange Money avant approbation.
- Ne jamais demander de PIN, OTP ou code secret de portefeuille au client.

## Nettoyage des anciens PDF

Les fichiers PDF présents dans les premiers commits ont été retirés de l'arbre courant de `main`. Cette suppression ne supprime pas les objets Git des commits historiques : les anciennes URL de fichiers et les clones existants peuvent encore contenir ces documents.

La purge complète nécessite une réécriture d'historique (par exemple avec `git filter-repo`), un force-push coordonné de toutes les références concernées et une vérification de l'accessibilité des anciens objets. Cette opération doit être planifiée avec les personnes qui possèdent des clones ou des forks. Elle n'a pas été exécutée dans cette livraison.

Avant la commercialisation, transférer les originaux vers un stockage privé, puis effectuer la purge historique et vérifier les permissions du dépôt.

## Déploiement

La configuration du projet Vercel, des variables d'environnement, de PostgreSQL et du stockage objet reste à effectuer dans les consoles correspondantes. Aucun secret ne doit être ajouté au dépôt pour faciliter ce déploiement.
