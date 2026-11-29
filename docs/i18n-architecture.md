# Architecture multilingue IQRAA

## Langues

| Code | Langue | Direction | Route |
|---|---|---|---|
| `fr` | Français (défaut) | LTR | `/fr` |
| `ar` | العربية | RTL | `/ar` |
| `en` | English | LTR | `/en` |

Le français est la langue par défaut. La racine `/` redirige vers `/fr`. Les routes localisées sont gérées par le segment dynamique `src/app/[locale]`.

## Source des traductions

- Les dictionnaires sont dans `src/i18n/messages/{fr,ar,en}.json`.
- Les clés doivent être identiques dans les trois fichiers.
- Aucun texte d'interface ne doit être codé en dur dans les composants.
- Les traductions doivent être rédigées naturellement, pas traduites littéralement lorsqu'une formulation locale est préférable.
- Les noms de marque et la signature officielle restent cohérents dans les trois interfaces.

## RTL et typographie arabe

Le layout localisé définit `lang` et `dir` au niveau de l'élément HTML :
- `ar` : `dir="rtl"`
- `fr` et `en` : `dir="ltr"`

Règles CSS :
- Utiliser `margin-inline`, `padding-inline`, `border-inline`, `inset-inline`, `text-align: start/end`.
- Éviter `margin-left/right`, `padding-left/right` et les positions physiques lorsque la mise en page doit être inversée.
- Utiliser Amiri ou Noto Naskh Arabic pour les textes arabes.
- Prévoir les tests de ponctuation, nombres, champs de formulaire, menus et boutons en RTL.
- Les composants contenant des nombres, références de paiement ou codes peuvent définir `dir="ltr"` localement.

## Contenu des livres

La langue d'interface et la langue d'un ouvrage sont deux informations indépendantes. La fiche livre doit posséder un champ de langue propre. Le lecteur ne doit jamais inverser arbitrairement les pages d'un ouvrage parce que l'utilisateur a choisi l'arabe dans l'interface : l'ordre éditorial suit la source du livre.

## SEO

Chaque page localisée devra exposer :
- un titre et une description traduits ;
- un attribut `lang` et une direction cohérents ;
- des URL canoniques et des liens alternatifs `hreflang` ;
- des slugs localisés lorsque cela est utile, en conservant des identifiants stables dans les données.

## Tests de validation

1. Vérifier les trois routes et le sélecteur de langue.
2. Vérifier `html[lang]` et `html[dir]`.
3. Vérifier la navigation, les menus et les formulaires en arabe.
4. Tester le mélange arabe/latin, les numéros, les prix XOF et les références Wave/Orange Money.
5. Vérifier l'affichage mobile et desktop dans les trois langues.
