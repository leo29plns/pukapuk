# Pukapuk

Galerie photo et vidéo privée, mobile first, en français et en anglais, dans l’esprit de Photos sur iOS. L’API NestJS et les pages Astro partagent un seul processus et un seul port en production.

## Démarrer

Il faut Node.js `26.15.1`, pnpm `12.30.1`, ffmpeg et libheif (`brew install ffmpeg libheif`, ou `apt install ffmpeg libheif-examples`). Selon la version de Debian ou d’Ubuntu, le décodage HEIC demande aussi le paquet `libheif-plugin-libde265`. Le démarrage signale tout binaire absent.

```bash
pnpm install
pnpm puka user:create alice
pnpm dev
```

`user:create` demande le mot de passe deux fois, sans l’afficher ; il accepte aussi une entrée redirigée. Le site écoute sur `http://127.0.0.1:4321` et ses données sont dans `apps/api/.data`.

| Commande               | Rôle                                         |
| ---------------------- | -------------------------------------------- |
| `pnpm dev`             | API et site, rechargés à chaque modification |
| `pnpm puka <commande>` | Administrer la galerie                       |
| `pnpm lint:fix`        | Formater et corriger                         |

### Administrer avec `puka`

`puka <commande>` lance toutes les commandes d’administration, et `puka` seul en donne la liste. Dans le conteneur : `podman exec -it pukapuk puka <commande>`.

| Commande                           | Rôle                                                        |
| ---------------------------------- | ----------------------------------------------------------- |
| `user:create <nom> [--admin]`      | Créer un compte                                             |
| `user:admin <nom> [--revoke]`      | Donner ou retirer les droits d’administrateur               |
| `user:password <nom>`              | Remplacer un mot de passe oublié                            |
| `library:import`                   | Importer `<DATA_DIR>/library/<Titre de l’album>/<fichiers>` |
| `library:reprocess`                | Refaire toutes les conversions, sans toucher aux originaux  |
| `storage:migrate [--remove-local]` | Copier les fichiers du volume vers le bucket S3             |
| `trash:purge [jours]`              | Vider la corbeille, 30 jours d’ancienneté par défaut        |

## Architecture

- `apps/api` : contextes `identity`, `catalog` et `favorites`, chacun en `domain`, `application`, `infrastructure` et `presentation`. Le domaine ne connaît ni HTTP ni la base ; les ports sont des classes abstraites injectées par Nest. Dans `catalog`, chaque couche est rangée par sujet (`albums`, `media`, `processing`, `library`, `storage`…) ; `presentation` sépare `http` et `cli`.
- `apps/web` : les `pages` chargent les données et composent des fonctionnalités (`features`) par slots. Une fonctionnalité n’en importe jamais une autre ; `shared` contient les outils communs. Le site ne contient que des composants métier : l’interface vient de `packages/ui`. Les composants de `catalog` sont rangés par écran.
- `apps/e2e` : parcours Playwright sur le build de production, et images de référence du site et des composants.
- `packages/contract` : seul contrat entre l’API et le site, avec un dossier par fonctionnalité (`@pukapuk/contract/catalog`, `/favorites`, `/identity`, `/preferences`) et un dossier `common`. Dans chacun, les schémas zod et leurs types, les chemins des pages et ceux de l’API ont leur propre fichier.
- `packages/ui` : le design system, sans règle métier ni appel à l’API. Des composants Svelte (`@pukapuk/ui/Button.svelte`), les tokens et les thèmes. Le site compile ses sources, il n’y a donc pas de build. Dans une page Astro, un composant devient du simple HTML, sans JavaScript de Svelte. `ThemeHead` apporte les styles à la page, et `@pukapuk/ui/elements` les quelques scripts communs (fenêtres, dates, mots de passe, squelettes de chargement).
- Les dossiers de `test` suivent ceux de `src`.
- `packages/test-data` : fabriques de données de test. `packages/tsconfig` : configuration TypeScript commune.

Pour ajouter un composant : un dossier `<Nom>/` avec `<Nom>.module.css` et `<Nom>.svelte` dans `packages/ui`, `<Nom>.astro` dans le site, les styles dans `@layer ui` pour `packages/ui` et `@layer components` pour le site, qui passe toujours devant. Les composants ne lisent que des tokens (`--color-…`, `--radius-…`), jamais les couleurs d’un thème. Les états, les enfants et les variantes d’une classe s’imbriquent dans son bloc. Tous les parcours fonctionnent sans JavaScript ; les custom elements ne font que les enrichir. Dans le site, un composant Svelte ne s’exécute dans le navigateur que là où une liste change sans cesse, comme l’envoi des fichiers ou la bande de vignettes. Sans JavaScript, un formulaire natif ou les liens envoyés par le serveur les remplacent.

[Histoire](https://histoire.dev) montre les composants de `packages/ui`, en clair et en sombre, sur http://localhost:6006. Chacun a sa page, `<Nom>.story.svelte`, à côté de lui :

```bash
pnpm exec moon run ui:stories
```

La première fois, cette commande installe aussi le Chromium de Playwright. Sans lui, Histoire affiche « No tests ». Les tests sont dans l’onglet Tests, filtre « All ».

Les couleurs ont deux niveaux. Un thème (`--theme-…`) donne ses gammes de couleurs, ses polices et ses arrondis. Les tokens (`tokens.css`) en tirent le rôle de chaque valeur, et le mode clair ou sombre choisit un côté de `light-dark()`. Toutes les couleurs sont écrites en `oklch()`, sauf dans l’icône et le manifeste, que d’autres logiciels que le navigateur lisent.

Pour ajouter un thème : un fichier dans `packages/ui/src/styles/themes`, importé dans `ThemeHead`, son fond de page dans `packages/ui/src/themes.ts`, son nom dans `packages/contract/src/preferences` et son libellé dans `PreferenceForm`. Les tests vérifient qu’il donne toutes les valeurs attendues.

Les textes sont dans le dossier `messages` de chaque fonctionnalité, et dans celui de `shared` pour le reste du site : un fichier par langue, sans bibliothèque. Un texte absent d’une langue fait échouer la vérification des types. Les pluriels, les nombres et les dates viennent de `Intl`. `packages/ui` ne contient aucun texte : il reçoit ses libellés.

La langue suit l’ordre de préférence du navigateur (`Accept-Language`), sauf si le menu du compte en impose une. Sans langue connue, c’est l’anglais. Les textes anglais sont écrits en anglais britannique. L’adresse d’une page ne change pas avec la langue : un lien partagé s’ouvre dans celle de son lecteur. Le serveur écrit les dates en UTC, et le navigateur les met à son fuseau horaire.

Pour ajouter une langue : son code dans `packages/contract/src/preferences`, son nom dans `PreferenceForm`, et un fichier dans chaque dossier `messages`. Les types signalent ce qui manque.

Après une modification du schéma, générer, relire et committer la migration ; elle est appliquée au démarrage :

```bash
pnpm --dir apps/api exec drizzle-kit generate
```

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

La publication ci-dessus est limitée à l’interface loopback de la machine. Le conteneur écoute sur le port 3000, exécute `USER node`, et son healthcheck interroge `/api/health`. L’import de `/data/library` démarre après l’écoute HTTP sans la bloquer. Seules les dépendances de production sont installées dans l’image.

### Créer un compte

Le mot de passe est demandé dans le terminal, jamais passé en argument :

```bash
podman exec -it pukapuk puka user:create alice
```

Il n’y a pas d’inscription publique. Un administrateur gère les autres comptes dans le menu du compte, « Utilisateurs » : il en voit la liste, en crée, en supprime et change leur mot de passe. Pour en nommer un :

```bash
podman exec pukapuk puka user:admin alice
```

Chacun change son mot de passe dans le menu du compte, « Mon compte » : ses autres appareils sont alors déconnectés. Pour un mot de passe oublié :

```bash
podman exec -it pukapuk puka user:password alice
```

### Déposer et importer des médias

La structure attendue est `/data/library/<Titre de l’album>/<fichiers>`. Depuis un dossier local `library` contenant les dossiers d’albums :

```bash
podman exec pukapuk mkdir -p /data/library
podman cp ./library/. pukapuk:/data/library/
podman exec pukapuk puka library:import
```

Les originaux ne sont jamais modifiés. Les WebP, vignettes et MP4 H.264/AAC `+faststart` sont écrits dans `/data/derived`, et SQLite dans `/data/db/gallery.sqlite`. JPEG, PNG, WebP, HEIC, MP4 et MOV sont pris en charge. Un fichier illisible est journalisé sans arrêter les autres imports.

### Refaire les dérivés

Après une mise à jour qui change la conversion des photos ou des vidéos, relancer la conversion de toute la bibliothèque. Les liens, favoris et couvertures ne changent pas :

```bash
podman exec pukapuk puka library:reprocess
```

### Exploitation

```bash
podman logs --follow pukapuk
podman stop pukapuk
podman start pukapuk
```

### Corbeille

Les suppressions déplacent les originaux et dérivés vers `trash` sous des noms `<uuid>-<nom original>`. Si l'écriture en base échoue après le déplacement, les fichiers sont automatiquement remis en place. Par défaut, la corbeille ne se vide pas toute seule. Avec `TRASH_RETENTION_DAYS=30`, le serveur supprime chaque nuit, définitivement, ce qui y est depuis plus de 30 jours. Sinon, purgez les entrées plus anciennes que l'âge minimal choisi (30 jours par défaut) avec

```bash
podman exec pukapuk puka trash:purge      # entrées de plus de 30 jours
podman exec pukapuk puka trash:purge 7    # âge minimal de 7 jours
```

Pour restaurer un média supprimé par erreur avant la purge, remettez son original dans `/data/library/<Titre de l'album>/` puis relancez `library:import` : les dérivés sont régénérés et l'album retrouve son média.

Conserver le volume `pukapuk-data` dans les sauvegardes : il contient les originaux, les dérivés et les sessions. Ne pas reconstruire le conteneur avec des médias ou des secrets dans le contexte de build ; `.containerignore` exclut notamment `.env*`, `/data`, les builds et les caches.

### Garder les photos dans un bucket S3

Par défaut, tout est dans `/data`. Avec `S3_BUCKET`, les originaux, les dérivés et la corbeille vont dans un bucket privé, chez Amazon ou chez un service compatible (Cloudflare R2, Backblaze B2, Scaleway, MinIO…) :

```bash
podman run --detach --name pukapuk \
  --publish 127.0.0.1:3000:3000 \
  --volume pukapuk-data:/data \
  --env S3_BUCKET=mes-photos \
  --env S3_ENDPOINT=https://s3.fr-par.scw.cloud \
  --env S3_REGION=fr-par \
  --env S3_ACCESS_KEY_ID \
  --env S3_SECRET_ACCESS_KEY \
  pukapuk:latest
```

La clé doit pouvoir lister, lire, écrire et supprimer dans ce bucket. Pour Amazon, `S3_ENDPOINT` est inutile.

- **Le volume `/data` reste nécessaire** : il contient la base SQLite (comptes, albums, favoris) et les fichiers en cours de traitement. Il faut donc aussi le sauvegarder.
- Le bucket reste privé : les photos passent par l’application, qui vérifie la session.
- L’import fonctionne pareil : déposer les fichiers sous `library/<Titre de l’album>/` dans le bucket, puis lancer la commande d’import.
- Un fichier de plus de 5 Gio supprimé ou restauré transite par le serveur, car S3 ne sait pas le copier en une fois.

Pour y passer une galerie existante :

1. Sauvegarder `/data`, puis redémarrer le conteneur avec les variables ci-dessus et le même volume. Les photos ne s’affichent plus jusqu’à la fin de la copie.
2. Copier les fichiers. Les photos reviennent au fur et à mesure :

   ```bash
   podman exec pukapuk puka storage:migrate
   ```

3. Vérifier la galerie, puis libérer le volume :

   ```bash
   podman exec pukapuk puka storage:migrate --remove-local
   ```

La commande reprend où elle en était si elle est interrompue. Elle n’écrase jamais un original, ne touche pas à la base, et ne supprime rien du volume tant qu’un seul fichier manque dans le bucket. Attendre la fin avant de supprimer des photos ou des albums. Dans la corbeille, l’âge des fichiers repart de la copie.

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

`WEB_ALLOWED_HOSTS` contient des noms d’hôte séparés par des virgules, sans port. Sans proxy de confiance, `TRUST_PROXY=false` supprime les en-têtes forwarded fournis par le client. Les requêtes dont le Host n’est pas autorisé reçoivent 403. Nest refuse les modifications venant d’un autre site et envoie les en-têtes de sécurité, pour l’API comme pour les pages.

## Configuration

| Variable                                   | Défaut                                             | Rôle                                                             |
| ------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------- |
| `NODE_ENV`                                 | `development`                                      | `production` active le montage SSR dans Nest et le cookie Secure |
| `PORT`                                     | `3000`                                             | Port HTTP unique en production                                   |
| `HOST`                                     | `127.0.0.1` hors conteneur, `0.0.0.0` dans l’image | Interface d’écoute                                               |
| `DATA_DIR`                                 | `/data`                                            | Originaux, dérivés et SQLite                                     |
| `MAX_UPLOAD_BYTES`                         | `8 * 1024 ** 3` (8 Gio), maximum `1024 ** 4`       | Taille maximale de chaque fichier envoyé                         |
| `CONVERSION_THREADS`                       | `1`                                                | Cœurs utilisés par une conversion ; plus, c’est plus rapide      |
| `TRASH_RETENTION_DAYS`                     | aucun                                              | Vide la corbeille chaque nuit au-delà de cet âge                 |
| `S3_BUCKET`                                | aucun                                              | Garde photos et vidéos dans ce bucket plutôt que dans `DATA_DIR` |
| `S3_ENDPOINT`                              | Amazon                                             | Adresse d’un autre service compatible S3                         |
| `S3_REGION`                                | `us-east-1`                                        | Région du bucket (`auto` pour Cloudflare R2)                     |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | aucun                                              | Clé d’accès au bucket, obligatoire avec `S3_BUCKET`              |
| `API_ORIGIN`                               | dérivée de `PORT`                                  | Origine HTTP appelée par le SSR Astro                            |
| `WEB_DIST_DIR`                             | `apps/web/dist` résolu depuis l’API                | Build Astro à monter                                             |
| `WEB_ALLOWED_HOSTS`                        | vide                                               | Hosts acceptés, en plus de `127.0.0.1` et `localhost`            |
| `TRUST_PROXY`                              | `false`                                            | Autorise les en-têtes forwarded d’un proxy de confiance          |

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
pnpm exec moon run :lint :typecheck :test :build
```

Parcours complets, après avoir installé une fois les navigateurs :

```bash
pnpm --dir apps/e2e exec playwright install chromium webkit
```

```bash
pnpm exec moon run e2e:e2e
```

Comportement des composants, dans leurs stories (`onTest`) :

```bash
pnpm exec moon run ui:test-stories
```

Le serveur de test crée des données jetables dans `apps/e2e/test-results` et un proxy HTTPS local, nécessaire au cookie `Secure`. Les contrôles à faire à la main sont dans [TESTING.md](TESTING.md), l’accessibilité dans [OPQUAST.md](OPQUAST.md), les décisions et ce qui reste à faire dans [PROGRESS.md](PROGRESS.md).

### Images de référence

La CI photographie chaque story et les pages principales, en clair et en sombre, puis les compare à `apps/e2e/visual/references`. Elle échoue si une image change. Pour voir et accepter le changement, lancer `Update screenshots` dans l’onglet Actions, en choisissant sa branche : le workflow y ajoute les nouvelles images, et la pull request montre l’avant et l’après. Si le changement n’était pas voulu, corriger le code, puis relancer le workflow.

Une nouvelle story est photographiée d’office. Une nouvelle page s’ajoute dans `apps/e2e/visual/pages.spec.ts`.

Le texte se dessine autrement d’un ordinateur à l’autre, donc les images viennent toujours du conteneur de la CI. Avec Dagger, le même résultat s’obtient sur sa machine :

```bash
dagger api call screenshots export --path=apps/e2e/visual/references
```

La CI et la publication des versions sont décrites dans [RELEASING.md](RELEASING.md).
