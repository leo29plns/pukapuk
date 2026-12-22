# Progress

## Fait

- Phases 1 et 2 terminées : outillage du monorepo et contrat partagé zod/types/URL.
- Phase 3 terminée : configuration validée, SQLite et migrations, utilisateurs, hash scrypt, sessions SQLite persistantes, login/logout/me, santé, protection d’origine et throttling.
- Phase 4 terminée : import idempotent SHA-256, albums et slugs stables, photos WebP orientées, vignettes, contrat vidéo H.264/AAC `+faststart`, routes médias avec Range `206`/`416` et favoris isolés par utilisateur.
- Commande `user:create <username>` fonctionnelle avec mot de passe lu sur stdin et contexte Nest sans serveur HTTP.
- Commande `library:import` fonctionnelle ; le serveur lance aussi l’import après `listen()` sans le bloquer.
- Toolchains moon configurées avec Node.js `26.15.1` et pnpm `12.30.1`.

## Reste à faire

- Phase 5 : layout Astro, CSS, connexion, albums et mosaïque.
- Phase 6 : visionneuse, reels et QR codes.
- Phase 7 : SSR dans NestJS, Containerfile et documentation d’exploitation.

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
- Conserver la prise en charge Astro/Svelte par défaut de Biome pour le moment ; le support HTML expérimental complet sera réévalué en phase 5.

## Fichiers des phases 1 à 3

- Racine : configurations du workspace, des outils et des hooks, `README.md` et `PROGRESS.md`.
- Contrat partagé : `packages/shared/` et configurations TypeScript dans `packages/tsconfig/`.
- API : `apps/api/src/{config,database,users,auth,health,cli}/`, `app.module.ts`, `main.ts`, migrations SQL et `scripts/copy-assets.mjs`.
- Tests API : `apps/api/test/`, configurations du paquet et `apps/api/moon.yml`.
- Phase 4 : `apps/api/src/{library,gallery,media}/`, migration `003-library.sql`, CLI `library-import.ts` et tests d’intégration de la galerie.

## Vérifications

- `node --version` : `v26.15.1` ; `pnpm --version` : `12.30.1`.
- `pnpm install` et `pnpm install --frozen-lockfile` : réussis.
- Phase 1 : 3 tâches moon terminées ; mauvais message de commit rejeté après lint-staged par `subject-empty` et `type-empty`.
- Phase 2 : `pnpm exec moon run shared:typecheck shared:test shared:build shared:lint --force --output-style stream` : 4 tâches et 11 tests réussis.
- Phase 3 : `pnpm exec moon run api:typecheck api:test api:build api:lint --force --output-style stream` : 5 tâches et 9 tests réussis.
- Phase 3 : création CLI réelle réussie et doublon refusé ; session acceptée après fermeture puis redémarrage de l’application sur le même fichier SQLite.
- Phase 4 : les 11 tâches moon des outils, du contrat partagé et de l’API passent ; 29 tests racine, dont 18 tests API dans 7 fichiers. Les tests utilisent de vrais PNG/JPEG sharp et vérifient l’orientation EXIF, les Range et les favoris HTTP.
- Phase 4 : build puis double exécution réelle de `dist/cli/library-import.js` : `1 imported`, puis `1 skipped`, avec originaux inchangés et deux dérivés WebP.
- Phase 4 : le processeur vidéo est testé avec un exécutable factice et une vraie vignette sharp ; les arguments H.264/AAC/`+faststart` sont vérifiés.

## Points non vérifiés

- `astro check`, `svelte-check` et le support complet Astro/Svelte seront vérifiés en phases 5 et 6.
- La conversion d’un vrai HEIC avec `heif-convert`, ainsi que l’exécution réelle de ffmpeg/ffprobe, reste non vérifiée : les binaires et les paquets système correspondants sont absents du sandbox. Le contrat vidéo est testé avec un exécutable factice.
- Le tag de l’image Node Bookworm, le build du conteneur et son démarrage avec des volumes vide et rempli restent à tester en phase 7.
- Les essais mobiles, clavier, lecteur d’écran et QR réels restent à effectuer avec les fonctionnalités correspondantes.
