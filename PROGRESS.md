# Progression

## État courant

- Les albums sont identifiés par leur UUID. Les routes publiques utilisent `/api/albums/:id`, `/api/favorites` et `/favoris`, et les pages utilisent `/albums/[albumId]`.
- Les anciennes migrations sont conservées sans réécriture. La migration courante retire l’ancien identifiant texte tout en préservant les albums, médias, favoris, couvertures et historique.
- Les icônes Tabler sont lues depuis les SVG au build dans `Icon.astro`. La police par défaut est `-apple-system, system-ui, sans-serif`, sans fichier de police ou preload.
- La mosaïque propose l’ajout direct, la sélection, la couverture et la suppression. La page d’édition ne contient plus les anciennes sections d’envoi et de gestion des médias.
- Le bouton « Ajouter » ouvre directement le sélecteur avec JavaScript. Sans JavaScript, le champ natif `multiple` et le même bouton restent utilisables. Les tuiles portent la progression, les erreurs, l’annulation et le nouvel essai.
- Les métadonnées EXIF sont lues avec `exifreader` `4.58.0`. Les dates sont normalisées en ISO et la date du fichier reste le repli. Un HEIC provenant réellement d’un iPhone reste à vérifier sur appareil.

## Vérifications effectuées

Commandes exécutées depuis la racine après migration vers Nest CLI :

```bash
# Build API avec migrations copiées
pnpm exec moon run api:build

# nest start --watch (mode dev)
cd apps/api && pnpm exec nest start --watch

# Tâches moon individually
pnpm exec moon run tools:lint tools:typecheck tools:test
pnpm exec moon run shared:lint shared:typecheck shared:test shared:build
pnpm exec moon run test-data:lint test-data:typecheck test-data:test test-data:build
pnpm exec moon run api:lint api:typecheck api:test api:build
pnpm exec moon run web:lint
pnpm exec moon run e2e:lint
```

Résultat : toutes les tâches listées passent, avec **42 tests API**, **15 tests shared** et **4 tests test-data**. `nest build` copie les migrations (`.sql` et `.json`) dans `dist/database/migrations/`. `nest start --watch` compile et démarre l’API sans erreur.

Non vérifié dans ce environnement :

- `web:typecheck`, `web:test`, `web:build`, `e2e:typecheck` échouent avec `astro: command not found` (problème pré-existant de résolution de binaire par Moon dans le sandbox, présent avant ces changements).
- Rechargement à la modification d’un fichier dans `apps/api/src` ou `packages/shared/src` (nécessite un test manuel du mode watch).
- Démarrage de l’API sur une base de données neuve après `api:build`.
- Construction du conteneur (démon Docker inaccessible).

## Décisions et blocages

- **Nest CLI** : `api:dev`, `api:dev-compile` et `scripts/copy-assets.mjs` sont remplacés par `@nestjs/cli` `12.0.15`. Nest CLI exige TypeScript 6 (l’API du compilateur n’est pas exposée en TS 7.0+), donc `apps/api` épingle TypeScript `6.0.3` tandis que le reste du repo utilise TypeScript `7.1.2`. La copie des migrations est configurée dans `apps/api/nest-cli.json` (`assets` dans `compilerOptions`, `watchAssets: true`).
- **Moon** : les tâches appellent directement `biome`, `tsc`, `vitest`, `astro` et `playwright`, sans `pnpm exec`. L’API utilise `pnpm exec nest` car Moon ne résout pas le binaire `nest` de `@nestjs/cli`.
- **Dagger et CI** : le CLI Dagger est absent et le démon Docker est inaccessible lors de la vérification (`Cannot connect to the Docker daemon`). Aucun module Dagger, lockfile ou workflow CI n’a été généré. Il faudra une machine avec un moteur de conteneur fonctionnel pour retenter `dagger init` et valider le module.
- **Appareils réels** : Safari iOS, Chrome Android, VoiceOver, zoom 200 %, scans QR physiques et envoi HEIC/MOV depuis la photothèque d’un iPhone restent à contrôler manuellement.

## Prochaines vérifications

1. Exécuter la suite Playwright complète sur les profils prévus après les changements d’interface.
2. Ajouter les captures `toHaveScreenshot()` et la couverture mosaïque/historique lorsque les navigateurs sont disponibles.
3. Exécuter les scénarios `@axe-core/playwright` et remédier aux non-conformités consignées dans `OPQUAST.md`, sans présenter un audit automatique comme une conformité complète.
4. Retenter Dagger et la CI uniquement avec un moteur disponible, puis vérifier un vrai HEIC et les parcours sur appareils physiques.
