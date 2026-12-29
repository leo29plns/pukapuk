# Branches et versions

| Branche                 | Rôle                                            | Ce qui peut y être fusionné                                                 |
| ----------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| `main`                  | La version en service                           | `release/*` et `hotfix/*`, une fois finalisées                              |
| `develop`               | La prochaine version                            | Les branches de travail, et `main`                                          |
| `release/*`, `hotfix/*` | Une version à l’essai, avec une image candidate | Des correctifs, jamais les nouveautés de `develop`. Rien une fois finalisée |

La CI refuse tout le reste. GitHub bloque la fusion vers `main` et `develop` sans `CI` verte, voir [Réglages du dépôt](#réglages-du-dépôt).

Une branche de travail ou un correctif se fusionne au choix : commit de fusion, squash ou rebase. Avec un squash, le titre de la pull request peut devenir le message de commit : l’écrire selon la même norme.

Entre `main` et les autres branches permanentes, il faut un commit de fusion, sinon Git ne sait plus ce qu’elles ont en commun. GitHub l’impose vers `main`. Au retour de `main` dans `develop`, la fusion automatique s’en charge ; en cas de conflit, choisir « Create a merge commit ».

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

1. Dans l’onglet Actions, lancer `Start release` sur `develop`. Changesets calcule la version suivante. Le workflow crée la branche `release/1.2.0`, publie `v1.2.0-rc.0` et son image, puis ouvre une pull request en brouillon vers `main`, qui suit la release : candidate en cours, changements et prochaine étape.
2. Essayer l’image `:rc`. Pour corriger, partir de `release/1.2.0` et ouvrir une pull request vers elle, avec un changeset : sa fusion publie la candidate suivante. Avec un changeset vide, rien ne change pour les utilisateurs et aucune candidate n’est publiée.
3. Dans l’onglet Actions, lancer `Finalize release`, sans choisir de branche : il trouve la release en cours et y écrit la version finale. La même pull request devient prête à fusionner, et rien ne doit plus entrer dans `release/1.2.0`.
4. Dans cette pull request, cliquer sur « Approve workflows to run », puis la fusionner quand la CI est verte. `v1.2.0` et son image sont publiées, puis une pull request ramène `main` dans `develop`. Approuver aussi ses workflows : elle se fusionne ensuite seule quand la CI est verte. En cas de conflit, le faire à la main.

GitHub demande ces deux approbations pour toute pull request ouverte ou modifiée par un workflow. Seuls une GitHub App ou un jeton personnel les éviteraient.

Une seule release peut être en cours. Un correctif urgent commence par une branche `hotfix/*` créée à la main depuis `main`, puis suit les étapes 2 à 4. Si une release est aussi en cours, choisir la branche au moment de lancer `Finalize release`.

| Workflow           | Lancement                                        | Branche                         |
| ------------------ | ------------------------------------------------ | ------------------------------- |
| `Start release`    | à la main                                        | `develop`                       |
| `Publish release`  | à chaque changement, ou à la main pour réessayer | `release/*`, `hotfix/*`, `main` |
| `Finalize release` | à la main                                        | au choix                        |

`Update screenshots` n’a pas de rapport avec les versions : il met à jour les [images de référence](README.md#images-de-référence).

Le résultat de chaque étape est écrit en haut de la page de son workflow.

### Changer d’avis après la finalisation

Pour corriger encore, recréer la branche au commit d’avant la version finale. Une nouvelle pull request s’ouvre alors :

```bash
git fetch origin
git branch reouverte origin/release/1.2.0^
git push origin --delete release/1.2.0
git push origin reouverte:refs/heads/release/1.2.0
git branch -D reouverte
```

## Réglages du dépôt

À faire une fois, dans cet ordre, avec le compte propriétaire. S’arrêter si une commande échoue : sans la règle de `main`, la deuxième la laisserait supprimer après une fusion.

```bash
for name in main develop; do gh api -X POST repos/{owner}/{repo}/rulesets --input .github/rulesets/$name.json || break; done
```

```bash
gh api -X PATCH repos/{owner}/{repo} -F allow_auto_merge=true -F delete_branch_on_merge=true
```

```bash
gh api -X PUT repos/{owner}/{repo}/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true
```

- Règles des branches : pas de fusion sans `CI` verte, pas de push direct ni forcé, `main` et `develop` ne se suppriment pas. `release/*` et `hotfix/*` n’ont pas de règle, car les workflows doivent y écrire la version : ne pas y fusionner une pull request dont la CI est rouge. Une erreur ne peut pas atteindre `main`, dont la CI refuse une version qui n’est pas finalisée. Les fichiers s’importent aussi dans Settings > Rules > Rulesets > Import a ruleset.
- Fusions : `main` n’accepte que les commits de fusion. Les branches fusionnées sont supprimées, et la fusion automatique attend la CI.
- Actions : les workflows peuvent ouvrir des pull requests. Sinon, le workflow échoue en le demandant ; lancer ensuite `Publish release` sur la branche indiquée ouvre la pull request, sans rien publier de nouveau.

GitHub n’applique ces règles à un dépôt privé qu’avec un abonnement payant.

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
