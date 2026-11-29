# IQRAA — Bibliothèque numérique

**Signature :** La connaissance à portée de page.

IQRAA est une plateforme commerciale de livres numériques islamiques, avec achat individuel et lecture exclusivement en Flipbook en ligne.

## Identité

- Marque : **IQRAA** — اقرأ
- Positionnement : bibliothèque numérique islamique, éditoriale, accessible et soignée.
- Palette sans bleu :
  - Vert olive : `#6B7043`
  - Vert islamique : `#176B50`
  - Or : `#C8A45D`
  - Blanc cassé : `#FFFDF7`
  - Encre : `#24271F`
- Typographies : Manrope (interface), Amiri / Noto Naskh Arabic (arabe).
- Langues de l’interface : français (`fr`), arabe (`ar`), anglais (`en`).

## Fonctionnement commercial

- Chaque livre possède son propre prix et est acheté individuellement.
- Paiements initiaux : Wave et Orange Money, avec vérification manuelle par l’administration.
- Après validation, le client reçoit un droit d’accès permanent dans sa bibliothèque.
- Lecture en ligne uniquement : aucun téléchargement du PDF original n’est proposé.
- Le retrait du catalogue ne supprime pas les droits déjà accordés ; une suspension administrative reste possible.

## Architecture cible

- Application : Next.js + TypeScript.
- Données : PostgreSQL via un service géré.
- Authentification : sessions sécurisées et rôles client / administrateur.
- Fichiers : stockage privé hors dépôt Git, avec contrôle d’accès côté serveur.
- Flipbook : pages rendues/optimisées à partir des sources privées, servies par des routes protégées.
- Déploiement : hébergement compatible avec un usage commercial, base et stockage privés.

## Localisation

Les routes sont préfixées par la langue : `/fr`, `/ar`, `/en`.

L’arabe active `dir="rtl"` et une police arabe dédiée. Les libellés d’interface sont dans des dictionnaires distincts. La langue d’un livre est une propriété de l’ouvrage, indépendante de la langue de navigation.

## Démarrage

Le socle applicatif et la documentation seront ajoutés progressivement. Consulter :

- [Charte graphique](docs/brand-guidelines.md)
- [Architecture multilingue](docs/i18n-architecture.md)
- [Spécifications fonctionnelles](docs/product-specification.md)
- [Feuille de route](docs/roadmap.md)

## Sécurité

Ne jamais committer de secrets, de clés API, de preuves de paiement, ni de PDF protégés. Les variables locales sont définies dans `.env.local`, ignoré par Git. Le fichier `.env.example` ne contient que des noms de variables et des valeurs fictives.
