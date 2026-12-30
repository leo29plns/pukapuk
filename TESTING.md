# Contrôles manuels

Les commandes des tests automatisés sont dans le [README](README.md#vérifications). Ils ne remplacent pas ces contrôles, à faire sur de vrais appareils.

WebKit sous Linux se fige ou se ferme parfois. Un test WebKit qui échoue est donc relancé une fois, et le rapport le signale alors comme « flaky ». S’il échoue deux fois, la CI échoue.

### Safari iOS et Chrome Android

- [ ] Ouvrir un album, une photo et une vidéo sur un écran étroit sans débordement.
- [ ] Depuis un vrai iPhone, créer un album puis ajouter un HEIC et un MOV depuis la photothèque ; vérifier la progression par fichier, les états de conversion et les tuiles prêtes.
- [ ] Annuler un envoi, réessayer un échec, choisir une couverture, retirer plusieurs médias et supprimer un album après confirmation.
- [ ] Répéter la création, le renommage et l’upload multiple avec JavaScript désactivé ; vérifier le retour sur l’album.
- [ ] Dans le viewer, balayer horizontalement et vérifier les médias précédent/suivant ainsi que le défilement vertical.
- [ ] Écrire une légende sous une photo avec le clavier de l’iPhone : le champ reste visible, le texte est gardé en quittant le champ puis en revenant en arrière.
- [ ] Dans les reels, balayer verticalement et vérifier l’alignement et l’URL.
- [ ] Vérifier qu’une seule vidéo visible est lue, que le démarrage est silencieux et que le son fonctionne après un geste utilisateur.
- [ ] Déplacer la progression, mettre en pause puis reprendre la lecture ; dans le viewer, ouvrir une vidéo en plein écran.
- [ ] Vérifier les `safe-area-inset-*`, la barre de navigation basse et les contrôles en portrait et paysage.
- [ ] Ouvrir un favori depuis `/favourites`, balayer : seuls les favoris défilent.
- [ ] Ajouter le site à l’écran d’accueil et vérifier l’icône, le plein écran et la couleur des barres.
- [ ] Ajouter et retirer un favori puis recharger pour confirmer sa persistance propre au compte.
- [ ] Télécharger une photo depuis la visionneuse, puis plusieurs depuis la sélection ; ouvrir la photo et le zip sur l’appareil.
- [ ] Télécharger les QR SVG et PNG et vérifier leur ouverture sur l’appareil.

### Navigation clavier

- [ ] Parcourir les liens et boutons avec Tab et Maj+Tab ; vérifier un focus visible et un ordre cohérent avec l’affichage.
- [ ] Dans le viewer, utiliser Flèche gauche, Flèche droite et Échap.
- [ ] Dans les reels, utiliser Flèche haut, Flèche bas, Espace et Échap.
- [ ] Dans les dialogues, vérifier le piège de focus natif, Échap et le retour du focus après fermeture.
- [ ] Modifier la progression des reels au clavier sans voler le focus des flèches de navigation.

### Lecteur d’écran

- [ ] Avec VoiceOver, TalkBack ou NVDA, vérifier les titres, listes, liens et libellés, en français puis en anglais.
- [ ] Vérifier que le favori est annoncé avec `aria-pressed` et que les messages `aria-live` annoncent les ajouts, retraits et erreurs.
- [ ] Vérifier les noms accessibles des boutons Son, Favori, Informations, QR code et Fermer, ainsi que la progression textuelle.
- [ ] Vérifier que les vidéos inactives ne sont pas annoncées comme en lecture et que les icônes décoratives sont ignorées.

### Zoom et contrastes

- [ ] À 200 % sur mobile et desktop, vérifier l’absence de défilement horizontal et l’accès à tous les contrôles.
- [ ] Agrandir le texte et vérifier que les actions des reels et les dialogues ne se chevauchent pas.
- [ ] Contrôler les contrastes du texte, des focus, des boutons sur vidéo et des favoris avec un outil WCAG 2.2 AA.
- [ ] Avec `prefers-reduced-motion: reduce`, vérifier la suppression des animations et défilements fluides.

### Scan réel des QR codes

- [ ] Scanner le QR d’un album depuis un téléphone non connecté ; vérifier la connexion puis le retour à cet album.
- [ ] Recommencer avec les QR d’une photo et d’une vidéo en mode reels.
- [ ] Scanner les versions SVG et PNG téléchargées, y compris après impression, et vérifier l’URL affichée.
- [ ] Vérifier qu’une session existante ouvre directement la cible sans créer de partage public.
