# Pukapuk

Galerie photo et vidéo privée, mobile first, en français. Le backend NestJS et le frontend Astro partagent un seul processus et un seul port en production.

## Versions

- Node.js `26.15.1`
- pnpm `12.30.1`, installable avec `npm install --global pnpm@12.30.1`
- ffmpeg/ffprobe et `heif-convert` fourni par `libheif-examples` pour l’import local hors conteneur ; sur macOS, `brew install ffmpeg libheif`. Le démarrage signale sur les logs tout binaire absent de `PATH`.

Les dépendances npm sont épinglées dans les manifestes et `pnpm-lock.yaml`. pnpm refuse les versions publiées depuis moins de 14 jours.

## Développement

```bash
pnpm install
pnpm user:create alice
pnpm dev
```

Le mot de passe de `pnpm user:create` est lu sur stdin. `pnpm dev` construit d’abord les dépendances, puis lance les watchers de `shared`, de l’API (compilation et serveur) et d’Astro. Astro écoute sur `http://127.0.0.1:4321` et proxifie `/api` vers NestJS sur `http://127.0.0.1:3000`. Les fichiers `.env.development` placent les données dans `apps/api/.data` et configurent l’origine de dev ; en production, `API_ORIGIN` reste optionnel et est dérivé de `PORT`.

## Gestion des albums en ligne

Les routes `/albums/new` et `/albums/[slug]/edit` permettent de créer, renommer, choisir une couverture, ajouter ou retirer des médias et supprimer un album. Le slug reste stable lors d’un renommage. L’album virtuel Favoris ne peut ni être modifié ni recevoir de fichier. Les suppressions déplacent les originaux et dérivés vers `trash` afin que l’import ne les recrée pas.

L’upload poste directement vers `/api/albums/:slug/media`, sans relais de fichier par Astro. Avec JavaScript, `XMLHttpRequest` envoie exactement un fichier par requête et expose la progression par fichier et globale, l’annulation et le nouvel essai. Sans JavaScript, le formulaire natif `multiple` peut envoyer plusieurs fichiers dans une même requête multipart, puis suit une redirection Post/Redirect/Get vers l’éditeur ; l’API conserve une réponse JSON `202` pour les clients qui n’acceptent pas HTML et ne redirige que vers des chemins `next` internes.

Les fichiers sont écrits en flux dans un répertoire temporaire créé à la première réception, inspectés par leur contenu, hashés en SHA-256 puis renommés avec un UUID. Les doublons d’un album sont signalés sans créer de second média. `MAX_UPLOAD_BYTES` limite chaque fichier à 8 Gio par défaut, avec un maximum de configuration de 1 Tio. Multer `2.5.0` reste une dépendance transitive de `@nestjs/platform-node`, utilisé via ses modules officiels ; il n’est ni une dépendance directe ni un adaptateur Express ajouté par le projet.

Les conversions HEIC/MOV partagent avec l’import une file sérielle persistante. Les états `processing`, `ready` et `failed` sont conservés dans SQLite, les traitements interrompus reprennent au démarrage et l’arrêt attend la file. Les contraintes positives de dimensions existant en base imposent des valeurs temporaires `1 × 1` pendant `processing` ; les dimensions réelles remplacent ces valeurs quand le média devient `ready`.

## Fonte locale

Albert Sans est servi depuis `apps/web/public/fonts` en deux fontes variables WOFF2 (sous-ensemble latin), romaine et italique, avec la licence SIL OFL fournie dans le même dossier. La pile par défaut est `"Albert Sans", sans-serif`. Aucun service Google Fonts n’est contacté pendant le build ou le fonctionnement de l’application.

## Thèmes et mode

Le thème `ios` et le mode `system`, `light` ou `dark` sont rendus sur `<html>` côté serveur à partir du cookie `pukapuk_preferences`, sans flash de préférence. Le menu natif `popover` contient deux groupes de boutons radio et poste sur `/preferences` : il fonctionne sans JavaScript. Les schémas zod des listes et des préférences sont dans `packages/shared`. Les couleurs sont définies avec `light-dark()` dans `apps/web/src/shared/styles/themes/ios.css` ; seul le mode modifie `color-scheme`.

## Transitions et mouvement

Les navigations utilisent `@view-transition { navigation: auto; }` sans `ClientRouter`. Les liens de média transmettent leur type par `pageswap` et `pagereveal`, avec un `view-transition-name` unique par média. Les favoris et préférences utilisent `document.startViewTransition()` ; les dialogues et le menu utilisent `@starting-style`. Les contrôles durent 200 ms et les pages 300 ms, avec la courbe `ease` par défaut. `prefers-reduced-motion: reduce` supprime les animations et les transitions typées ; le swipe des reels n’en déclenche aucune.

## Tests navigateur

Installer une fois les navigateurs de test, puis lancer les parcours sur le build de production :

```bash
pnpm --dir apps/e2e exec playwright install chromium webkit
pnpm exec moon run e2e:lint e2e:typecheck e2e:e2e --force --output-style stream
```

ffmpeg et ffprobe doivent être disponibles sur `PATH`. La tâche construit l’API et le web, puis le `webServer` Playwright exécute `apps/e2e/server.ts` : il crée un `DATA_DIR` jetable dans `test-results/data` avec des données Faker à graine fixe, démarre le build de production et un proxy HTTPS jetable limité à loopback qui permet à WebKit de conserver le cookie `Secure`. Le projet `setup` s’authentifie et écrit `test-results/auth-state.json`, que les trois profils (iPhone WebKit, Android Chromium, desktop Chromium) réutilisent via `storageState` ; les helpers lisent l’URL, les identifiants et les fixtures depuis `test-results/e2e-env.json`. Ni le certificat, ni l’état de session, ni les données ne sont commités. Les sélecteurs utilisent les rôles et les attentes automatiques de Playwright, sans temporisation fixe ; une fixture attend la fin des view transitions avant les interactions, car WebKit perd les gestes pendant une transition cross-document. Cette automatisation ne remplace pas la checklist sur appareils réels dans [TESTING.md](TESTING.md).

## Persistance

Drizzle ORM utilise le driver synchrone `drizzle-orm/node-sqlite`. Les schémas par domaine sont dans `apps/api/src/database/schema`. Après une modification de schéma, générer et relire une migration, puis la committer :

```bash
pnpm --dir apps/api exec drizzle-kit generate
```

Les migrations sont appliquées au démarrage. Ne pas utiliser `drizzle-kit push` en production. La migration initiale est idempotente afin de préserver les bases créées par les phases précédentes, notamment leurs identifiants, slugs et favoris. La migration de gestion des médias ajoute `status` et `processing_error` par `ALTER TABLE` additif, sans recréer la table ni perdre les couvertures et favoris ; le build supprime les anciennes migrations de `dist` avant de copier les assets.

## Conteneur Podman

### Build et démarrage

```bash
podman build --file Containerfile --tag pukapuk:latest .
podman volume create pukapuk-data
podman run --detach --name pukapuk \
  --publish 127.0.0.1:3000:3000 \
  --volume pukapuk-data:/data \
  pukapuk:latest
```

La publication ci-dessus est limitée à l’interface loopback de la machine. Le conteneur écoute sur le port 3000, exécute `USER node`, et son healthcheck interroge `/api/health`. L’import de `/data/library` démarre après l’écoute HTTP sans la bloquer. Le build copie d’abord les manifestes et lance `pnpm fetch`, puis copie les sources et installe hors ligne avec le lockfile figé afin de mettre en cache les dépendances indépendamment du code. Deux `pnpm deploy --prod` isolés fournissent les dépendances de l’API et du web : les paquets Faker, Playwright, Vitest et `@pukapuk/test-data` ne sont pas installés dans l’image runtime. `sharp` est également une dépendance directe du web pour le endpoint Astro `/_image`.

### Créer un compte

Le mot de passe est lu sur stdin, jamais passé en argument :

```bash
podman exec -i pukapuk node apps/api/dist/identity/presentation/user-create.cli.js alice
```

Saisir le mot de passe lorsque la commande le demande. Il n’y a pas d’inscription publique.

### Déposer et importer des médias

La structure attendue est `/data/library/<Titre de l’album>/<fichiers>`. Depuis un dossier local `library` contenant les dossiers d’albums :

```bash
podman exec pukapuk mkdir -p /data/library
podman cp ./library/. pukapuk:/data/library/
podman exec pukapuk node apps/api/dist/catalog/presentation/library-import.cli.js
```

Les originaux ne sont jamais modifiés. Les WebP, vignettes et MP4 H.264/AAC `+faststart` sont écrits dans `/data/derived`, et SQLite dans `/data/db/gallery.sqlite`. JPEG, PNG, WebP, HEIC, MP4 et MOV sont pris en charge. Un fichier illisible est journalisé sans arrêter les autres imports.

### Exploitation

```bash
podman logs --follow pukapuk
podman stop pukapuk
podman start pukapuk
```

### Corbeille

Les suppressions déplacent les originaux et dérivés vers `trash` sous des noms `<uuid>-<nom original>`. Si l'écriture en base échoue après le déplacement, les fichiers sont automatiquement remis en place. La corbeille ne se vide pas toute seule : purgez les entrées plus anciennes que l'âge minimal choisi (30 jours par défaut) avec

```bash
pnpm trash:purge      # entrées de plus de 30 jours
pnpm trash:purge 7    # âge minimal de 7 jours
```

Dans le conteneur, la même commande est `node apps/api/dist/catalog/presentation/trash-purge.cli.js` avec `DATA_DIR` pointant sur le volume. Pour restaurer un média supprimé par erreur avant la purge, remettez son original dans `/data/library/<Titre de l'album>/` puis relancez `library:import` : les dérivés sont régénérés et l'album retrouve son média.

Conserver le volume `pukapuk-data` dans les sauvegardes : il contient les originaux, les dérivés et les sessions. Ne pas reconstruire le conteneur avec des médias ou des secrets dans le contexte de build ; `.containerignore` exclut notamment `.env*`, `/data`, les builds et les caches.

## HTTPS et domaine

`NODE_ENV=production` marque le cookie de session `Secure` : **un HTTPS en amont est requis** pour une exploitation réelle. Le HTTP loopback sert uniquement aux vérifications techniques.

Pour un domaine comme `gallery.example.com`, configurer le reverse proxy pour préserver le Host public et transmettre `X-Forwarded-Host` et `X-Forwarded-Proto: https`, puis adapter le run ainsi que la publication du port à cette architecture :

```bash
podman run --detach --name pukapuk \
  --publish 127.0.0.1:3000:3000 \
  --volume pukapuk-data:/data \
  --env WEB_ALLOWED_HOSTS=gallery.example.com \
  --env TRUST_PROXY=true \
  pukapuk:latest
```

`WEB_ALLOWED_HOSTS` contient des noms d’hôte séparés par des virgules, sans port. Sans proxy de confiance, `TRUST_PROXY=false` supprime les en-têtes forwarded fournis par le client. Les requêtes dont le Host n’est pas autorisé reçoivent 403. Astro conserve son propre contrôle Origin pour les formulaires et l’API vérifie Origin sur les modifications d’état.

## Configuration

| Variable            | Défaut                                             | Rôle                                                             |
| ------------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| `NODE_ENV`          | `development`                                      | `production` active le montage SSR dans Nest et le cookie Secure |
| `PORT`              | `3000`                                             | Port HTTP unique en production                                   |
| `HOST`              | `127.0.0.1` hors conteneur, `0.0.0.0` dans l’image | Interface d’écoute                                               |
| `DATA_DIR`          | `/data`                                            | Originaux, dérivés et SQLite                                     |
| `MAX_UPLOAD_BYTES`  | `8 * 1024 ** 3` (8 Gio), maximum `1024 ** 4`       | Taille maximale de chaque fichier envoyé                         |
| `API_ORIGIN`        | dérivée de `PORT`                                  | Origine HTTP appelée par le SSR Astro                            |
| `WEB_DIST_DIR`      | `apps/web/dist` résolu depuis l’API                | Build Astro à monter                                             |
| `WEB_ALLOWED_HOSTS` | `127.0.0.1,localhost`                              | Hosts acceptés par le montage web                                |
| `TRUST_PROXY`       | `false`                                            | Autorise les en-têtes forwarded d’un proxy de confiance          |
| `SESSION_SECRET`    | optionnel                                          | Non requis par le store de sessions opaques actuel               |

En production hors conteneur, après `pnpm exec moon run api:build web:build` :

```bash
NODE_ENV=production \
HOST=127.0.0.1 \
PORT=3000 \
DATA_DIR=/chemin/vers/data \
node apps/api/dist/main.js
```

Le chemin `/app` est volontairement identique dans les étapes du Containerfile, car le build Astro y enregistre les URL de `dist/client` et `dist/server`.

## Vérifications

```bash
pnpm exec moon run \
  tools:lint tools:typecheck tools:test \
  shared:lint shared:typecheck shared:test shared:build \
  test-data:lint test-data:typecheck test-data:test test-data:build \
  api:lint api:typecheck api:test api:build \
  web:lint web:typecheck web:test web:build \
  e2e:lint e2e:typecheck e2e:e2e \
  --force --output-style stream
```

La dernière exécution complète a terminé 22 tâches Moon avec 15 tests shared, 4 tests test-data, 29 tests API, 38 tests web et 51 tests Playwright. Les tests unitaires, repositories, imports et intégrations HTTP utilisent Vitest. L’intégration SSR est exécutée par Playwright contre le build de production, qui sert les assets et laisse `/api/*` à NestJS. Les tâches moon communes sont héritées depuis `.moon/tasks/`, avec des `fileGroups` et des dépendances `^:build` ; les commandes restent dans moon via `pnpm exec`, sans scripts npm dupliqués. La checklist Safari iOS, Chrome Android, clavier, lecteur d’écran, zoom 200 % et scan QR réel est dans [TESTING.md](TESTING.md). Les résultats et les limites de vérification sont consignés dans [PROGRESS.md](PROGRESS.md).

## Architecture

- `apps/api` : contextes `identity`, `catalog` et `favorites`, chacun séparé en `domain`, `application`, `infrastructure` et `presentation`, avec les modules techniques `config`, `database`, `web` et `health`, avec `@nestjs/platform-node` uniquement.
- `apps/web` : `pages` pour le chargement, `layouts` pour la composition, fonctionnalités `identity`, `catalog`, `favorites` et `preferences`, et `shared` pour le client API unique, les composants partagés et les styles généraux. Les composants n’importent pas une autre fonctionnalité et les interactions sont des custom elements TypeScript communiquant par `CustomEvent`.
- `apps/e2e` : parcours Playwright sur le build de production, avec profils iPhone WebKit, Android Chromium et desktop Chromium.
- `packages/shared` : schémas zod, types inférés et constructeurs d’URL, sans dépendance Node ou DOM.
- `packages/test-data` : factories Faker déterministes validées par les schémas partagés, réservées aux tests.
- `packages/tsconfig` : configuration TypeScript stricte partagée.

Les repositories Drizzle sont injectés via des classes abstraites servant de tokens et utilisent `txHost.tx`. Les écritures transactionnelles sont synchrones ; le hash, les fichiers, sharp et ffmpeg sont terminés avant leur début. `MediaProcessor` possède une implémentation photo sharp et une implémentation vidéo ffmpeg. Le front lit les données uniquement par l’API HTTP et n’importe aucun code du backend.

Chaque composant Astro stylisé importe statiquement son `*.module.css` colocalisé dans `@layer components`. Les feuilles de `shared/styles` sont limitées à `reset`, `tokens`, thèmes, `base`, `layout` et `utilities`. `layers.css` déclare `@layer reset, tokens, base, layout, components, utilities` et est chargé par un `<link>` explicite dans `<head>` via `layers.css?url` : un import CSS à effet de bord laissait Astro émettre les composants avant cette déclaration et inversait la cascade. `build.inlineStylesheets: "never"` garantit que le build n’injecte aucun bloc `<style>` dans le HTML.
