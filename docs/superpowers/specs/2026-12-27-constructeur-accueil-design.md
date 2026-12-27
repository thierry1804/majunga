# Constructeur de la page d'accueil

## Intention
Composer la page d'accueil comme avec Elementor : glisser des sections, des colonnes et des éléments, régler leur apparence, sans développeur.

## Objectifs
- Réordonner, masquer, ajouter, dupliquer et supprimer des sections ; des colonnes et des éléments à l'intérieur.
- Travailler en brouillon, publier quand c'est prêt, revenir à une version précédente.
- Partir de la page actuelle : rien ne change pour les visiteurs avant une première publication.

## Hors périmètre
- Nouvelles pages (accueil seulement).
- Pop-ups, constructeur de formulaires, animations à la carte, placement libre au pixel.
- Démonter l'intérieur des sections existantes.

## À éviter à tout prix
- Une mise en page cassée sur téléphone.
- Une réservation qui ne fonctionne plus.
- Un site public vide parce que le serveur ne répond pas.

## Approches envisagées
1. Puck (éditeur React existant, MIT) : rapide, mais impose son interface et sa logique.
2. GrapesJS (BSD) : réglages de style riches, mais travaille sur du HTML ; les blocs vivants s'intègrent mal.
3. **Sur mesure avec dnd-kit** : le plus long, mais exactement ce qui est voulu. **Choisi.**

## Conception

### Structure
Page = pile de sections. Une section est :
- un **bloc existant** (accueil, arguments, à propos, circuits, navette, réservation), déplaçable et stylable ;
- ou une **section libre** : 1 à 4 colonnes contenant des éléments : titre, texte mis en forme, image, bouton, espace, séparateur.

Menu et pied de page restent fixes. Les textes et photos ont une version française, anglaise et italienne ; une langue vide affiche le français.

### Écran
Ordinateur (1024 px et plus) : liste des éléments à gauche, page au centre, réglages à droite ; en haut Annuler, Rétablir, Aperçu téléphone, Publier. Sur téléphone, l'édition actuelle des textes et photos reste telle quelle.
Tout déplacement est aussi possible au clavier et par des boutons Monter / Descendre.

### Réglages
Couleur du texte et du fond (palette du site d'abord, puis couleur libre), image de fond, police (les deux du site), taille et marges par paliers, alignement, masquer sur téléphone ou sur ordinateur.

### Brouillon et publication
- Le brouillon s'enregistre seul. « Publier » le met en ligne.
- Les 20 dernières versions publiées sont conservées et restaurables, ainsi que la page d'origine.
- Si un collègue a modifié le brouillon entre-temps, l'enregistrement est refusé avec un message.

### Données et serveur
- Mise en page en JSON (table `page_layout`), avec un numéro de format.
- Lecture publique de la version publiée ; brouillon, publication et versions réservés aux éditeurs et admins.
- Le serveur refuse toute structure inconnue, nettoie les textes, n'accepte que des couleurs et des adresses valides.
- Une migration SQL à passer à la main en production.

### Site public
Sans publication, ou si le serveur ne répond pas : la page actuelle. La dernière version publiée est gardée sur l'appareil. L'outil de construction n'est téléchargé que par les éditeurs.

## Mes choix, à vérifier
1. Les textes et photos des **blocs existants** restent publiés immédiatement, comme aujourd'hui. Seules la mise en page et les sections libres passent par le brouillon.
2. La **réservation** se déplace mais ne se masque pas : les boutons « Réserver » y mènent. Le réglage existant permet déjà de la désactiver.
3. Une section masquée fait disparaître son lien du menu et les boutons qui y mènent.
4. Les vagues décoratives entre sections ne s'affichent que là où les couleurs voisines correspondent encore.
5. L'aperçu téléphone est une fenêtre de lecture ; on ne déplace rien dedans.
6. Tailles et marges par paliers plutôt qu'en pixels, pour garder un rendu correct partout.

## Étapes, chacune utilisable
1. Sections : déplacer, masquer, brouillon, publication, versions.
2. Sections libres : colonnes et éléments.
3. Réglages de style.

## Laissé à la réalisation
Découpage des fichiers, format exact du JSON, apparence des panneaux (dans le style de l'admin actuel).
