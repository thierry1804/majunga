# Admin réorganisé autour du quotidien, pensé pour le téléphone

## Intention
L'équipe travaille surtout au téléphone. En ouvrant l'admin, elle doit voir ce qui attend une réponse
et ce qui part aujourd'hui, et agir d'une main.

## Objectifs et limites
- Traiter une réservation en attente en un toucher depuis l'accueil.
- Sur un écran de 390 px, la première réservation est visible sans faire défiler.
- Aucune fonction actuelle ne disparaît. L'ordinateur reste pleinement utilisable.
- Hors champ : nouvelles fonctions côté serveur, e-mails aux clients, mode sombre, mode hors ligne,
  refonte du site public.

## Approches
- A. Retoucher écran par écran : rapide, mais l'accueil reste un tableau de chiffres.
- B. Réorganiser autour du quotidien (retenue par l'équipe).

## Navigation
- Téléphone : barre en bas « Aujourd'hui · Réservations · Navettes · Plus ». « Plus » ouvre un panneau :
  Circuits, Utilisateurs, Paramètres, Retour au site, Déconnexion. Une seule barre d'en-tête (titre).
- Ordinateur (à partir de 1024 px) : barre latérale avec les mêmes noms.

## Aujourd'hui (remplace le tableau de bord)
    Aujourd'hui, 27 décembre
    À traiter (3)
      Hery Rakoto · 2 pers.
      Cirque Rouge · ven. 29 déc.      45 000 €
      [ Confirmer ]  [ Détails ]
    Départs du jour
      06:00  Aéroport → Centre    5 / 14
      Cirque Rouge : 2 réservations, 5 pers.
    Demain (même présentation)
    Ce mois : 7 réservations · 720 000 €
- À traiter : toutes les réservations en attente, date prévue la plus proche d'abord ; une date passée
  est signalée. Vide : « Rien à traiter ».
- Départs : navettes actives (places prises / capacité) et circuits réservés à cette date, hors annulées.
- La ligne « Ce mois » compte les réservations créées dans le mois ; le montant, les confirmées.

## Réservations
- Filtres en onglets : En attente, Confirmées, Annulées, Toutes. Recherche conservée.
- Ligne : nom du client en premier et en foncé, puis service, date, personnes, prix, statut.
- Les quatre cartes de chiffres disparaissent ; le nombre est dans l'onglet.

## Détail d'une réservation
Panneau qui monte du bas (fenêtre latérale sur ordinateur), fermé en le tirant vers le bas, par la croix
ou la touche Échap. Contient : Appeler, WhatsApp, E-mail (selon les coordonnées), Confirmer, Annuler.

## Confirmer et annuler
- Effet immédiat à l'écran, puis message « Réservation confirmée · Défaire » pendant 6 secondes.
- En cas d'échec du serveur : l'état précédent revient, avec le motif.
- Rappel affiché : « Le client n'est pas prévenu automatiquement », à côté du bouton WhatsApp.
- Éditeur (non admin) : boutons masqués, les droits du serveur ne changent pas.

## Autres écrans
- Navettes, Circuits : actions libellées, cibles d'au moins 44 px, « Supprimer » séparé de « Modifier ».
- Utilisateurs : rôles en clair (Admin, Éditeur, Utilisateur), champs libellés, « Promouvoir admin »
  absent pour un admin.
- Paramètres : libellés en français pour les clés connues, « Activé / Désactivé » au lieu de true / false.
- Suppressions définitives : une confirmation dans la page, à la place de window.confirm.

## Ressenti (apple-design, dans les règles de DESIGN.md)
- Réaction dès que le doigt touche (réduction légère du bouton), sans délai.
- Panneau et messages : mouvement sans rebond, interruptible, qui suit le doigt.
- prefers-reduced-motion : fondus à la place des glissements.
- Mêmes couleurs et police DM Sans, texte plus lisible en plein soleil (pas de gris clair pour l'essentiel).
- Pas de flou ni de verre.

## Contraintes
React, Tailwind, lucide-react déjà présents ; aucune nouvelle dépendance. Textes en français.

## Vérification
Tri et regroupement (à traiter, départs) testés. Captures à 390 px et 1440 px avec une fausse API.
Détecteur Impeccable sur les fichiers modifiés. Essai sur un vrai téléphone par l'équipe.

## Laissé à la réalisation
Découpage en composants, espacements, durées d'animation, contenu exact des messages secondaires.
