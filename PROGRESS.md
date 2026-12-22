# Progress

## Fait

- Création du dépôt et initialisation de la branche `main`.
- Phase 1 terminée : workspace pnpm, versions épinglées, TypeScript strict, Biome, Vitest, moon, husky, lint-staged et commitlint.
- Phase 2 terminée : schémas zod, types inférés, union photo/vidéo, albums, favoris, erreurs API et constructeurs d’URL dans `packages/shared`.
- Toolchains moon configurées avec Node.js `26.15.1` et pnpm `12.30.1`.
- Hooks `pre-commit` et `commit-msg` testés avec un vrai commit au message invalide.

## Reste à faire

- Phase 3 : configuration, base NestJS, authentification et création des utilisateurs.
- Phase 4 : import de la bibliothèque, albums, médias et favoris.
- Phase 5 : layout Astro, CSS, connexion, albums et mosaïque.
- Phase 6 : visionneuse, reels et QR codes.
- Phase 7 : SSR dans NestJS, Containerfile et documentation d’exploitation.

## Décisions

- Livrer directement sur `main`, sans pull request, à la demande du propriétaire du dépôt.
- Résoudre chaque dépendance à sa version stable la plus récente ayant au moins 14 jours, puis l’épingler exactement. `minimumReleaseAge: 20160` et `minimumReleaseAgeStrict: true` appliquent cette règle dans pnpm.
- Conserver `packageManager: pnpm@12.30.1` avec `pmOnFail: ignore` pour éviter le document de boot pnpm dans le lockfile. La toolchain moon continue d’imposer la version de pnpm.
- Après l’échec reproductible de `parse_lock` dans cet environnement, les projets moon concernés déclarent uniquement les toolchains Node et pnpm. Leur cache reste actif ; ce contournement sera réévalué lors d’une mise à jour de moon.
- Ajouter les tâches `dev` et `build` uniquement lorsqu’elles exécutent une implémentation réelle.
- Utiliser `vcs.clientKind` et `linter.rules.preset`, requis par Biome 2.6. Les décorateurs de paramètres sont activés pour NestJS. Les artefacts générés sont exclus sans désactiver de règle de lint.
- Le contrat partagé utilise `durationMs: null` pour les photos, `coverMedia: null` sans couverture et `isVirtual: true` pour l’album Favoris. Aucun chemin disque n’y est exposé.
- Conserver la prise en charge Astro/Svelte par défaut de Biome pour le moment ; le support HTML expérimental complet sera réévalué en phase 5.

## Fichiers des phases 1 et 2

- Racine : configurations du workspace, des outils et des hooks, `README.md` et `PROGRESS.md`.
- moon : `.moon/workspace.yml` et `.moon/toolchains.yml`.
- Configuration TypeScript partagée : `packages/tsconfig/package.json` et `packages/tsconfig/base.json`.
- Contrat partagé : `packages/shared/package.json`, configurations, `src/*.ts` et `test/*.test.ts`.

## Vérifications

- `node --version` : `v26.15.1` ; `pnpm --version` : `12.30.1`.
- `pnpm install` et `pnpm install --frozen-lockfile` : réussis.
- Phase 1 : `pnpm exec moon run tools:lint tools:typecheck tools:test --force --output-style stream` : 3 tâches terminées.
- Phase 1 : `git commit -m "invalid message"` : échec attendu après lint-staged, avec `subject-empty` et `type-empty`.
- Phase 2 : `pnpm exec moon run shared:typecheck shared:test shared:build shared:lint --force --output-style stream` : 4 tâches terminées, 4 fichiers de tests et 11 tests réussis.

## Points non vérifiés

- Les API de NestJS 12, `NodeAdapter`, `StandardSchemaValidationPipe` et du module d’authentification seront vérifiées en phase 3.
- `astro check`, `svelte-check` et le support complet Astro/Svelte seront vérifiés en phases 5 et 6.
- La conversion d’un vrai HEIC avec la version Bookworm de `libheif-examples`, ainsi que ffmpeg/ffprobe, reste à tester en phase 4. Les binaires ne sont pas installés dans le sandbox initial.
- Le tag de l’image Node Bookworm, le build du conteneur et son démarrage avec des volumes vide et rempli restent à tester en phase 7.
- Les essais mobiles, clavier, lecteur d’écran et QR réels restent à effectuer avec les fonctionnalités correspondantes.
