# Branches et versions

| Branche                 | Rôle                                                           | Ce qui peut y être fusionné                        |
| ----------------------- | -------------------------------------------------------------- | -------------------------------------------------- |
| `main`                  | La version en service                                          | `final/*`                                          |
| `develop`               | La prochaine version                                           | Les branches de travail, et `main`                 |
| `release/*`, `hotfix/*` | Une version à l’essai, avec une image candidate                | Des correctifs, jamais les nouveautés de `develop` |
| `final/*`               | Une version finalisée, qui attend d’être fusionnée dans `main` | Rien                                               |

GitHub bloque tout le reste, voir [Réglages du dépôt](#réglages-du-dépôt). Partout, une pull request demande une `CI` verte.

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

1. Dans l’onglet Actions, lancer `Start release` sur `develop`. Changesets calcule la version suivante. Le workflow crée la branche `release/1.2.0`, publie `v1.2.0-rc.0` et son image, puis ouvre une pull request en brouillon qui suit la release : candidate en cours, changements et prochaine étape.
2. Essayer l’image `:rc`. Pour corriger, partir de `release/1.2.0` et ouvrir une pull request vers elle, avec un changeset : sa fusion publie la candidate suivante. Avec un changeset vide, rien ne change pour les utilisateurs et aucune candidate n’est publiée.
3. Dans l’onglet Actions, lancer `Finalize release`, sans choisir de branche : il trouve la release en cours. `final/1.2.0` remplace `release/1.2.0`, et une pull request s’ouvre vers `main`.
4. La fusionner. `v1.2.0` et son image sont publiées, puis une pull request ramène `main` dans `develop`. Elle se fusionne seule quand la CI est verte ; en cas de conflit, le faire à la main.

Une seule release peut être en cours. Un correctif urgent commence par une branche `hotfix/*` créée à la main depuis `main`, puis suit les étapes 2 à 4. Si une release est aussi en cours, choisir la branche au moment de lancer `Finalize release`.

| Workflow           | Lancement                                    | Branche                         |
| ------------------ | -------------------------------------------- | ------------------------------- |
| `Start release`    | à la main                                    | `develop`                       |
| `Publish release`  | à chaque fusion, ou à la main pour réessayer | `release/*`, `hotfix/*`, `main` |
| `Finalize release` | à la main                                    | au choix                        |

Le résultat de chaque étape est écrit en haut de la page de son workflow.

### Changer d’avis après la finalisation

`final/1.2.0` ne change plus. Pour corriger encore, rouvrir la release au commit d’avant, puis supprimer la branche finale :

```bash
git fetch origin
git push origin origin/final/1.2.0^:refs/heads/release/1.2.0
git push origin --delete final/1.2.0
```

## Réglages du dépôt

À faire une fois, dans cet ordre, avec le compte propriétaire. S’arrêter si une commande échoue : sans la règle de `main`, la deuxième la laisserait supprimer après une fusion.

```bash
for name in main develop release final; do gh api -X POST repos/{owner}/{repo}/rulesets --input .github/rulesets/$name.json || break; done
```

```bash
gh api -X PATCH repos/{owner}/{repo} -F allow_auto_merge=true -F delete_branch_on_merge=true
```

```bash
gh api -X PUT repos/{owner}/{repo}/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true
```

- Règles des branches : pas de fusion sans `CI` verte, pas de push direct ni forcé, `main` et `develop` ne se suppriment pas et `final/*` ne change pas. Les fichiers s’importent aussi dans Settings > Rules > Rulesets > Import a ruleset.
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
