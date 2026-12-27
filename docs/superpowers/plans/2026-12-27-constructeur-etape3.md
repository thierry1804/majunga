# Constructeur d'accueil, étape 3 : réglages de style

Conception : `../specs/2026-12-27-constructeur-accueil-design.md`. Branche `feat-styles` (deux dépôts), test avant le code. Aucune migration.

## Format (`style` facultatif, clés vides omises)
| Cible | Clés |
|---|---|
| Accueil | `hide` |
| Réservation | `bg`, `space` |
| Autres blocs | `bg`, `space`, `hide` |
| Section libre | `bg`, `color`, `image`, `space`, `hide` |
| Titre | `color`, `font`, `align` (taille : `size` = xl, large, small) |
| Texte | `color`, `font`, `align`, `size` = s, l |
| Image | `align`, `size` = s, m |
| Bouton | `color`, `align`, `size` = l |

Couleurs `#rrggbb` ; `space` = none, s, l, xl ; `hide` = phone, desktop ; `font` = display, sans.

## Choix
- Blocs existants : pas de couleur de texte ni de police (leurs cartes deviendraient illisibles). Alerte de contraste sur le fond.
- Image de fond : voile sombre ou clair selon la couleur du texte (blanc par défaut).
- Pas de vague à côté d'une section à fond image ou masquée sur un appareil.
- Une section masquée sur un appareil perd ses liens et boutons sur cet appareil.
