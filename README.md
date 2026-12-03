# IQRAA — Bibliothèque numérique

**Signature officielle :** La connaissance à portée de page.

IQRAA est conçue comme une bibliothèque numérique islamique : les ouvrages sont vendus individuellement et consultés exclusivement dans un Flipbook en ligne après validation manuelle du paiement.

> **État du projet :** fondations techniques et interface multilingue en cours. Le catalogue commercial, les comptes, les paiements, l'administration et le lecteur protégé ne sont pas encore opérationnels. Ne pas présenter cette version comme une boutique prête à encaisser des paiements.

## Identité

- Marque : **IQRAA** — اقرأ
- Positionnement : bibliothèque numérique islamique, éditoriale, accessible et soignée.
- Palette : vert olive `#6B7043`, vert islamique `#176B50`, or `#C8A45D`, ivoire `#FFFDF7`, encre `#24271F`.
- Langues : français (`fr`), arabe (`ar`), anglais (`en`).
- L'interface arabe utilise `dir="rtl"` ; les langues des livres restent indépendantes de la langue de navigation.

## Règles commerciales retenues

- Un prix individuel par ouvrage ; pas de packs.
- Paiements prévus : Wave et Orange Money, avec vérification manuelle par l'administration.
- Un accès permanent est accordé après confirmation réelle du paiement.
- La lecture client est exclusivement en ligne ; aucun PDF maître ne doit être remis au navigateur.
- Retirer un ouvrage du catalogue ne supprime pas les droits déjà accordés ; une suspension administrative reste possible.

## Architecture cible

- Next.js App Router, React et TypeScript.
- PostgreSQL privé comme source de vérité.
- Authentification serveur et rôles client / administrateur.
- Stockage objet privé pour les PDF maîtres, couvertures privées et pages dérivées.
- Routes de lecture protégées par vérification de session et de droit.
- Déploiement web sur Vercel ; base et stockage fournis séparément.

Le schéma SQL initial est dans `database/migrations`. Il s'agit d'une migration à examiner et appliquer uniquement sur une base privée créée à cet effet ; aucune base de production n'est provisionnée par ce dépôt.

## Démarrage local

Prérequis : Node.js 20.9 ou supérieur.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Scripts disponibles : `npm run check:i18n`, `npm run typecheck`, `npm run lint` et `npm run build`.

Renseigner les véritables variables d'environnement uniquement dans les paramètres locaux ou dans le gestionnaire de secrets de l'hébergeur. Ne jamais les committer.

## Documentation

- [Charte graphique](docs/brand-guidelines.md)
- [Architecture multilingue](docs/i18n-architecture.md)
- [Spécifications fonctionnelles](docs/product-specification.md)
- [Architecture backend](docs/backend-architecture.md)
- [Sécurité et exploitation](docs/security-and-operations.md)
- [Checklist de lancement](docs/launch-checklist.md)
- [Feuille de route](docs/roadmap.md)

## Sécurité des contenus

Les PDF maîtres, preuves de paiement, exports clients, clés API et identifiants marchands ne doivent jamais être placés dans Git. Le fichier `.gitignore` exclut les PDF pour prévenir les ajouts accidentels.

Les anciens PDF retirés de la branche courante peuvent toutefois rester accessibles dans des commits historiques. Leur purge complète nécessite une réécriture coordonnée de l'historique Git ; cette opération n'est pas effectuée automatiquement ici. Voir [SECURITY.md](SECURITY.md).


## Développement sur branche dédiée

La construction complète est en cours sur la branche feat/iqraa-full-platform-flipbook et la PR #3. Elle ajoute progressivement les parcours de compte, catalogue, commande, paiement manuel, administration et lecteur Flipbook protégé. Cette branche n'est pas encore prête pour la production : migrations, variables Supabase, tests réels, sécurité de l'historique Git et déploiement restent à valider.

## Guides complémentaires

- Installation et configuration : docs/deployment-setup.md
- Implémentation Flipbook : docs/flipbook-implementation.md
- Purge des PDF historiques : docs/security-history-purge.md

Les migrations SQL versionnées doivent être appliquées dans l'ordre sur un projet Supabase privé de test. Aucune base de production ni aucun compte marchand n'est provisionné par ce dépôt.
