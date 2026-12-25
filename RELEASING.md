# Branches et versions

| Branche                 | Rôle                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `main`                  | La version en service. Reçoit seulement `release/*` et `hotfix/*` |
| `develop`               | La prochaine version. Reçoit les branches de travail              |
| `release/*`, `hotfix/*` | Préparent une version, avec une image candidate à chaque push     |

`main` et `develop` n’acceptent que des pull requests dont le contrôle `CI` est vert.

## Version

Changesets calcule la version d’après les changements décrits. L’application, l’API et le site ont toujours la même : un changement dans l’un des trois fait avancer les trois.

## Proposer un changement

1. Partir de `develop`.
2. Décrire le changement avec `pnpm changeset`, en choisissant `pukapuk`, ou `@pukapuk/api` et `@pukapuk/web` s’il ne concerne que le serveur ou le site. Le texte finit dans `CHANGELOG.md` : l’écrire pour les utilisateurs. Si rien ne change pour eux, utiliser `pnpm changeset --empty`.
3. Ouvrir la pull request vers `develop`.

La CI refuse un message de commit hors norme ou une pull request sans changeset. Tous ces contrôles se lancent aussi sur votre machine :

```bash
export DO_NOT_TRACK=1
dagger check
dagger api call pull-request --base=origin/develop --head="$(git branch --show-current)"
```

## Sortir une version

1. Dans l’onglet Actions, lancer `Start release` sur `develop`. Changesets calcule la version suivante. Le workflow crée la branche `release/1.2.0`, puis publie `v1.2.0-rc.0` et son image.
2. Essayer l’image `:rc`. Corriger par des pull requests vers `release/1.2.0`, avec un changeset : chacune publie la candidate suivante.
3. Dans l’onglet Actions, lancer `Finalize release` en choisissant la branche `release/1.2.0`. La version devient `1.2.0` et une pull request s’ouvre vers `main`.
4. La fusionner **avec un commit de fusion**, pas un squash. `v1.2.0` et son image sont publiées.
5. Fusionner, de la même façon, la pull request qui ramène `main` dans `develop`.

Un correctif urgent commence par une branche `hotfix/*` créée à la main depuis `main`, puis suit les étapes 2 à 5.

| Workflow           | Lancement                                                 | Branche                         |
| ------------------ | --------------------------------------------------------- | ------------------------------- |
| `Start release`    | à la main                                                 | `develop`                       |
| `Publish release`  | à chaque push, ou à la main pour réessayer après un échec | `release/*`, `hotfix/*`, `main` |
| `Finalize release` | à la main                                                 | `release/*`, `hotfix/*`         |

Par défaut, GitHub interdit aux workflows d’ouvrir une pull request. Le résultat du workflow donne alors le lien pour l’ouvrir soi-même. Pour l’autoriser : Settings > Actions > General > Allow GitHub Actions to create and approve pull requests.

## Images

| Version       | Tags                     |
| ------------- | ------------------------ |
| `v1.2.0-rc.0` | `1.2.0-rc.0`, `rc`       |
| `v1.2.0`      | `1.2.0`, `1.2`, `latest` |

Les images vont sur `ghcr.io/leo29plns/pukapuk`, sans rien configurer. Pour Docker Hub, ajouter dans Settings > Secrets and variables > Actions :

- les variables `IMAGE` (`docker.io/compte/pukapuk`) et `REGISTRY_USERNAME` ;
- le secret `REGISTRY_PASSWORD`, un jeton d’accès Docker Hub.

Créer d’abord le dépôt privé sur Docker Hub : un dépôt créé par un push peut être public.

## Modifier la CI

Le module est dans `.dagger/modules/ci/src`. Après chaque changement, même sans nouvelle fonction, lancer `dagger generate` et committer les fichiers produits : ils contiennent les numéros de ligne.

Dagger garde chaque étape en cache sur la machine où tourne son moteur. Les outils (ffmpeg, navigateurs) sont installés avant la copie du code, donc un commit ne les retélécharge pas. Les machines de GitHub repartent de zéro à chaque fois : conserver le cache entre deux exécutions a été mesuré et ne fait rien gagner, car le restaurer prend autant de temps que refaire le travail. Pour en profiter en CI, il faudrait un moteur permanent (`DAGGER_ENGINE`), sur un serveur ou chez Dagger Cloud.

Les tests de navigateur tournent à quatre en parallèle. Chaque navigateur a son propre compte, pour que ses favoris ne gênent pas les autres.
