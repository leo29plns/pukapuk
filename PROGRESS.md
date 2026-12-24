# Progression

## État courant

- Les albums sont identifiés par leur UUID. Les routes publiques utilisent `/api/albums/:id`, `/api/favorites` et `/favoris`, et les pages utilisent `/albums/[albumId]`.
- Les anciennes migrations sont conservées sans réécriture. La migration courante retire l’ancien identifiant texte tout en préservant les albums, médias, favoris, couvertures et historique.
- Les icônes Tabler sont lues depuis les SVG au build dans `Icon.astro`. La police par défaut est `-apple-system, system-ui, sans-serif`, sans fichier de police ou preload.
- La mosaïque propose l’ajout direct, la sélection, la couverture et la suppression. La page d’édition ne contient plus les anciennes sections d’envoi et de gestion des médias.
- Le bouton « Ajouter » ouvre directement le sélecteur avec JavaScript. Sans JavaScript, le champ natif `multiple` et le même bouton restent utilisables. Les tuiles portent la progression, les erreurs, l’annulation et le nouvel essai.
- Les métadonnées EXIF sont lues avec `exifreader` `4.58.0`. Les dates sont normalisées en ISO et la date du fichier reste le repli. Un HEIC provenant réellement d’un iPhone reste à vérifier sur appareil.

## Vérifications effectuées

Commande exécutée depuis la racine :

```bash
pnpm exec moon run \
  tools:lint tools:typecheck tools:test \
  shared:lint shared:typecheck shared:test shared:build \
  test-data:lint test-data:typecheck test-data:test test-data:build \
  api:lint api:typecheck api:test api:build \
  web:lint web:typecheck web:test web:build \
  e2e:lint e2e:typecheck \
  --force --output-style stream
```

Résultat : **21 tâches terminées**, avec **40 tests API**, **49 tests web**, **15 tests shared** et **4 tests test-data**. Les builds API et web, `astro check`, les typages et Biome passent. Les erreurs journalisées pendant les tests de fichiers corrompus sont intentionnelles.

Les tests de composants ciblés passent également avec **8 tests**. Les scénarios Playwright n’ont pas été exécutés après les derniers changements ; aucune réussite navigateur complète n’est revendiquée.

## Décisions et blocages

- **Nest CLI** : `12.0.15` refuse TypeScript `7.0.2` avec « The installed TypeScript version (7.0.2) does not expose the programmatic compiler API that the Nest CLI requires ». Sans rétrogradation ni contournement, `api:dev`, `api:dev-compile`, `api:build` et `scripts/copy-assets.mjs` sont conservés. La copie des migrations reste donc nécessaire avec cette chaîne.
- **Moon** : les tâches appellent directement `biome`, `tsc`, `vitest`, `astro` et `playwright`, sans `pnpm exec`. Les binaires locaux ont été vérifiés par les tâches non navigateur ci-dessus.
- **Dagger et CI** : le CLI Dagger est absent et le démon Docker est inaccessible lors de la vérification (`Cannot connect to the Docker daemon`). Aucun module Dagger, lockfile ou workflow CI n’a été généré. Il faudra une machine avec un moteur de conteneur fonctionnel pour retenter `dagger init` et valider le module.
- **Appareils réels** : Safari iOS, Chrome Android, VoiceOver, zoom 200 %, scans QR physiques et envoi HEIC/MOV depuis la photothèque d’un iPhone restent à contrôler manuellement.

## Prochaines vérifications

1. Exécuter la suite Playwright complète sur les profils prévus après les changements d’interface.
2. Ajouter les captures `toHaveScreenshot()` et la couverture mosaïque/historique lorsque les navigateurs sont disponibles.
3. Exécuter les scénarios `@axe-core/playwright` et remédier aux non-conformités consignées dans `OPQUAST.md`, sans présenter un audit automatique comme une conformité complète.
4. Retenter Dagger et la CI uniquement avec un moteur disponible, puis vérifier un vrai HEIC et les parcours sur appareils physiques.
