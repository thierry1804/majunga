# Un seul écran : « Modifier le site »

## Intention
Fusionner « Composer l'accueil » et « Modifier le site », avec une seule règle : tout changement va dans un brouillon, « Publier » le met en ligne.

## Objectifs
- Une entrée de menu, « Modifier le site », sur ordinateur et sur téléphone.
- Disposition, textes (FR/EN/IT), coordonnées, photos et pages légales partagent le même brouillon.
- Relire avant de publier, annuler, abandonner le brouillon, revenir à une version précédente.

## Hors périmètre
- Circuits, horaires de navette, réservations et paramètres : ce sont des données, leurs écrans gardent l'effet immédiat.
- Déplacer ou masquer des sections depuis un téléphone.

## À éviter
- Un texte mis en ligne sans que « Publier » ait été touché.
- Perdre les textes et photos déjà personnalisés au moment de la mise à jour.

## Approches envisagées
1. Un écran, deux règles (textes immédiats) : rapide, mais trompeur. Écarté par le demandeur.
2. **Un écran, une règle.** Choisi.

Pour ranger le brouillon des textes :
- **dans la ligne de brouillon de `page_layout`** (choisi) : aucune migration, les versions contiennent page et textes ;
- dans une colonne à part de `site_content` : migration à passer à la main, et deux historiques à accorder.

## Conception

### Écran
- **Ordinateur** : sections à gauche, page au centre, réglages à droite. Un clic sur un texte ou une photo de la page ouvre sa saisie. « Tous les textes » reste accessible.
- **Téléphone** : la page en brouillon, on touche un texte ou une photo, comme aujourd'hui. La barre du bas gagne l'état du brouillon et « Publier ».
- « Composer l'accueil » disparaît ; son adresse renvoie vers le nouvel écran.

### Publication
- « Publier » affiche d'abord ce qui va changer (textes, photos, disposition), y compris les changements des collègues, puis met tout en ligne d'un coup.
- Publication refusée si le brouillon a changé depuis l'affichage de cette liste.
- « Abandonner le brouillon » revient à ce qui est en ligne, après confirmation.
- Les 20 versions gardées contiennent la disposition et les textes. Les versions antérieures à la mise à jour ne restaurent que la disposition.
- « Page d'origine » devient « Disposition d'origine » et ne touche pas aux textes ; un texte se remet d'origine depuis sa saisie.

### À plusieurs
- Deux personnes qui changent des textes différents ne se gênent pas. Sur le même texte, le dernier enregistrement l'emporte, comme aujourd'hui.
- La disposition modifiée entre-temps : enregistrement refusé avec un message, comme aujourd'hui.

### Mise à jour sans perte
- Le premier brouillon part des textes et photos en ligne. Le site public ne change pas tant que rien n'est publié.
- Un écran resté ouvert avec l'ancienne version ne peut plus rien mettre en ligne : on lui demande de recharger.
- Aucun SQL à passer.

## Laissé à la réalisation
Format du brouillon, découpage des fichiers, présentation de la liste des changements.
