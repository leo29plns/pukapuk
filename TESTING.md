# Tests et vérifications

## Vérifications automatisées

Depuis la racine du dépôt :

```bash
pnpm exec moon run \
  tools:lint tools:typecheck tools:test \
  shared:lint shared:typecheck shared:test shared:build \
  test-data:lint test-data:typecheck test-data:test test-data:build \
  api:lint api:typecheck api:test api:build \
  web:lint web:typecheck web:test web:build \
  e2e:lint e2e:typecheck \
  --force --output-style stream
```

Dernière exécution : **21 tâches réussies**, avec **40 tests API**, **49 tests web**, **15 tests shared** et **4 tests test-data**. `astro check` ne signale aucune erreur, aucun avertissement ni indication. Les builds API et web passent.

Les tests API couvrent les UUID, les migrations et la conservation des données legacy, l’authentification, les favoris, les imports, les uploads natifs et enrichis, les conversions, la corbeille et les sessions. Les erreurs de fichiers corrompus affichées pendant ces tests sont attendues.

Les scénarios Playwright ne sont pas exécutés dans cette passe. Pour les lancer après installation des navigateurs :

```bash
pnpm --dir apps/e2e exec playwright install chromium webkit
pnpm exec moon run e2e:lint e2e:typecheck e2e:e2e --force --output-style stream
```

ffmpeg et ffprobe doivent être disponibles sur `PATH`. Le runner utilise un serveur de production et des ressources jetables limitées à loopback ; les données, la session et le certificat de test ne sont pas commités.

## Checklist manuelle

Les cases restent à cocher sur les appareils et navigateurs cibles. Chromium automatisé ne remplace pas ces contrôles.

### Safari iOS et Chrome Android

- [ ] Ouvrir un album, une photo et une vidéo sur un écran étroit sans débordement.
- [ ] Depuis un vrai iPhone, créer un album puis ajouter un HEIC et un MOV depuis la photothèque ; vérifier la progression par fichier, les états de conversion et les tuiles prêtes.
- [ ] Annuler un envoi, réessayer un échec, choisir une couverture, retirer plusieurs médias et supprimer un album après confirmation.
- [ ] Répéter la création, le renommage et l’upload multiple avec JavaScript désactivé ; vérifier le retour sur l’album.
- [ ] Dans le viewer, balayer horizontalement et vérifier les médias précédent/suivant ainsi que le défilement vertical.
- [ ] Dans les reels, balayer verticalement et vérifier l’alignement, l’URL et le compteur.
- [ ] Vérifier qu’une seule vidéo visible est lue, que le démarrage est silencieux et que le son fonctionne après un geste utilisateur.
- [ ] Déplacer la progression, mettre en pause puis reprendre la lecture et ouvrir le plein écran natif.
- [ ] Vérifier les `safe-area-inset-*`, la barre de navigation basse et les contrôles en portrait et paysage.
- [ ] Ajouter et retirer un favori puis recharger pour confirmer sa persistance propre au compte.
- [ ] Télécharger les QR SVG et PNG et vérifier leur ouverture sur l’appareil.

### Navigation clavier

- [ ] Parcourir les liens et boutons avec Tab et Maj+Tab ; vérifier un focus visible et un ordre cohérent avec l’affichage.
- [ ] Dans le viewer, utiliser Flèche gauche, Flèche droite et Échap.
- [ ] Dans les reels, utiliser les quatre flèches, le bouton retour et Échap.
- [ ] Dans les dialogues, vérifier le piège de focus natif, Échap et le retour du focus après fermeture.
- [ ] Modifier la progression des reels au clavier sans voler le focus des flèches de navigation.

### Lecteur d’écran

- [ ] Avec VoiceOver, TalkBack ou NVDA, vérifier les titres, listes, liens et libellés français.
- [ ] Vérifier que le favori est annoncé avec `aria-pressed` et que les messages `aria-live` annoncent les ajouts, retraits et erreurs.
- [ ] Vérifier les noms accessibles des boutons son, Lecture/Pause, QR et Fermer, ainsi que la progression textuelle.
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

## Points non vérifiés ici

- Safari iOS et Chrome Android sur appareils physiques, autoplay, plein écran, safe areas, lecteurs d’écran et zoom 200 %.
- Envoi réel d’un HEIC/MOV depuis la photothèque d’un iPhone, annulation et retry sur cet appareil.
- Captures de référence `toHaveScreenshot()` et couverture complète mosaïque/historique lorsque Playwright est disponible.
- Exécution des audits `@axe-core/playwright` et remédiation des règles non conformes documentées dans `OPQUAST.md`, puis vérification manuelle VoiceOver ; un audit automatique seul ne suffit pas.
- Build et démarrage du Containerfile avec de vrais volumes : le démon Docker est inaccessible et le CLI Dagger est absent dans l’environnement courant.
- Dagger, son module et la CI restent à générer et valider sur une machine avec un moteur de conteneur fonctionnel.
