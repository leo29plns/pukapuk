# Progress

## Fait

- Phases 1 et 2 terminées : outillage du monorepo et contrat partagé zod/types/URL.
- Phase 3 terminée : configuration validée, SQLite et migrations, utilisateurs, hash scrypt, sessions SQLite persistantes, login/logout/me, santé, protection d’origine et throttling.
- Phase 4 terminée : import idempotent SHA-256, albums et slugs stables, photos WebP orientées, vignettes, contrat vidéo H.264/AAC `+faststart`, routes médias avec Range `206`/`416` et favoris isolés par utilisateur.
- Phase 5 terminée : application Astro SSR, layout accessible et CSS natif, connexion/déconnexion natives sans JavaScript, grille des albums et mosaïque responsive 3/6 colonnes avec ordre de tabulation préservé.
- Phase 6 terminée : visionneuse avec liens, clavier et swipe, vidéo native, reels verticaux à lecture unique, favoris optimistes avec rollback, QR album/média en dialogue natif et exports SVG/PNG.
- Checkpoint phase 7 avant migration : montage SSR Nest/Astro sur un port, modules albums/media/favorites, repositories et processeurs derrière interfaces, Containerfile multi-étapes et documentation Podman.
- Commande `user:create <username>` fonctionnelle avec mot de passe lu sur stdin et contexte Nest sans serveur HTTP.
- Commande `library:import` fonctionnelle ; le serveur lance aussi l’import après `listen()` sans le bloquer.
- Toolchains moon configurées avec Node.js `26.15.1` et pnpm `12.30.1`.
- Migration étape 1 terminée : `packages/test-data` fournit des factories Faker isolées, à graine fixe et date de référence fixe, validées par les schémas zod partagés et absentes de l’image de production.
- Albert Sans est intégré localement en variantes variables WOFF2 (sous-ensemble latin) romaine et italique dans `apps/web/public/fonts`, avec sa licence OFL, un preload et la pile `"Albert Sans", sans-serif`.
- Migration étape 2 terminée : persistance Drizzle `node-sqlite` pour les utilisateurs, sessions, albums, médias et favoris ; contextes DDD `identity`, `catalog`, `favorites` ; ports en classes abstraites et transactions synchrones avec rollback vérifié.
- Thèmes et modes ajoutés : `<html data-theme="ios" data-mode="system|light|dark">` est rendu côté serveur depuis un cookie validé par zod. Le menu natif `popover` propose deux groupes radio et un formulaire `/preferences` fonctionnant sans JavaScript ; les couleurs iOS et les variantes de contraste sont dans le layer `tokens`.
- Architecture front et modules CSS migrés : `pages`, `layouts`, fonctionnalités `identity`, `catalog`, `favorites`, `preferences` et `shared` ; client API unique validé par zod, custom elements dans `elements`, aucun import entre fonctionnalités. Tous les styles composants sont dans des modules colocalisés `@layer components`, les styles généraux dans `shared/styles`, sans bloc `<style>` dans le HTML de production. Le design iOS, la mosaïque bord à bord, la visionneuse sombre avec masquage des contrôles et les reels sont alignés sur les tokens.
- View Transitions natives terminées : navigation cross-document avec `@view-transition`, types portés par `pageswap`/`pagereveal`, noms uniques par média, transitions de favori et de thème avec `startViewTransition`, `@starting-style` sur dialogue/popover, durées 200/300 ms et une alternative immédiate avec `prefers-reduced-motion`. Aucun `ClientRouter`, aucun `ease-in-out` et aucune transition pendant le swipe des reels.
- Migration étape 4 terminée : `apps/e2e` exécute six parcours Playwright sur le build de production avec un `DATA_DIR` temporaire sur iPhone WebKit, Android Chromium et desktop Chromium, soit 18 tests réussis. Les trois modes et le thème iOS sont aussi vérifiés sans JavaScript et au rendu SSR.
- Correctifs phase 7 vérifiés hors démon de conteneur : `sharp` est déclaré par le web, le endpoint `/_image` transforme un vrai PNG, et deux `pnpm deploy --prod` isolent les dépendances runtime sans Faker, Playwright, Vitest ni test-data. La simulation avec répertoire de données vide puis rempli et redémarré répond `200` sur santé, login, albums et album.
- Audit DDD : `apps/api/src/favorites/index.ts` définit l’API publique du contexte ; le module et les contrôleurs catalog l’utilisent au lieu d’importer ses fichiers application internes, sans changement du contrat HTTP.
- Configuration minimale : suppression du port Astro 4321, du viewport Playwright desktop 1280×720 et des variables du conteneur qui reprennent les défauts de l’application. Seuls `NODE_ENV=production` et `HOST=0.0.0.0` restent explicitement définis dans l’image.
- Contrat public documenté : les schémas, types et constructeurs d’URL exportés par `packages/shared` ont maintenant une JSDoc, comme les factories de `packages/test-data`.
- Revue du 23 décembre, throttling corrigé : `ThrottlerGuard` n’est plus global et ne s’applique qu’à `login`. `ThrottlerModule` appartient à `IdentityModule`, ce qui conserve le fonctionnement des CLI. Un test avec 150 vraies miniatures échoue avant le correctif avec `429` puis réussit après, tandis que la sixième tentative de login reste refusée avec `429`.
- Revue du 23 décembre, artefacts exclus : `.gitignore` couvre les dépendances, builds, caches, données locales, couverture, résultats de navigateurs, logs et secrets d’environnement, avec exception pour `.env.development`. `.containerignore` exclut aussi les `.data` et fichiers d’environnement imbriqués.

## Reste à faire

- Revue du 23 décembre, étape 1 : mettre en place `.env.development`, dériver `API_ORIGIN` et fournir un vrai `pnpm dev` avec watch.
- Revue, étape 2 : migrer la configuration Nest vers `registerAs`, puis évaluer Nest CLI et le watch.
- Revue, étape 3 : factoriser les tâches moon et réévaluer `javascript: false`.
- Revue, étape 4 : appliquer le design iOS écran par écran avec captures pour albums, album, visionneuse et reels.
- Revue, étape 5 : revoir Playwright, la mosaïque, `exifr` et le cache du Containerfile ; exécuter aussi le build et les montages de volumes avec un moteur disponible.
- Revue, étape 6 (bloquée) : reprendre Dagger sur une machine avec moteur de conteneur, générer le module et son lockfile, faire passer `ci` en local et ajouter le workflow minimal.
- Effectuer les contrôles sur appareils réels et les scans QR physiques listés dans `TESTING.md`.

## Migration

- Étape 1 (terminée) : ajouter `packages/test-data` avec des factories Faker à graine fixe validées par zod, hors image de production.
- Étape 2 (terminée) : migrer SQL vers Drizzle `node-sqlite`, y compris les sessions, avec schémas par domaine et migrations générées sans perte. Réorganiser l’API en contextes DDD `identity`, `catalog`, `favorites`, avec ports abstraits et cas d’usage transactionnels synchrones. Conserver les identifiants, slugs, favoris et le contrat HTTP.
- Étape 3 (terminée) : thèmes et préférence SSR sans JavaScript, modules CSS Astro colocalisés, architecture par fonctionnalités, design iOS et View Transitions natives. Albert Sans est intégré comme asset statique local WOFF2 avec `sans-serif` en fallback.
- Étape 4 (terminée) : ajouter `apps/e2e` Playwright sur le build de production avec profils iPhone WebKit, Android et desktop Chromium. Conserver la checklist appareils réels ; l’intégration à `ci` sera faite avec Dagger à l’étape 6.
- Étape 5 (partielle) : `/_image`, les déploiements de production isolés et les répertoires de données vide/rempli sont vérifiés ; le vrai build et les montages de volumes restent bloqués par l’absence de démon de conteneur.
- Étape 6 (bloquée) : ajouter Dagger 1.0 beta avec les fonctions `lint`, `typecheck`, `test`, `e2e`, `build`, `image` et `ci`, les caches et un workflow GitHub Actions épinglé par SHA. Le CLI `v1.0.0-beta.33` est installé et vérifié, mais `dagger init`, l’installation du SDK et `dagger check` exigent un moteur local absent ; aucune configuration non chargeable n’a été commitée.
- Rust/WASM reste exclu sauf problème reproduit et mesuré ; dans ce cas, le justifier et le placer dans `crates/` derrière une interface TypeScript, hors image finale.
- Chaque étape fait l’objet d’un commit conventionnel distinct. Les versions exactes et les peer dependencies sont vérifiées avant installation.

## Décisions

- Livrer directement sur `main`, sans pull request, à la demande du propriétaire du dépôt.
- Résoudre chaque dépendance à sa version stable la plus récente ayant au moins 14 jours, puis l’épingler exactement. `minimumReleaseAge: 20160` et `minimumReleaseAgeStrict: true` appliquent cette règle dans pnpm.
- Conserver `packageManager: pnpm@12.30.1` avec `pmOnFail: ignore` pour éviter le document de boot pnpm dans le lockfile. La toolchain moon continue d’imposer la version de pnpm.
- Après l’échec reproductible de `parse_lock` dans cet environnement, les projets moon concernés déclarent uniquement les toolchains Node et pnpm. Leur cache reste actif ; ce contournement sera réévalué lors d’une mise à jour de moon.
- Désactiver `useImportType` uniquement pour `apps/api/**/*.ts` : les imports de valeur sont nécessaires aux métadonnées d’injection NestJS. Les autres projets conservent la règle recommandée.
- Le host par défaut est `127.0.0.1` pour ne pas exposer le sandbox. Le conteneur devra définir son host d’écoute explicitement.
- Les sessions utilisent les jetons opaques du module : `SESSION_SECRET` est optionnel et n’est pas requis par cette implémentation. Le cookie est HttpOnly, SameSite=Lax et Secure en production.
- Le contrat partagé utilise `durationMs: null` pour les photos, `coverMedia: null` sans couverture et `isVirtual: true` pour l’album Favoris. Aucun chemin disque n’y est exposé.
- `/api/media/:id/file` sert le dérivé WebP ou MP4 compatible, jamais l’original. Les originaux dans `library/` sont lus sans modification et les dérivés sont nommés par UUID dans `derived/`.
- Les chemins source enregistrés dans SQLite sont relatifs à `DATA_DIR/library`. Aucun chemin disque fourni par un client n’est accepté.
- `exifr` lit les dates depuis un tampon pour éviter le descripteur non refermé de son lecteur de chemin avec Node 26. L’orientation EXIF est appliquée explicitement après `heif-convert`.
- Astro `7.4.14` et `@astrojs/node 11.1.15` sont retenus, les versions 7.5.3/11.2.2 étant trop récentes. Le web utilise TypeScript `6.0.3` car `@astrojs/check 0.9.12` refuse TypeScript 7 ; les autres projets restent en 7.0.2.
- Playwright `1.65.2` est centralisé dans `apps/e2e` ; les versions 1.66 sont trop récentes. Les parcours utilisent le build de production, un `DATA_DIR` temporaire et un proxy HTTPS jetable sur loopback pour le cookie `Secure` de WebKit. Les binaires, certificats, données et états de session ne sont pas commités.
- `uqr 0.1.3` génère les QR sans dépendance runtime transitive. Les interactions utilisent des custom elements et des scripts TypeScript dans les composants Astro ; aucun îlot Svelte n’est donc nécessaire. Le PNG est dessiné sur un canvas avec mise à l’échelle entière, marge blanche et côté minimal de 1024 pixels.
- Le proxy de développement Astro conserve le Host et n’ajoute pas d’en-têtes forwarded. Le garde Origin compare l’origine au Host réel et ignore `X-Forwarded-Host`, qu’un client direct pourrait falsifier ; `X-Forwarded-Proto` reste utilisé pour un HTTPS en amont.
- `security.allowedDomains: [{}]` est conservé car son retrait fait remplacer le Host par `localhost` dans Astro et échoue le formulaire natif en 403. Astro ne connaît pas la liste dynamique de `WEB_ALLOWED_HOSTS` au runtime ; `WebRuntime` rejette les Hosts non autorisés et supprime les en-têtes forwarded non fiables avant de déléguer, ce qui rend cette option nécessaire sans ouvrir le filtrage applicatif.
- Le formulaire natif poste sur `/session`, endpoint Astro qui appelle l’API HTTP, transmet le cookie et ne suit que des chemins `next` internes. `API_ORIGIN` vaut `http://127.0.0.1:3000` par défaut. Le stockage de session Astro est désactivé avec `session: false`, l’authentification restant celle de l’API.
- La mosaïque calcule des placements explicites pour 3 et 6 colonnes. `grid-auto-flow: dense` et les container queries sont conservés, mais les positions explicites empêchent le dense de désaligner l’ordre visuel et l’ordre DOM/tabulation.
- Biome ne voit pas les utilisations dans les templates Astro : `noUnusedImports` et `noUnusedVariables` sont désactivés uniquement pour `**/*.astro`. Les autres règles et projets restent inchangés.
- Le Vitest racine ne lance que les tests racine. Les suites API, shared et web sont exécutées par leurs tâches moon respectives, ce qui évite de charger les fichiers `.astro` sans le plugin Astro et les doubles exécutions.
- Les factories de `packages/test-data` utilisent une instance Faker par graine et une date de référence fixe, sans modifier le Faker global ni dépendre de l’horloge.
- Drizzle ORM et Drizzle Kit sont épinglés en `1.0.0-rc.6`, car la stable `0.45.4` ne fournit pas `node-sqlite`. `@nestjs/drizzle` `0.0.2` accepte ce driver et NestJS 12 ; `nestjs-cls` `7.1.0`, `@nestjs-cls/transactional` `4.0.4` et l’adaptateur `2.0.4` sont compatibles avec ces versions.
- La migration Drizzle initiale est générée puis rendue idempotente avec `IF NOT EXISTS` pour les bases existantes. Elle conserve les tables, identifiants, slugs, favoris et l’ancienne table `schema_migrations` ; les migrations sont appliquées au démarrage, jamais avec `drizzle-kit push`.
- Le mode transactionnel `auto` détecte correctement le `resultKind: "sync"` de `node-sqlite` : il n’est donc pas forcé. Hash scrypt, fichiers, sharp et ffmpeg restent hors des transactions.
- Les ports DDD sont des classes abstraites utilisées comme tokens. Les contextes sont composés par les modules et contrôleurs, sans import de Nest ou Drizzle dans le domaine ni import d’infrastructure dans les cas d’usage.
- Les snapshots JSON générés par Drizzle Kit sont exclus de Biome pour préserver leur format généré ; les migrations SQL restent versionnées et testées.
- `build.inlineStylesheets: "never"` est requis par la prohibition des blocs `<style>` : le défaut Astro `auto` inlinait les petits modules dans le SSR. Les propriétés CSS calculées en SSR restent limitées aux positions de mosaïque et aux noms uniques de transition ; aucun style n’est injecté au runtime.
- `sharp 0.35.6` est une dépendance runtime directe du web car le endpoint Astro `/_image` l’importe depuis son chunk compilé. Le Containerfile utilise deux `pnpm deploy --prod` au lieu du pruning global, qui conservait Faker dans le store racine ; seuls les `node_modules` déployés de l’API et du web sont copiés dans l’image.
- Dagger cible le CLI/moteur `v1.0.0-beta.33`, le module SDK TypeScript `v1.7.0` et `@dagger.io/core` `1.0.0-beta.33`, versions vérifiées dans les releases, la documentation 1.0 et les types npm. Le générateur officiel demande lui aussi une session moteur, y compris pour le nommage ; il ne sera pas contourné par des bindings fabriqués à la main.

## Fichiers des phases 1 à 6

- Racine : configurations du workspace, des outils et des hooks, `README.md` et `PROGRESS.md`.
- Contrat partagé : `packages/shared/` et configurations TypeScript dans `packages/tsconfig/`.
- Données de test : `packages/test-data/`, avec factories Faker, tests de déterminisme et tâche moon dédiée.
- Tests navigateur : `apps/e2e/`, configuration Playwright, runner de production jetable et parcours par profil.
- Migration étape 2 : `apps/api/src/database/schema/`, migrations Drizzle dans `apps/api/src/database/migrations/`, et contextes `identity`, `catalog`, `favorites` séparés en `domain`, `application`, `infrastructure`, `presentation`.
- API : `apps/api/src/{config,database,users,auth,health,cli}/`, `app.module.ts`, `main.ts`, migrations SQL et `scripts/copy-assets.mjs`.
- Tests API : `apps/api/test/`, configurations du paquet et `apps/api/moon.yml`.
- Phase 4 : `apps/api/src/{library,gallery,media}/`, migration `003-library.sql`, CLI `library-import.ts` et tests d’intégration de la galerie.
- Phase 5 : `apps/web/src/{components,lib,pages,styles}/`, configuration Astro/Vitest/moon, tests unitaires et de rendu, `biome.json`, `vitest.config.ts`, `moon.yml` et lockfile.
- Phase 6 : `Viewer.astro`, `Reels.astro`, `ReelSlide.astro`, `FavoriteButton.astro`, `QrDialog.astro`, routes viewer/reels, utilitaires `viewer.ts`, `qr.ts` et `album-page.ts`, styles et tests associés.
- Phase 6 : durcissement de `apps/api/src/auth/origin.guard.ts`, configuration du proxy Astro et `TESTING.md`.

## Vérifications

- Après restauration du sandbox, `main` a été avançé sans perte de `23f8964` à `f502070`, puis les 15 tâches moon initiales ont passé : 11 tests shared, 22 tests API et 28 tests web.
- Migration étape 1 : `pnpm exec moon run test-data:lint test-data:typecheck test-data:test test-data:build --force --output-style stream` réussit avec 5 tâches et 4 tests ; les versions et peer dependencies ont aussi été vérifiées avec `pnpm view`.
- Albert Sans : `pnpm exec moon run web:lint web:typecheck web:test web:build --force --output-style stream` réussit avec 5 tâches et 29 tests web. Les trois fichiers sont copiés dans `dist/client/fonts`, le CSS compilé contient les deux `@font-face` et aucun appel à Google Fonts n’est présent.
- Migration étape 2 : `pnpm exec moon run api:lint api:typecheck api:test api:build --force --output-style stream` réussit avec 25 tests API. Le rollback annule bien l’album créé avant un échec média ; une base legacy conserve identifiants, slug, favori et historique ; les vrais CLI `user:create` et `library:import` passent hors HTTP, le second important une fois puis ignorant le doublon.
- Migration étape 2 : le vrai `dist/main.js` en production répond sur loopback avec santé `200`, login `200` et Albert Sans `200` (129000 octets), ce qui vérifie les migrations et assets copiés dans `dist`.
- Thèmes et modes : `pnpm exec moon run shared:lint shared:typecheck shared:test shared:build web:lint web:typecheck web:test web:build --force --output-style stream` réussit avec 13 tests shared et 34 tests web. Les tests vérifient les attributs SSR, le cookie, les deux groupes radio, le formulaire sans script, la réponse 204 de la requête améliorée et le refus des chemins externes.
- Albert Sans WOFF2 : `pnpm exec moon run web:lint web:typecheck web:test web:build --force --output-style stream` réussit avec 5 tâches et 34 tests web. Les deux WOFF2 (32008 et 34268 octets, axe `wght` 100–900, sous-ensemble latin) remplacent les TTF dans `dist/client/fonts`, le CSS compilé contient les deux `@font-face` en `format("woff2")` et aucun appel à Google Fonts n’est présent.
- Architecture front : les tâches web lint/typecheck/test/build passent avec 35 tests, puis les 25 tests API/SSR passent. L’intégration vérifie qu’aucun `<style>` n’apparaît dans le HTML et qu’une feuille `/_astro` est servie. L’audit statique confirme zéro import entre fonctionnalités, zéro couleur hors tokens, zéro `fetch` hors du client et `@layer components` dans chaque module.
- View Transitions : les tâches web lint/typecheck/test/build passent avec 37 tests, puis les 25 tests API/SSR passent. Les tests unitaires couvrent le fallback à mouvement réduit et l’ajout du type natif ; l’audit confirme la présence de `pageswap`/`pagereveal`, `startViewTransition`, `@starting-style` et l’absence de `ClientRouter`, de `ease-in-out` et de blocs `<style>`.
- Migration étape 4 : `pnpm exec moon run e2e:lint e2e:e2e --force --output-style stream` réussit avec 18 tests Playwright sur les trois profils. Les tâches `tools:lint`, `e2e:lint`, `e2e:typecheck`, `web:lint`, `web:typecheck`, `web:test`, `web:build` et `api:test` passent aussi, avec 37 tests web et 25 tests API. Les artefacts `test-results` et `playwright-report` sont exclus de Biome et des entrées moon.
- Phase 7 hors conteneur : le endpoint `/_image` échoue d’abord avec `MissingSharp`, puis le test d’intégration réel passe après la déclaration de `sharp` dans le web. Les tâches `tools:lint`, `api:lint`, `api:typecheck`, `api:test`, `web:lint`, `web:typecheck`, `web:test` et `web:build` passent avec 26 tests API et 37 tests web. Les commandes exactes de build/deploy du Containerfile réussissent dans une copie jetable ; après suppression du store racine, santé/login/image valent `200` sur données vides, puis login/albums/album valent `200` sur deux démarrages avec les mêmes données. Aucun paquet Faker, Playwright, Vitest ou test-data n’est installé dans les déploiements.
- Audit DDD : `api:lint`, `api:typecheck` et `api:test` passent avec 26 tests après l’introduction du barrel public favorites.
- Audit configuration : les tâches shared, API, web et E2E de lint/typecheck/test/build passent après suppression des défauts redondants, avec 13 tests shared, 26 tests API et 37 tests web. Le retrait d’`allowedDomains` a été testé puis rejeté parce qu’il casse le login natif ; le port Astro et le viewport Playwright retirés reprenaient bien les valeurs par défaut installées. Sans `PORT`, `API_ORIGIN` ni `WEB_ALLOWED_HOSTS`, le serveur compilé répond santé `200` sur le port 3000 et login natif `303`.
- Documentation shared : `shared:lint`, `shared:typecheck`, `shared:test` et `shared:build` passent avec 13 tests ; les manifests npm utilisent des versions exactes, sans `^` ni `~`, hors protocoles `workspace:`.
- Dagger : `dagger version` confirme `v1.0.0-beta.33` et le moteur `image://registry.dagger.io/engine:v1.0.0-beta.33`. `dagger init --progress plain` et `dagger check --help` échouent tous deux avec `Dagger could not start the local engine using docker` ; aucun `dagger.toml`, `dagger.lock`, module ou workflow n’a été créé.
- Audit final consolidé : les 22 tâches moon passent avec 13 tests shared, 4 tests test-data, 26 tests API, 37 tests web et 18 tests Playwright. Les audits statiques confirment les versions exactes, l’isolation des fonctionnalités et du domaine, le client API unique, les 15 modules CSS dans `@layer components`, l’absence de blocs `<style>`, de couleurs hors tokens, de `ease-in-out`, de `ClientRouter` et de `waitForTimeout`, ainsi que l’absence d’artefacts générés commités. Albert Sans WOFF2 et sa licence sont présents, aucun TTF ni crate Rust n’a été ajouté.
- Revue du 23 décembre, throttling : les 22 tâches moon passent avec 27 tests API et 18 tests Playwright. Le test des 150 miniatures a d’abord reproduit le `429`, puis réussi après limitation du garde à `login` ; les tests des CLI compilés passent également après déplacement de `ThrottlerModule` dans `IdentityModule`.
- Revue du 23 décembre, exclusions : `git check-ignore` confirme les chemins générés et `.env.production`, tout en laissant `.env.development` versionnable. Les 22 tâches moon et les 18 tests Playwright restent verts.
- Toolchain moon : Node.js `26.15.1` et pnpm `12.30.1`.
- `pnpm install` et `pnpm install --frozen-lockfile` : réussis.
- Phase 1 : 3 tâches moon terminées ; mauvais message de commit rejeté après lint-staged par `subject-empty` et `type-empty`.
- Phase 2 : `pnpm exec moon run shared:typecheck shared:test shared:build shared:lint --force --output-style stream` : 4 tâches et 11 tests réussis.
- Phase 3 : `pnpm exec moon run api:typecheck api:test api:build api:lint --force --output-style stream` : 5 tâches et 9 tests réussis.
- Phase 3 : création CLI réelle réussie et doublon refusé ; session acceptée après fermeture puis redémarrage de l’application sur le même fichier SQLite.
- Phase 4 : les 11 tâches moon des outils, du contrat partagé et de l’API passent ; 29 tests racine, dont 18 tests API dans 7 fichiers. Les tests utilisent de vrais PNG/JPEG sharp et vérifient l’orientation EXIF, les Range et les favoris HTTP.
- Phase 4 : build puis double exécution réelle de `dist/cli/library-import.js` : `1 imported`, puis `1 skipped`, avec originaux inchangés et deux dérivés WebP.
- Phase 4 : le processeur vidéo est testé avec un exécutable factice et une vraie vignette sharp ; les arguments H.264/AAC/`+faststart` sont vérifiés.
- Phase 5 : 15 tâches moon passent pour les outils, shared, API et web ; `astro check` signale 0 erreur/avertissement, 18 tests web passent et `astro build` produit `dist/client` et `dist/server`.
- Phase 5 : parcours Chromium réel avec JavaScript désactivé : connexion native, liste et album chargés depuis la vraie API. À 360 px : 2 cartes d’album, 3 colonnes de médias, aucun débordement ; à 1280 px : 6 colonnes de médias. Ordre visuel/DOM vérifié, aucune erreur console. Captures stables inspectées après les view transitions et avec `prefers-reduced-motion`.
- Phase 6 : les 15 tâches moon de lint, typecheck, test et build passent pour les outils, shared, API et web ; 19 tests API, 28 tests web et 11 tests shared, `astro check` sans diagnostic. Le test Origin refuse également un forwarded host falsifié.
- Phase 6 : parcours Chromium réel à 360 px avec PNG/HEIC/MOV : retour après login, clavier, swipe, vidéo native, une seule vidéo de reel lue, son, progression, favori réel à 200 et rollback après erreur 500 simulée. Les téléchargements QR SVG/PNG et leurs noms de fichiers sont validés ; les captures sont inspectées sans débordement ni chevauchement.
- Phase 6 : le PNG QR mesure 1035 × 1035 avec marge blanche. Un vrai HEIC produit un WebP 80 × 120. Trois vraies vidéos MOV sont importées en MP4 H.264 128 × 96 ; ffprobe les lit et leurs atomes `moov` précèdent `mdat`.
- Phase 6 : la checklist Safari iOS, Chrome Android, clavier, lecteur d’écran, zoom 200 % et scan réel est consignée dans `TESTING.md`, en distinguant les résultats Chromium des contrôles restant à faire.
- Checkpoint phase 7 : 22 tests API réussis, dont trois tests SSR avec le vrai handler Astro ; le vrai `dist/main.js` sert santé, login et assets sur un seul port. L’image `node:26.15.1-bookworm-slim` existe et `pukapuk:phase7` est buildée avec Node `26.15.1`, pnpm `12.30.1`, ffmpeg Bookworm et libheif `1.15.1`, puis élaguée des dev dependencies.

## Points non vérifiés

- `astro check` est vérifié. Aucun îlot Svelte n’étant utilisé, `svelte-check` n’est pas applicable ; il faudra l’ajouter si un îlot justifié est introduit.
- Safari iOS et Chrome Android sur appareils réels, autoplay et plein écran mobiles, safe areas physiques, lecteur d’écran, zoom 200 % et scans QR réels restent à effectuer selon `TESTING.md`.
- Les formats HEIC/MOV ont été vérifiés manuellement avec les binaires Bookworm locaux ; les tests Vitest vidéo conservent un exécutable factice pour rester reproductibles sans dépendre de ces binaires.
- Le endpoint `/_image` et la simulation du runtime isolé sont vérifiés. Le sandbox actuel n’a ni Podman ni démon Docker accessible : le nouveau Containerfile n’a donc pas pu être buildé ni démarré avec de vrais volumes. Ces deux vérifications restent à faire en étape 5 sur une machine avec un moteur de conteneur.
- Dagger n’est pas implémenté : la génération du module, de ses bindings et de `dagger.lock`, l’exécution locale de `ci` et le workflow GitHub Actions restent bloqués par la même absence de moteur. Les versions et commandes ont été vérifiées, mais aucune conformité d’exécution n’est revendiquée.
