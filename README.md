# Pukapuk

Galerie photo et vidéo privée, mobile first.

## Prérequis

- Node.js `26.15.1`
- pnpm `12.30.1`, installable avec `npm install --global pnpm@12.30.1`

## Installation et vérifications

```bash
pnpm install --frozen-lockfile
pnpm exec moon run tools:lint tools:typecheck tools:test
```

Les dépendances sont épinglées dans `package.json` et `pnpm-lock.yaml`. La configuration pnpm refuse les versions publiées depuis moins de 14 jours.

## Hooks Git

Le script `prepare` installe husky. Le hook `pre-commit` exécute lint-staged et Biome sur les fichiers indexés. Le hook `commit-msg` impose le format Conventional Commits avec commitlint.

## État

La phase 1, consacrée au monorepo et à l’outillage, est terminée. L’avancement, les décisions et les vérifications détaillées sont consignés dans `PROGRESS.md`.
