# IQRAA — Charte graphique

**Nom :** IQRAA (اقرأ)  
**Signature :** La connaissance à portée de page.  
**Positionnement :** bibliothèque numérique islamique, contemporaine, éditoriale et accessible.

## Direction artistique

La marque s'inspire de la transmission du savoir, des bibliothèques et de l'art géométrique islamique. Le rendu doit être premium, chaleureux, serein et lisible. Éviter les clichés décoratifs et les ornements trop chargés.

**Règle impérative : aucun bleu dans l'identité visuelle.** Le système repose sur les verts, l'or et les blancs chauds.

## Palette officielle

| Rôle | Couleur | Hex |
|---|---|---|
| Vert olive | Couleur identitaire principale | `#6B7043` |
| Vert islamique | Actions, navigation et éléments forts | `#176B50` |
| Or | Accents, filets, pictogrammes et détails premium | `#C8A45D` |
| Blanc ivoire | Fonds principaux | `#FFFDF7` |
| Blanc pur | Cartes et surfaces | `#FFFFFF` |
| Encre | Texte courant | `#24271F` |
| Texte secondaire | Métadonnées | `#6F7167` |

### Règles d'utilisation

- Fond principal : blanc ivoire.
- En-tête et surfaces de lecture : blanc.
- Boutons principaux : vert islamique avec texte blanc.
- Éléments de marque, étiquettes et petits détails : vert olive.
- Or réservé aux accents et aux détails ; ne pas l'utiliser pour de longs paragraphes.
- Texte courant : encre foncée pour conserver un contraste élevé.
- Ne pas introduire de dégradés bleus, de cyan ou de bleu marine.

## Typographies

- Interface latine : **Manrope**, avec une pile système de secours.
- Arabe : **Amiri** ou **Noto Naskh Arabic**, avec une police système arabe de secours.
- Les polices de production seront intégrées localement avec leurs licences et leurs fichiers de licence dans le projet.

## Logo

Le système de logo doit comprendre :
1. Logo principal : calligraphie « اقرأ » + logotype IQRAA.
2. Variante horizontale pour l'en-tête.
3. Variante monochrome vert islamique.
4. Variante blanche pour les fonds verts.
5. Icône seule pour favicon et icône d'application.

Le symbole de livre ouvert peut accompagner la calligraphie, sans concurrencer le mot-symbole. Préserver des marges de sécurité et ne pas déformer la calligraphie.

## Photographie et illustrations

Privilégier les couvertures de livres, textures papier, bibliothèques, détails de reliure et motifs géométriques islamiques subtils. Les visuels de livres doivent correspondre aux ouvrages réellement proposés.

## Interface et accessibilité

- Utiliser les variables CSS de `src/app/globals.css` comme source unique des couleurs.
- Utiliser des propriétés CSS logiques (`margin-inline`, `padding-inline`, `inset-inline`) pour l'interface RTL.
- Garder un contraste lisible pour le texte et les contrôles.
- Le sens de lecture de l'interface suit la langue sélectionnée ; le sens des pages d'un livre suit le document original.
