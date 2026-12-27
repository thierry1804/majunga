# Constructeur d'accueil, étape 2 : sections libres

Conception : `../specs/2026-12-27-constructeur-accueil-design.md`. Branche `feat-sections-libres` (deux dépôts), test avant le code.
Aucune migration : la mise en page reste du JSON dans `page_layout`.

## Format (format 1, ajouts seulement)
- Section libre : `{id:'s########', type:'free', hidden, columns: Element[1..4][0..20]}` ; 20 sections libres au plus.
- Éléments (`id:'e########'`) : `title{size:large|small,text}`, `text{html}`, `image{file,alt}`, `button{label,link}`,
  `spacer{size:s|m|l}`, `divider`. Textes `{fr,en,it}`, langue vide = français.
- Lien de bouton : vide, `#about|#tours|#shuttle|#booking`, `https:`, `http:`, `mailto:`, `tel:`.

## Étapes
1. Serveur : `LayoutRules` valide et nettoie les sections libres (`tests/layout_http.php`).
2. Règles front : lecture stricte, ajout / copie / suppression / déplacement, colonnes, annulation regroupée
   pendant la frappe (`tests/layout.test.mjs`).
3. Site public : `FreeSection` ; section vide ignorée ; bouton vers une section masquée retiré ; une colonne sur téléphone.
4. Constructeur : ajouter une section, panneau de réglages à droite (colonnes, éléments, textes par langue, image),
   glisser entre colonnes, clic dans l'aperçu pour choisir un élément.
5. Parcours navigateur, captures, relecture indépendante, puis demande avant de pousser.

## Choix
- Fond blanc pour les sections libres ; couleurs et tailles viendront à l'étape 3.
- Réduire le nombre de colonnes reporte les éléments dans la dernière colonne gardée.
- Un élément se glisse entre les colonnes d'une même section, pas d'une section à l'autre.
- Les sections libres se modifient dans le constructeur, pas dans « Modifier le site », et n'ont pas de lien au menu.
