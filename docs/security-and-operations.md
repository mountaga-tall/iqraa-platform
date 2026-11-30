# IQRAA — sécurité et exploitation

## Avant toute mise en production

- Définir la visibilité du dépôt et limiter les collaborateurs.
- Activer l'authentification multifacteur sur GitHub, l'hébergeur et les consoles des fournisseurs.
- Utiliser des secrets distincts pour prévisualisation et production.
- Ne jamais partager de jeton, mot de passe, clé de stockage ou clé marchand dans une conversation ou un commit.
- Configurer les sauvegardes PostgreSQL automatiques et tester une restauration.
- Activer la journalisation des actions administratives.
- Limiter les comptes administrateurs au strict nécessaire.
- Définir les durées de conservation des données personnelles et des preuves de paiement.
- Publier la politique de confidentialité, les conditions de vente, la politique de remboursement et les coordonnées de support.
- Faire vérifier les obligations légales locales et les conditions marchandes Wave / Orange Money.

## Sécurité applicative

- Validation serveur de toutes les entrées ; contrôle d'accès refusé par défaut.
- Cookies de session HttpOnly, Secure en production, SameSite approprié.
- Protection CSRF pour les mutations utilisant une session cookie.
- Limitation de débit sur connexion, récupération de compte et soumission de paiement.
- Vérification des fichiers envoyés (taille, type réel, antivirus si disponible) ; stockage privé.
- Ne pas journaliser les mots de passe, jetons, données de paiement sensibles ou URL signées.
- Prévoir une politique CSP, des en-têtes de sécurité et une journalisation sans données excessives.

## Paiements

Au lancement, la validation est manuelle. Un reçu ou une capture d'écran fournie par le client ne constitue pas une confirmation de paiement. La référence doit être vérifiée dans le compte marchand avant toute approbation.

Ne pas collecter de PIN, OTP, code secret ou identifiant de portefeuille du client. Les remboursements et litiges doivent être gérés via les canaux marchands officiels.

## Protection des contenus

Le stockage privé, les contrôles d'accès et les pages dérivées réduisent la diffusion non autorisée. Ils ne peuvent empêcher totalement les captures d'écran, photographies ou copies par un lecteur autorisé.

Les PDF maîtres ne doivent pas être stockés dans Git. Les PDF historiques retirés de `main` peuvent encore être accessibles depuis les anciens commits tant que l'historique n'est pas purgé ; voir [SECURITY.md](../SECURITY.md).
