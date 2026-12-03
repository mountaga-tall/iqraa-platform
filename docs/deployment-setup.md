# IQRAA — installation et configuration des environnements

## 1. Sécuriser GitHub avant les contenus

Le dépôt doit être Private avant tout nouvel import d'ouvrage. Les PDF déjà committés doivent être purgés de l'historique avec docs/security-history-purge.md. Ne pas considérer le seul .gitignore comme une purge.

## 2. Créer le projet Supabase

1. Créer un projet Supabase distinct pour le développement et un autre pour la production.
2. Dans le SQL Editor, exécuter les migrations dans l'ordre :
   - database/migrations/0001_initial_schema.sql
   - database/migrations/0002_supabase_auth_and_rls.sql
   - database/migrations/0003_order_payment_transactions.sql
   - database/migrations/0004_private_storage_bucket.sql
3. Vérifier que le bucket iqraa-books-private existe et que public = false.
4. Dans Authentication > URL Configuration, définir l'URL du site et autoriser le callback /auth/callback.
5. Activer la confirmation d'adresse e-mail et configurer un fournisseur SMTP fiable avant l'ouverture publique.

## 3. Variables d'environnement

Dans Vercel > Project > Settings > Environment Variables, renseigner pour chaque environnement :
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY — secret serveur uniquement, jamais préfixé NEXT_PUBLIC_
- SUPABASE_BOOKS_BUCKET=iqraa-books-private
- WAVE_MERCHANT_LABEL
- ORANGE_MONEY_MERCHANT_LABEL
- NEXT_PUBLIC_APP_URL

Ne jamais coller ces valeurs dans GitHub, dans le code ou dans une conversation. Utiliser des valeurs distinctes entre Preview et Production.

## 4. Créer le premier administrateur

1. S'inscrire via /fr/register avec l'adresse contrôlée par le propriétaire.
2. Confirmer l'adresse e-mail.
3. Dans le SQL Editor Supabase, vérifier l'utilisateur dans public.users.
4. Promouvoir uniquement ce compte en administrateur :

    UPDATE public.users
    SET role = 'ADMIN'
    WHERE lower(email) = lower('ADRESSE_EMAIL_ADMIN');

Remplacer ADRESSE_EMAIL_ADMIN par l'adresse exacte du compte. Ne jamais ajouter de formulaire public de changement de rôle.

## 5. Importer un ouvrage et activer son Flipbook

1. Ouvrir /fr/admin avec le compte administrateur.
2. Créer la fiche : slug, auteur, titre français, description, langue originale et prix en FCFA.
3. Sur le brouillon, choisir le PDF maître (50 Mo maximum, 400 pages maximum).
4. Le navigateur convertit chaque page en WebP puis l'envoie au serveur ; le PDF original est stocké dans le bucket privé.
5. Vérifier les pages et les métadonnées, puis cliquer sur Publier.
6. L'ouvrage apparaît au catalogue. Le client achète à l'unité, soumet la référence Wave ou Orange Money et attend la vérification manuelle.
7. L'administrateur vérifie la transaction dans le compte marchand avant d'approuver. L'approbation crée le droit de bibliothèque ; le lecteur /fr/read/:bookId vérifie ce droit à chaque requête.

## 6. Points d'exploitation à finaliser

- Configurer les vraies coordonnées marchandes et instructions de paiement dans les paramètres serveur.
- Ajouter une politique de confidentialité, des CGV, une politique de remboursement et les informations de support.
- Configurer les notifications e-mail.
- Tester le lecteur sur iPhone, Android, tablette et ordinateur, notamment les pages arabes.
- Configurer sauvegardes, restauration et surveillance.
- Faire une revue de sécurité indépendante avant d'accepter de vrais paiements.

Le Flipbook ne rend pas impossible la capture d'écran ou la photographie par un lecteur autorisé. Le PDF maître ne doit jamais être retourné au navigateur.
