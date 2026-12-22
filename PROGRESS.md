# Progress

## Fait

- Création du dépôt et initialisation de la branche `main`.
- Phase 1 terminée : workspace pnpm, versions épinglées, TypeScript strict, Biome, Vitest, moon, husky, lint-staged et commitlint.
- Toolchains moon configurées avec Node.js `26.15.1` et pnpm `12.30.1`.
- Projet moon racine `tools` avec les tâches `lint`, `typecheck` et `test`, leurs entrées, leurs sorties et la dépendance `test` → `typecheck`.
- Hooks `pre-commit` et `commit-msg` testés avec un vrai commit au message invalide.

## Reste à faire

- Phase 2 : schémas zod, types et constructeurs d’URL dans `packages/shared`.
- Phase 3 : configuration, base NestJS, authentification et création des utilisateurs.
- Phase 4 : import de la bibliothèque, albums, médias et favoris.
- Phase 5 : layout Astro, CSS, connexion, albums et mosaïque.
- Phase 6 : visionneuse, reels et QR codes.
- Phase 7 : SSR dans NestJS, Containerfile et documentation d’exploitation.

## Décisions

- Livrer directement sur `main`, sans pull request, à la demande du propriétaire du dépôt.
- Résoudre les dépendances à leur version stable la plus récente publiée au plus tard le `2026-12-08T20:41:23Z`, puis les épingler exactement. `minimumReleaseAge: 20160` et `minimumReleaseAgeStrict: true` appliquent cette règle dans pnpm.
- Conserver moon `2.6.8`, Biome `2.6.10`, TypeScript `7.0.2`, lint-staged `17.7.0` et `@types/node` `26.6.11`, car les versions plus récentes étaient trop récentes à la date de résolution.
- Conserver `packageManager: pnpm@12.30.1` avec `pmOnFail: ignore` pour éviter le document de boot pnpm dans le lockfile. La toolchain moon continue d’imposer la version de pnpm.
- Désactiver la toolchain JavaScript uniquement pour le projet racine `tools`, après l’échec reproductible de `parse_lock` sur `pnpm-lock.yaml` dans cet environnement. Les tâches utilisent Node et pnpm, leur cache reste actif, et les futurs projets applicatifs conservent la détection JavaScript normale.
- Ne pas créer de fausses tâches `dev` ou `build` pour les applications : leurs `moon.yml` seront ajoutés avec les phases qui implémentent ces projets.
- Utiliser `vcs.clientKind` et `linter.rules.preset`, requis par Biome 2.6. Les décorateurs de paramètres sont activés pour NestJS. Les artefacts générés sont exclus sans désactiver de règle de lint.
- Conserver la prise en charge Astro/Svelte par défaut de Biome pour le moment ; le support HTML expérimental complet sera réévalué en phase 5.

## Fichiers de la phase 1

- Racine : `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.node-version`, `tsconfig.json`, `biome.json`, `vitest.config.ts`, `commitlint.config.ts`, `lint-staged.config.ts`, `moon.yml`, `README.md` et `PROGRESS.md`.
- moon : `.moon/workspace.yml` et `.moon/toolchains.yml`.
- Hooks : `.husky/pre-commit` et `.husky/commit-msg`.
- Configuration TypeScript partagée : `packages/tsconfig/package.json` et `packages/tsconfig/base.json`.

## Vérifications

- `node --version` : `v26.15.1`.
- `pnpm --version` : `12.30.1`.
- `pnpm install` : réussi.
- `pnpm install --frozen-lockfile` : réussi, lockfile à jour et politiques de supply chain validées.
- `pnpm exec biome check .` : réussi, 14 fichiers vérifiés.
- `pnpm exec tsc --noEmit` : réussi.
- `pnpm exec vitest run --passWithNoTests` : réussi ; aucun fichier de test à ce stade de l’initialisation.
- `pnpm exec moon run tools:lint tools:typecheck tools:test --force --output-style stream` : 3 tâches terminées sans utiliser le cache.
- `git commit -m "invalid message"` : échec attendu après exécution de lint-staged ; commitlint a signalé `subject-empty` et `type-empty`, puis husky a bloqué le commit.

## Points non vérifiés

- Les API de NestJS 12, `NodeAdapter`, `StandardSchemaValidationPipe` et du module d’authentification seront vérifiées en phase 3.
- `astro check`, `svelte-check` et le support complet Astro/Svelte seront vérifiés en phases 5 et 6.
- La conversion d’un vrai HEIC avec la version Bookworm de `libheif-examples`, ainsi que ffmpeg/ffprobe, reste à tester en phase 4.
- Le tag de l’image Node Bookworm, le build du conteneur et son démarrage avec des volumes vide et rempli restent à tester en phase 7.
- Les essais mobiles, clavier, lecteur d’écran et QR réels restent à effectuer avec les fonctionnalités correspondantes.
