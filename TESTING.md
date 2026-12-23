# Testing

## Commandes automatisées

Depuis la racine du dépôt :

```bash
pnpm install --frozen-lockfile
pnpm exec moon run tools:lint tools:typecheck tools:test --force --output-style stream
pnpm exec moon run shared:lint shared:typecheck shared:test shared:build --force --output-style stream
pnpm exec moon run test-data:lint test-data:typecheck test-data:test test-data:build --force --output-style stream
pnpm exec moon run api:lint api:typecheck api:test api:build --force --output-style stream
pnpm exec moon run web:lint web:typecheck web:test web:build --force --output-style stream
pnpm --dir apps/e2e exec playwright install chromium webkit
pnpm exec moon run e2e:lint e2e:typecheck e2e:e2e --force --output-style stream
```

Les suites Vitest couvrent les schémas et URL partagés, les factories Faker déterministes, l’authentification et les favoris HTTP, les repositories Drizzle, la conservation d’une base legacy, le rollback transactionnel, les deux CLI compilés hors HTTP, l’import, les Range, les tuiles, la navigation, le rendu des composants et les exports QR. `astro check` complète le typage des templates.

## Vérifications Playwright effectuées

La tâche `e2e:e2e` a réussi avec **18 tests** : six parcours sur chacun des profils iPhone 13/WebKit, Pixel 7/Chromium et desktop Chromium. Elle utilise les builds de production, un `DATA_DIR` temporaire et les factories Faker à graine fixe.

- Connexion et redirection vers l’album demandé, avec JavaScript désactivé.
- Albums avec Favoris en premier, mosaïque bord à bord, visionneuse photo, vidéo native et favori persistant.
- Reels verticaux, son, progression, favori et au plus une vidéo active.
- Dialogue QR natif et téléchargements SVG/PNG.
- Thème iOS et modes sombre, clair et système avec le menu amélioré.
- Les trois modes et le thème rendu côté serveur avec JavaScript désactivé, sans flash de préférence.

Le runner utilise un certificat HTTPS jetable sur loopback pour que WebKit accepte le cookie `Secure` de production. Le mot de passe aléatoire, la clé, le certificat, les données et l’état de session sont supprimés à la fin ; aucun n’est commité. Les navigateurs WebKit et Chromium automatisés sous Linux ne remplacent pas les contrôles sur appareils physiques ci-dessous.

## Vérifications production isolées effectuées

- Le test d’intégration Astro transforme un PNG de 120 × 80 en PNG de 64 pixels de large via `/_image`. Il échouait avec `MissingSharp` avant l’ajout de la dépendance runtime directe au web.
- Les suites API et web passent avec 26 et 37 tests, ainsi que leurs lint, typages et builds.
- Les commandes de build et les deux `pnpm deploy --prod` du Containerfile ont été exécutées dans une copie jetable. Après suppression du store racine, les déploiements ne contiennent aucun paquet Faker, Playwright, Vitest ou test-data.
- Le serveur compilé isolé répond 200 sur la santé, le login et `/_image` avec un répertoire de données vide. Après création d’un compte et import d’une photo et d’une vidéo, deux démarrages successifs sur le même répertoire répondent 200 sur le login, les albums et l’album.
- Cette simulation ne remplace pas un build ni un montage de volumes avec Docker/Podman : aucun démon de conteneur n’est accessible dans le sandbox actuel. Ces contrôles restent à effectuer sur une machine équipée.

## Vérifications effectuées pour la phase 6

### Tests et build

- API : typecheck, build et 19 tests Vitest réussis, dont le refus d’un `X-Forwarded-Host` fourni par un client.
- Web : `astro check` sans erreur, avertissement ni indication, build SSR réussi et 28 tests Vitest réussis.
- Un vrai parcours Chromium mobile à 360 px a validé la redirection vers la connexion puis le retour à l’URL demandée, les flèches et Échap du viewer, le swipe horizontal, les contrôles vidéo natifs et le preload des voisins.
- Dans les reels, une seule vidéo est lue à la fois, la lecture démarre en sourdine, les flèches changent de vidéo et d’URL, et les contrôles de son et de progression fonctionnent.
- L’ajout d’un favori réel répond 200. Une suppression simulée en 500 rétablit bien `aria-pressed="true"` et annonce l’erreur. L’erreur console 500 de ce test est intentionnelle.
- Les boutons QR ouvrent une `<dialog>` native et téléchargent les fichiers SVG et PNG avec des noms fondés sur le slug et l’UUID du média.
- Le PNG téléchargé mesure 1035 × 1035 pixels et possède une marge blanche. Le SVG contient bien une image vectorielle avec `viewBox`.
- Les captures du viewer, des reels et du dialogue QR à 360 px ont été inspectées : pas de débordement horizontal ni de chevauchement de contrôles.

### Formats réels

Un import réel de six fichiers a réussi sans erreur : trois photos PNG dont une source HEIC et trois vidéos MOV.

- Le HEIC a produit un WebP de 80 × 120 pixels.
- Les trois dérivés sont des MP4 H.264 de 128 × 96 pixels, lus par ffprobe.
- Leurs atomes sont dans l’ordre `ftyp`, `moov`, `free`, `mdat` : le `+faststart` est donc effectif.
- Les vidéos MOV sources ont été lues dans le viewer et dans les reels Chromium.

## Checklist manuelle

Les cases ci-dessous décrivent les contrôles à effectuer sur les appareils et navigateurs cibles. Elles ne sont pas cochées dans cet environnement : Chromium desktop ne remplace pas Safari iOS, Chrome Android, un lecteur d’écran ou un scan physique.

### Safari iOS et Chrome Android

- [ ] Ouvrir un album, une photo et une vidéo sur un écran étroit et vérifier l’absence de débordement.
- [ ] Dans le viewer, balayer horizontalement vers la gauche et la droite ; vérifier que le média précédent/suivant s’ouvre et que le défilement vertical reste possible.
- [ ] Dans les reels, balayer verticalement ; vérifier l’alignement `scroll-snap`, l’URL et le compteur.
- [ ] Vérifier que seule la vidéo visible joue, que le démarrage est silencieux et que le bouton son fonctionne après un geste utilisateur.
- [ ] Déplacer la barre de progression, mettre en pause puis reprendre la lecture.
- [ ] Ouvrir le plein écran natif d’une vidéo du viewer et vérifier les gestes de fermeture.
- [ ] Sur un appareil avec encoche et barre gestuelle, vérifier les `safe-area-inset-*`, le bouton retour et les contrôles bas des reels en portrait et en paysage.
- [ ] Ajouter et retirer un favori, puis recharger pour confirmer sa persistance propre au compte.
- [ ] Télécharger les QR SVG et PNG et vérifier leur ouverture dans les applications de l’appareil.

### Navigation clavier

- [ ] Parcourir tous les liens et boutons avec Tab et Maj+Tab ; vérifier que le focus reste visible et que l’ordre suit l’ordre visuel.
- [ ] Dans le viewer, utiliser Flèche gauche, Flèche droite et Échap.
- [ ] Dans les reels, utiliser les quatre flèches, le bouton retour et Échap.
- [ ] Dans le dialogue QR, vérifier le piège de focus natif, Échap et le retour du focus au bouton QR après fermeture.
- [ ] Modifier la progression des reels au clavier et vérifier que les flèches de navigation ne volent pas le focus du curseur.

### Lecteur d’écran

- [ ] Avec VoiceOver, TalkBack ou NVDA, vérifier les titres, listes, liens précédent/suivant et libellés français.
- [ ] Vérifier que l’état du favori est annoncé avec `aria-pressed`, puis que les messages `aria-live` annoncent l’ajout, le retrait et les erreurs.
- [ ] Vérifier les noms accessibles des boutons son, Lecture/Pause, QR et Fermer, ainsi que la valeur textuelle de la progression.
- [ ] Vérifier que les vidéos inactives ne sont pas annoncées comme en cours de lecture et que les icônes décoratives sont ignorées.

### Zoom et contrastes

- [ ] À 200 % sur mobile et desktop, vérifier que tous les contrôles restent visibles et utilisables sans défilement horizontal de la page.
- [ ] Agrandir le texte et vérifier que les actions des reels et le dialogue QR ne se chevauchent pas.
- [ ] Contrôler les contrastes du texte, des focus, des boutons sur vidéo et des états de favori avec un outil WCAG 2.2 AA.
- [ ] Avec `prefers-reduced-motion: reduce`, vérifier la suppression des animations et des défilements fluides.

### Scan réel des QR codes

- [ ] Depuis un téléphone non connecté, scanner le QR d’un album : la page de connexion doit ouvrir puis revenir à cet album.
- [ ] Recommencer avec le QR d’une photo et le QR d’une vidéo en mode reels.
- [ ] Scanner les versions SVG et PNG téléchargées, y compris après impression, et vérifier que l’URL affichée dans le dialogue correspond à la cible.
- [ ] Vérifier qu’une session déjà connectée ouvre directement la cible et qu’aucun partage public n’est créé.

## Points non vérifiés ici

- Safari iOS et Chrome Android sur appareils physiques, y compris autoplay, plein écran et safe areas.
- Lecteurs d’écran réels, zoom 200 % et contrastes avec outils spécialisés.
- Scan physique des QR album et média depuis un téléphone non connecté.
