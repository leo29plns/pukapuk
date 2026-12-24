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

La validation consolidée termine **22 tâches Moon** avec **15 tests shared, 4 test-data, 29 API, 38 web et 51 Playwright**. Les suites Vitest couvrent les schémas et URL partagés, les factories Faker déterministes, l’authentification et les favoris HTTP, les repositories Drizzle, la conservation d’une base legacy, le rollback transactionnel, les deux CLI compilés hors HTTP, l’import, les Range, la gestion des albums et des uploads, la file de traitement, les tuiles, la navigation, le rendu des composants et les exports QR. `astro check` complète le typage des templates.

## Vérifications Playwright effectuées

La dernière tâche `e2e:e2e` a réussi avec **51 tests en 1,4 min** : dix-sept parcours sur chacun de trois profils, iPhone 13/WebKit et Pixel 7/Chromium à 390 × 844, puis desktop Chromium à 1280 × 800. Elle utilise les builds de production, un `DATA_DIR` temporaire et les factories Faker à graine fixe.

- Connexion et redirection vers l’album demandé, avec JavaScript désactivé.
- Albums avec Favoris en premier, mosaïque bord à bord, visionneuse photo, vidéo native et favori persistant.
- Reels verticaux, son, progression, favori et au plus une vidéo active.
- Dialogue QR natif et téléchargements SVG/PNG.
- Création, renommage et upload multiple natif sans JavaScript, redirection `303` vers `?upload=done`, message de conversion puis deux médias `ready`.
- Gestion enrichie complète : création, vrais HEIC et MOV envoyés séparément, progression globale, couverture, renommage sans changement d’identifiant, retrait et suppression avec confirmation.
- Nouvel essai d’un seul fichier après échec, sans renvoyer les autres, et annulation de la requête courante et de la file restante.
- Thème iOS et modes sombre, clair et système avec le menu amélioré, puis rendu SSR sans JavaScript.
- Popovers fermés masqués et alignés, dialogues centrés, ancres sous la barre collante et absence de débordement horizontal.
- Feuille de layers chargée en premier, icônes du viewer visibles et lien de fin d’upload au contraste AA en mode sombre.
- SSR et assets servis tandis que `/api` reste chez Nest, transformation réelle par `/_image`, Host non autorisé et POST cross-origin refusés.

Le runner utilise un certificat HTTPS jetable sur loopback pour que WebKit accepte le cookie `Secure` de production. Le mot de passe aléatoire, la clé, le certificat, les données et l’état de session sont supprimés à la fin ; aucun n’est commité. Les navigateurs WebKit et Chromium automatisés sous Linux ne remplacent pas les contrôles sur appareils physiques ci-dessous.

## Vérifications API de la gestion en ligne

Les **29 tests API** passent, dont cinq parcours d’intégration de gestion. Ils couvrent la création et les identifiants UUID uniques, le renommage sans changement d’identifiant, la session obligatoire et l’Origin, le faux type détecté par le contenu, le fichier trop volumineux, le doublon SHA-256, la couverture, la suppression suivie d’un import qui ne recrée rien, l’échec puis le retry et la reprise après redémarrage.

Les requêtes JSON sans `Accept: text/html` conservent une réponse `202`. Un formulaire HTML avec un `next` interne reçoit `303` et `Location: /albums/multiple/edit?upload=done` ; une cible `https://attacker.example/...` reste sans `Location` et reçoit le résultat JSON `202`. Une requête JSON multiple retourne un tableau, tandis que le client enrichi envoie un fichier par requête.

## Vérifications production isolées effectuées

- Le test d’intégration Astro transforme un PNG de 120 × 80 en PNG de 64 pixels de large via `/_image`. Il échouait avec `MissingSharp` avant l’ajout de la dépendance runtime directe au web.
- Lors de la simulation de la phase 7, les suites API et web passaient avec 26 et 37 tests, ainsi que leurs lint, typages et builds ; la validation phase 8 ci-dessus porte maintenant ces suites à 29 et 38 tests.
- Les commandes de build et les deux `pnpm deploy --prod` du Containerfile ont été exécutées dans une copie jetable. Après suppression du store racine, les déploiements ne contiennent aucun paquet Faker, Playwright, Vitest ou test-data.
- Le nouveau cache de dépendances a été testé séparément : après copie des seuls manifestes, `pnpm fetch` a récupéré 446 paquets, puis l’installation `pnpm install --frozen-lockfile --offline` peut utiliser ce store une fois les sources copiées.
- Le serveur compilé isolé répond 200 sur la santé, le login et `/_image` avec un répertoire de données vide. Après création d’un compte et import d’une photo et d’une vidéo, deux démarrages successifs sur le même répertoire répondent 200 sur le login, les albums et l’album.
- Cette simulation ne remplace pas un build ni un montage de volumes avec Docker/Podman : aucun démon de conteneur n’est accessible dans le sandbox actuel. Ces contrôles restent à effectuer sur une machine équipée.

## Vérifications effectuées pour la phase 6

### Tests et build

- API : typecheck, build et 19 tests Vitest réussis, dont le refus d’un `X-Forwarded-Host` fourni par un client.
- Web : `astro check` sans erreur, avertissement ni indication, build SSR réussi et 28 tests Vitest réussis.
- Un vrai parcours Chromium mobile à 360 px a validé la redirection vers la connexion puis le retour à l’URL demandée, les flèches et Échap du viewer, le swipe horizontal, les contrôles vidéo natifs et le preload des voisins.
- Dans les reels, une seule vidéo est lue à la fois, la lecture démarre en sourdine, les flèches changent de vidéo et d’URL, et les contrôles de son et de progression fonctionnent.
- L’ajout d’un favori réel répond 200. Une suppression simulée en 500 rétablit bien `aria-pressed="true"` et annonce l’erreur. L’erreur console 500 de ce test est intentionnelle.
- Les boutons QR ouvrent une `<dialog>` native et téléchargent les fichiers SVG et PNG avec des noms fondés sur le titre nettoyé et, si nécessaire, sur l’UUID du média ou de l’album.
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
- [ ] Depuis un vrai iPhone, créer un album puis envoyer un HEIC et un MOV depuis la photothèque ; vérifier la progression par fichier et globale, les états conversion/prêt, le renommage sans changement d’identifiant et la conservation des QR.
- [ ] Sur ce même appareil, annuler un envoi, réessayer un fichier en échec, choisir une couverture, retirer plusieurs médias et supprimer un album après confirmation.
- [ ] Répéter la création, le renommage et l’upload multiple avec JavaScript désactivé, puis vérifier le retour sur l’éditeur et le message de conversion.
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
- Envoi réel d’un HEIC/MOV depuis la photothèque d’un iPhone, annulation et retry sur cet appareil ; les mêmes formats sont en revanche automatisés avec de vraies fixtures sur les trois profils Playwright.
- Lecteurs d’écran réels, zoom 200 % et contrastes avec outils spécialisés. Le contraste du lien d’upload et les débordements sont déjà assertés dans Playwright, sans remplacer cette checklist.
- Scan physique des QR album et média depuis un téléphone non connecté.
- Build et démarrage du Containerfile avec de vrais volumes : Docker CLI est présent mais son démon est inaccessible, et Podman/Dagger ne sont pas installés. Le fetch du cache et les déploiements isolés ont été testés hors démon.
