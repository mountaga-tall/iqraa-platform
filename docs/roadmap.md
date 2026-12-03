# Feuille de route IQRAA

## Phase 0 — Sécurisation préalable
- [ ] Passer le dépôt GitHub en privé et restreindre les accès.
- [ ] Purger les PDF historiques de tous les commits, branches et tags.
- [ ] Contrôler les anciens liens de blobs et demander leur purge si nécessaire.
- [ ] Déplacer les originaux vers un bucket privé et vérifier les droits d'accès.

## Phase 1 — Fondations
- [x] Dépôt GitHub initialisé.
- [x] Nom, signature et première charte sans bleu.
- [x] Architecture des langues FR / AR / EN documentée.
- [x] Routes localisées et premier squelette d'accueil.
- [ ] Logo final vectoriel et déclinaisons.
- [ ] Vérification du contraste et tests RTL.

## Phase 2 — Socle applicatif
- [ ] Schéma PostgreSQL et migrations testés sur une base privée.
- [ ] Authentification, rôles et sessions.
- [ ] Catalogue, catégories et fiches ouvrages multilingues.
- [ ] Compte client et bibliothèque personnelle.
- [ ] Administration des ouvrages et des clients.

## Phase 3 — Paiement et droits
- [ ] Commandes et statuts.
- [ ] Soumission de références Wave / Orange Money.
- [ ] Console de validation manuelle.
- [ ] Attribution idempotente des droits permanents.
- [ ] Notifications client et journal d'audit.

## Phase 4 — Lecteur Flipbook protégé
- [x] Composant de feuilletage, commandes, zoom, plein écran et progression côté interface.
- [ ] Pipeline privé d'import PDF et conversion en images WebP.
- [ ] Routes manifest/pages/progress avec contrôle d'entitlement.
- [ ] Double-page desktop et page simple mobile testées sur appareils réels.
- [ ] Tests arabes, accents français et performances mobile.
- [ ] Tests de refus d'accès pour utilisateurs non authentifiés ou sans droit.

## Phase 5 — Lancement
- [ ] Import et contrôle qualité des 50 ouvrages.
- [ ] Tests fonctionnels, sécurité, accessibilité et charge.
- [ ] Conditions générales et politique de confidentialité.
- [ ] Choix de l'hébergement commercial, base et stockage privés.
- [ ] Domaine personnalisé et mise en production.

Chaque phase doit être livrée avec des tests et une vérification des changements sur GitHub. Aucun secret, PDF maître ou preuve de paiement ne doit être committé.
