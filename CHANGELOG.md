# pukapuk

## 0.6.0

### Minor Changes

- 9596ccc: Une lumière parcourt la place des photos, des couvertures, des vidéos et des cartes pendant leur chargement.
- 0f731d8: La page de connexion est scindée : le formulaire d’un côté, un vitrail de Provins de l’autre sur grand écran, qui passe à la nuit en mode sombre.
- 06a0e26: Le site est traduit en anglais britannique. Il suit la langue préférée du navigateur, ou celle choisie dans le menu du compte. Les adresses `/favoris`, `/compte`, `/utilisateurs` et `/carte` passent en anglais, et les anciennes ne fonctionnent plus. Celles des albums, des photos et des vidéos ne changent pas : les QR codes déjà créés restent valables.

### Patch Changes

- 7f02d7a: Les couleurs du site sont écrites en `oklch`. Elles restent les mêmes ; les dégradés sont un peu plus réguliers.
- 4b2ee9b: Les champs de saisie sont plus compacts, et arrondis comme les boutons, qui ne prennent plus toute la largeur des formulaires.

## 0.5.0

### Minor Changes

- 0a9587c: La couverture d’un album se choisit en regardant la photo, dans le menu « … » de la visionneuse, et plus dans la barre de sélection
- 0a9587c: Les photos et vidéos se téléchargent dans leur qualité d’origine : une à une dans la visionneuse, ou plusieurs à la fois, en zip, depuis la sélection d’un album
- 4f5026d: La clé du bucket se donne avec `S3_ACCESS_KEY_ID` et `S3_SECRET_ACCESS_KEY`, quel que soit le service. À renommer avant la mise à jour : `AWS_ACCESS_KEY_ID` et `AWS_SECRET_ACCESS_KEY` ne sont plus lues

### Patch Changes

- 7e022bb: L’icône des pages vides a la même épaisseur partout
- eacc86e: La bande de vignettes et les boutons de la visionneuse restent au-dessus de la photo pendant l’ouverture et la fermeture. Au retour après avoir fait défiler beaucoup de photos, l’album s’ouvre directement sur la dernière photo vue, au lieu de se déplacer pendant l’animation

## 0.4.0

### Minor Changes

- 059868c: Un administrateur gère les comptes dans « Utilisateurs » : il en voit la liste, en crée, en supprime et change leur mot de passe. Pour en nommer un, lancer `puka user:admin <nom>` dans le conteneur
- 11ed0d0: Toutes les commandes d’administration se lancent avec `puka <commande>` dans le conteneur, et remplacent les anciens chemins `node apps/api/dist/…cli.js`. La nouvelle commande `puka storage:migrate` copie une galerie existante vers un bucket S3, puis libère le volume avec `--remove-local`

### Patch Changes

- 21f282b: La bande de vignettes de la visionneuse donne accès à toutes les photos de l’album, et plus seulement aux 20 précédentes et aux 20 suivantes
- afea7ea: Les favoris ont le même espace sous leur titre que la liste des albums
- 9b10bee: En quittant la visionneuse après avoir fait défiler beaucoup de photos, l’album s’ouvre sur la dernière photo vue et l’animation de retour joue toujours. Avant, elle disparaissait dès que la photo était loin de la première ouverte

## 0.3.1

### Patch Changes

- db08d0d: Le passage d’un album aux autres et de la carte à la photo ne saute plus : les arrondis et le cadrage suivent le mouvement, et la photo retrouve ses informations ouvertes. Le tableau des informations a plus de marge dans les coins. Les couvertures verticales sont centrées dans la liste des albums

## 0.3.0

### Minor Changes

- 23e4ea2: Après l’envoi, l’album dit que la page peut être quittée, et la préparation en cours peut être annulée
- 705cf7d: Chaque photo et chaque vidéo peut porter une légende, écrite en faisant défiler sous l’image et affichée par-dessus. Un album peut s’ouvrir sur un petit mot, écrit depuis son menu
- 23e4ea2: La carte s’ouvre à côté du bouton de lecture de l’album. Sous chaque photo, un défilement montre sa carte et ses informations

## 0.2.0

### Minor Changes

- d045b45: Les albums vont de la plus ancienne photo à la plus récente, ou l’inverse depuis leur menu. Chaque photo montre ses informations et son lieu, et une carte OpenStreetMap réunit les lieux d’un album
- 1640081: Dans la visionneuse, seules les photos glissent. « Tout sélectionner » arrive dans les albums, les menus se ferment sans ouvrir ce qui se trouve dessous, et le site a un `favicon.ico`

## 0.2.0-rc.0

### Minor Changes

- d045b45: Les albums vont de la plus ancienne photo à la plus récente, ou l’inverse depuis leur menu. Chaque photo montre ses informations et son lieu, et une carte OpenStreetMap réunit les lieux d’un album
- 1640081: Dans la visionneuse, seules les photos glissent. « Tout sélectionner » arrive dans les albums, les menus se ferment sans ouvrir ce qui se trouve dessous, et le site a un `favicon.ico`

## 0.1.0

### Minor Changes

- 6e32711: Une page « Mon compte » permet de changer son mot de passe, et une commande remplace un mot de passe oublié
- 734e4fd: Première version suivie de Pukapuk, livrée sous forme d'image Docker avec un numéro de version
- b3a65f2: Les photos et les vidéos peuvent être gardées dans un bucket S3 plutôt que sur le disque
- bc37dd9: Interface plus chaleureuse, avec les polices Albert Sans et Parkinsans. Un bouton lit la première vidéo d’un album, le mot de passe peut être affiché, et les photos se déplacent d’une page à l’autre

## 0.1.0-rc.1

### Minor Changes

- 6e32711: Une page « Mon compte » permet de changer son mot de passe, et une commande remplace un mot de passe oublié
- b3a65f2: Les photos et les vidéos peuvent être gardées dans un bucket S3 plutôt que sur le disque

## 0.1.0-rc.0

### Minor Changes

- 734e4fd: Première version suivie de Pukapuk, livrée sous forme d'image Docker avec un numéro de version
- bc37dd9: Interface plus chaleureuse, avec les polices Albert Sans et Parkinsans. Un bouton lit la première vidéo d’un album, le mot de passe peut être affiché, et les photos se déplacent d’une page à l’autre
