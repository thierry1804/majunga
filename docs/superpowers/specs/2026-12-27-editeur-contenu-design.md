# Éditeur de contenu du site public

## But
L'équipe change elle-même les textes, les coordonnées, les photos et les pages légales du site,
en les touchant là où ils s'affichent, sans passer par un développeur. Inspiré des écrans
« Pages légales » et « Coordonnées » de duosite, avec l'édition sur la page en plus.

## Qui
Éditeurs et admins (les éditeurs peuvent tout faire sauf paramètres et utilisateurs).

## Approches envisagées
- A. Formulaires comme duosite : simple, textes de l'accueil figés.
- B. A plus les textes de l'accueil, dans des formulaires.
- C. Modification directement sur la page : plus agréable, plus long à construire.
Choix du demandeur : C avec le contenu de B, plus les images.

## Ce qui devient modifiable
- Textes : bandeau principal, « À propos » (dont l'année 2015), les quatre arguments de confiance,
  pied de page. En français, anglais, italien.
- Coordonnées : téléphone, e-mail, WhatsApp, adresse (une seule saisie, reprise partout).
- Photos : accueil, « À propos » grande et petite (les trois seules photos fixes du site).
- Deux pages nouvelles : /conditions et /confidentialite (titre et texte enrichi). Les liens du pied
  de page, aujourd'hui vides, y mènent.

Hors champ : libellés des formulaires et boutons de réservation, circuits et navettes (ils ont leurs
écrans), ajout ou déplacement de sections, couleurs, nouveaux emplacements de photo, brouillons et
historique.

## Comment on s'en sert
- Menu de l'admin (sous « Plus » sur téléphone) : « Modifier le site ». Route /admin/contenu.
- Le site s'affiche tel qu'il est, avec une barre « Vous modifiez le site · Terminer » et un choix
  FR / EN / IT. Chaque élément modifiable est entouré. Les liens et boutons du site n'agissent pas.
- Toucher un texte ouvre le panneau glissant de l'admin avec les trois langues. (Choix de
  conception : pas de frappe directement dans la page, trop fragile au clavier du téléphone.)
- Toucher une photo : aperçu, « Remplacer », « Remettre la photo d'origine ». 10 Mo maximum.
- « Enregistrer » publie tout de suite. « Remettre le texte d'origine » annule la personnalisation.
- Un champ anglais ou italien jamais modifié garde sa traduction actuelle. Si le français a changé
  et pas la traduction, le panneau le signale.
- Pages légales : même mode, avec un éditeur (titres, gras, italique, listes, liens).

## Construction
### Serveur (majunga-bo)
- Table `site_content` : clé, langue (`fr`, `en`, `it`, ou `*` pour ce qui n'a pas de langue), valeur.
- `GET /api/public/content` : tout le contenu personnalisé, sans authentification.
- `PUT /api/content/{clé}` et `DELETE /api/content/{clé}` : ROLE_EDITOR. Seules les clés connues sont
  acceptées, les longueurs sont limitées.
- Le HTML des pages légales est nettoyé sur le serveur (liste de balises autorisées).
- Aucun droit sur les paramètres n'est élargi.
- Migration à exécuter à la main en production (le déploiement ne les lance pas) : fournir la
  commande et le SQL équivalent pour phpMyAdmin.

### Front (majunga)
- Au chargement, le contenu personnalisé se superpose aux fichiers de traduction ; les composants
  continuent d'utiliser `t()`. Dernière version gardée sur l'appareil pour éviter de voir
  l'ancien texte clignoter. Serveur muet : le site s'affiche avec ses textes d'origine.
- Un composant « modifiable » ne fait rien sur le site public et ajoute le contour en mode édition.
- Photos : contenu personnalisé, sinon l'ancien réglage `hero_image` / `about_image_*`, sinon
  l'illustration. Le bloc « Photos du site » des Paramètres est retiré.
- Nouvelle dépendance : un éditeur de texte enrichi (TipTap), chargé seulement en mode édition.

## Livraisons
1. Textes et coordonnées modifiables sur la page.
2. Photos.
3. Pages légales.
Chacune est déployable seule.

## Textes légaux
Fournis par le demandeur. Tant qu'une page est vide, son lien reste masqué. Rien n'est repris de
duosite, dont les conditions concernent une autre société.

## Vérifications
Tests des droits sur le serveur (éditeur oui, simple compte et anonyme non), nettoyage du HTML,
superposition des textes et replis sur le front, captures à 390 px et 1440 px.
