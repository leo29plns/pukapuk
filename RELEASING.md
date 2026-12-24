# Branches et versions

| Branche                 | Rôle                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| `main`                  | La version en service. Reçoit seulement `release/*` et `hotfix/*` |
| `develop`               | La prochaine version. Reçoit les branches de travail              |
| `release/*`, `hotfix/*` | Préparent une version, avec une image candidate à chaque push     |

`main` et `develop` n’acceptent que des pull requests dont le contrôle `CI` est vert.

## Proposer un changement

1. Partir de `develop`.
2. Décrire le changement avec `pnpm changeset`. Le texte finit dans `CHANGELOG.md` : l’écrire pour les utilisateurs. Si rien ne change pour eux, utiliser `pnpm changeset --empty`.
3. Ouvrir la pull request vers `develop`.

La CI refuse un message de commit hors norme ou une pull request sans changeset. Tous ces contrôles se lancent aussi sur votre machine :

```bash
dagger check
dagger api call pull-request --base=origin/develop --head="$(git branch --show-current)"
```

## Sortir une version

1. Créer `release/1.2` depuis `develop`, puis la pousser. Le workflow `Release` publie `v1.2.0-rc.0` et son image.
2. Essayer l’image `:rc`. Corriger par des pull requests vers `release/1.2`, avec un changeset : chacune publie la candidate suivante.
3. Dans l’onglet Actions, lancer `Release` à la main sur `release/1.2`. La version devient `1.2.0` et une pull request s’ouvre vers `main`.
4. La fusionner **avec un commit de fusion**, pas un squash. `v1.2.0` et son image sont publiées.
5. Fusionner, de la même façon, la pull request qui ramène `main` dans `develop`.

Un correctif urgent suit les mêmes étapes, sur une branche `hotfix/*` créée depuis `main`.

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

Le module est dans `.dagger/modules/ci/src`. Après un changement de fonction, lancer `dagger generate` et committer les fichiers produits.
