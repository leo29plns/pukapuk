# Progress

## Fait

- Phases 1 et 2 terminées : outillage du monorepo et contrat partagé zod/types/URL.
- Phase 3 terminée : configuration validée, SQLite et migrations, utilisateurs, hash scrypt, sessions SQLite persistantes, login/logout/me, santé, protection d’origine et throttling.
- Commande `user:create <username>` fonctionnelle avec mot de passe lu sur stdin et contexte Nest sans serveur HTTP.
- Toolchains moon configurées avec Node.js `26.15.1` et pnpm `12.30.1`.

## Reste à faire

- Phase 4 : import de la bibliothèque, albums, médias, Range et favoris.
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
- Conserver la prise en charge Astro/Svelte par défaut de Biome pour le moment ; le support HTML expérimental complet sera réévalué en phase 5.

## Fichiers des phases 1 à 3

- Racine : configurations du workspace, des outils et des hooks, `README.md` et `PROGRESS.md`.
- Contrat partagé : `packages/shared/` et configurations TypeScript dans `packages/tsconfig/`.
- API : `apps/api/src/{config,database,users,auth,health,cli}/`, `app.module.ts`, `main.ts`, migrations SQL et `scripts/copy-assets.mjs`.
- Tests API : `apps/api/test/`, configurations du paquet et `apps/api/moon.yml`.

## Vérifications

- `node --version` : `v26.15.1` ; `pnpm --version` : `12.30.1`.
- `pnpm install` et `pnpm install --frozen-lockfile` : réussis.
- Phase 1 : 3 tâches moon terminées ; mauvais message de commit rejeté après lint-staged par `subject-empty` et `type-empty`.
- Phase 2 : `pnpm exec moon run shared:typecheck shared:test shared:build shared:lint --force --output-style stream` : 4 tâches et 11 tests réussis.
- Phase 3 : `pnpm exec moon run api:typecheck api:test api:build api:lint --force --output-style stream` : 5 tâches et 9 tests réussis.
- Phase 3 : création CLI réelle réussie et doublon refusé ; session acceptée après fermeture puis redémarrage de l’application sur le même fichier SQLite.

## Points non vérifiés

- `astro check`, `svelte-check` et le support complet Astro/Svelte seront vérifiés en phases 5 et 6.
- La conversion d’un vrai HEIC avec la version Bookworm de `libheif-examples`, ainsi que ffmpeg/ffprobe, reste à tester en phase 4. Les binaires ne sont pas installés dans le sandbox initial.
- Le tag de l’image Node Bookworm, le build du conteneur et son démarrage avec des volumes vide et rempli restent à tester en phase 7.
- Les essais mobiles, clavier, lecteur d’écran et QR réels restent à effectuer avec les fonctionnalités correspondantes.
