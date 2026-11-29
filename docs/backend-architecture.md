# IQRAA — architecture backend et flux métier

## Architecture cible

- **Web** : Next.js App Router, TypeScript, routes /fr, /ar et /en.
- **Données** : PostgreSQL privé, migration SQL versionnée dans `database/migrations`.
- **Identité** : sessions sécurisées côté serveur, mots de passe hachés avec un algorithme dédié (Argon2id recommandé), rôles CUSTOMER et ADMIN.
- **Fichiers** : stockage objet privé compatible S3 ; clés d'objets seulement dans PostgreSQL.
- **Paiement** : Wave et Orange Money en mode instructions marchandes + vérification humaine au lancement.
- **Lecture** : pages dérivées et optimisées, servies par une route qui vérifie l'identité, le droit d'accès et l'état de suspension.
- **Déploiement** : Vercel pour le web ; base et stockage dans des services privés séparés.

## Modèle de données

La migration initiale crée les utilisateurs, catégories, livres, traductions, commandes, lignes de commande, soumissions de paiement, droits de bibliothèque, progression de lecture et journaux d'administration.

Le titre et la description traduits d'un ouvrage sont stockés séparément de la langue de l'interface. La langue originale est conservée sur l'ouvrage.

## Cycle de vente

1. Le serveur relit le prix courant des ouvrages et crée une commande avec un instantané du prix et du titre.
2. Le client paie directement le marchand selon les instructions affichées.
3. Le client soumet une référence de transaction ; une preuve peut être jointe au stockage privé.
4. La commande passe en revue. La preuve téléversée ne déclenche jamais automatiquement une validation.
5. Un administrateur vérifie le paiement dans le tableau marchand, puis approuve ou rejette la soumission.
6. L'approbation doit être une transaction PostgreSQL atomique : marquer le paiement approuvé, passer la commande à PAID et créer les droits manquants.
7. Chaque action administrative est inscrite dans `admin_audit_logs`.

Les opérations d'approbation doivent être idempotentes : une double validation ne doit pas créer de doublon ni de second crédit.

## Protection du lecteur

- Aucun endpoint ne retourne la clé de stockage source à un navigateur.
- Aucun PDF maître n'est exposé publiquement.
- Les routes de page vérifient à chaque requête la session, le droit actif et l'absence de suspension.
- Les URL signées éventuelles sont courtes, limitées à un objet et non réutilisables comme lien de bibliothèque permanent.
- Le filigrane est un moyen de dissuasion, pas une garantie anti-copie.
- Ne jamais promettre une protection absolue contre captures d'écran, photographie ou extraction côté client.

## Règles monétaires

Les montants sont des entiers XOF. Le total de commande est calculé côté serveur à partir des prix présents en base ; les montants fournis par le navigateur sont ignorés. Les lignes de commande conservent un instantané du titre et du prix.

## Environnements

Séparer strictement développement, prévisualisation et production. Ne jamais utiliser de vraies données clients ou de vraies preuves de paiement dans les environnements de prévisualisation.
