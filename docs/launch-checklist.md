# IQRAA — checklist de lancement

## Infrastructure
- [ ] Dépôt GitHub privé ; accès limités et MFA activée.
- [ ] Projet Vercel relié à la branche de production.
- [ ] Domaine officiel acheté et DNS vérifiés.
- [ ] PostgreSQL de production provisionné, privé et sauvegardé.
- [ ] Stockage objet privé provisionné avec politique CORS minimale.
- [ ] Variables d'environnement ajoutées séparément à Preview et Production.

## Produit
- [ ] Catalogue réel et traductions FR / AR / EN validés.
- [ ] Pages légales et coordonnées de support publiées.
- [ ] Inscription, connexion, récupération de compte testées.
- [ ] Parcours client et bibliothèque testés sur mobile et desktop.
- [ ] Interface arabe vérifiée en RTL.

## Paiement
- [ ] Comptes marchands Wave et Orange Money actifs.
- [ ] Instructions et numéros marchands vérifiés par leur titulaire.
- [ ] Procédure de rapprochement et validation manuelle documentée.
- [ ] Aucun accès de lecture accordé avant confirmation réelle du paiement.
- [ ] Scénarios de doublon, rejet, remboursement et litige testés.

## Contenu et conformité
- [ ] Autorisation de diffusion vérifiée pour chaque ouvrage.
- [ ] Fichiers maîtres déposés uniquement dans le stockage privé.
- [ ] Lecteur et contrôle d'accès testés avec comptes autorisés et non autorisés.
- [ ] Politique de confidentialité, conditions de vente et politique de remboursement validées.
- [ ] Sauvegarde et restauration testées.
- [ ] Surveillance des erreurs et procédure d'incident définies.

## Go-live
- [ ] Tests automatisés verts.
- [ ] Validation de la prévisualisation.
- [ ] Approbation explicite de la mise en production.
