# Opquast et accessibilité

## Référentiel et méthode

Référentiel de référence : [Opquast Qualité numérique, version 5 — 245 règles](https://checklists.opquast.com/fr/qualite-numerique/), avec WCAG 2.2 AA en complément.

Les statuts ci-dessous distinguent la preuve statique des contrôles manuels. `conforme (statique)` ne signifie pas validation sur appareil. `non conforme` signale une lacune ou une preuve WCAG manquante ; `sans objet` signifie que la règle ne correspond pas au parcours actuel. Aucune conformité globale n’est déclarée.

## Règles Opquast applicables

| N°      | Règle                                                                         | Statut                          | Preuve ou limite                                                                                                                                                                       |
| ------- | ----------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 69      | Chaque champ a une étiquette propre dans le code source.                      | conforme (statique)             | Les champs de connexion, de création, de renommage et d’upload sont enveloppés dans des `label` ; les préférences utilisent `fieldset` et `legend`.                                    |
| 70      | Les informations complémentaires sont associées aux champs.                   | conforme (statique)             | `autocomplete`, `required`, `accept` et les indications natives sont portés par les champs ou leur `label`.                                                                            |
| 71      | L’étiquette indique si la saisie est obligatoire.                             | non conforme                    | Les attributs `required` sont présents, mais les libellés visibles ne mentionnent pas explicitement l’obligation dans `LoginPanel.astro`, `NewAlbumForm.astro` et `AlbumEditor.astro`. |
| 74      | L’étiquette indique les limites de caractères lorsque nécessaire.             | non conforme                    | `maxlength="200"` et les limites de connexion existent, mais leur nombre n’est pas affiché dans les libellés.                                                                          |
| 77      | L’étiquette est visuellement rattachée au champ.                              | conforme (statique)             | Les `label` enveloppants et les groupes `fieldset` conservent la proximité visuelle native.                                                                                            |
| 79–81   | Les champs rejetés, les raisons et la conservation des saisies sont indiqués. | non conforme                    | Les erreurs de création/renommage sont génériques et ne sont pas associées au champ ; la valeur n’est pas toujours conservée après un échec.                                           |
| 82      | Les messages d’erreur sont dans la langue du formulaire.                      | conforme (statique)             | Les messages d’interface et d’erreur sont en français.                                                                                                                                 |
| 85      | La soumission annonce la réussite ou l’échec.                                 | non conforme                    | La redirection native de l’upload vers l’album ne produit pas de message de réussite ; les tuiles enrichies annoncent leurs propres états.                                             |
| 86      | Les données attendues sont annoncées au début d’un processus complexe.        | conforme (statique)             | Le champ d’upload identifie « Photos et vidéos » et les formats acceptés sont expliqués en cas de refus.                                                                               |
| 87–89   | Étapes, étape courante et retour dans un processus complexe.                  | sans objet                      | L’ajout et le renommage sont des actions simples, pas un processus multi-étapes.                                                                                                       |
| 97      | L’autocomplétion est signalée dans le code source.                            | conforme (statique)             | `autocomplete="username"`, `current-password` et `off` sont présents selon les champs.                                                                                                 |
| 98      | Les boutons désactivés ne sont pas masqués aux lecteurs d’écran.              | conforme (statique)             | Les contrôles sont désactivés sans être retirés du DOM pendant une requête.                                                                                                            |
| 116–118 | Alternatives des images décoratives, images-liens et images informatives.     | conforme (statique)             | Les vignettes décoratives ont `alt=""` ; les médias et liens de la mosaïque/viewer ont des libellés textuels.                                                                          |
| 130     | La langue principale est indiquée dans la page.                               | conforme (statique)             | `BaseLayout.astro` rend `<html lang="fr">` ; les tests de layout couvrent ce rendu.                                                                                                    |
| 182     | Contraste suffisant avec l’arrière-plan.                                      | non conforme — preuve manquante | Quelques diagnostics de contraste existent, mais la mesure WCAG complète sur tous les états n’a pas été exécutée.                                                                      |
| 187     | Le texte n’est pas remplacé par une image de mise en forme.                   | conforme (statique)             | Les titres, libellés et messages sont du HTML ; les images sont des médias ou des icônes.                                                                                              |
| 234–235 | Titres hiérarchisés et listes balisées.                                       | conforme (statique)             | Les pages ont un `h1`, les sections utilisent `h2`, et la mosaïque utilise `ul`/`li` avec `nav` natif.                                                                                 |

## Compléments WCAG 2.2 AA

- **Pause toujours disponible (2.2.2)** : `controls` natif est présent sur les vidéos du viewer et des reels ; le test de composant vérifie ce rendu.
- **Messages de statut (4.1.3)** : les régions `role="status"` sont présentes pour les reels, le QR, les uploads, la sélection et les préférences.
- **Mouvement réduit (2.3.3)** : les styles `prefers-reduced-motion` et le comportement JavaScript sont présents ; la validation visuelle reste manuelle.
- **Contraste (1.4.3)** : reste à mesurer sur tous les écrans, feuilles et modes, y compris les contrôles sur média.

## Audit automatisé et validation manuelle

`@axe-core/playwright` `4.14.1` est une dépendance de développement exacte de `apps/e2e`. Le fichier `apps/e2e/tests/accessibility.spec.ts` prévoit les audits WCAG 2 A/AA, 2.1 AA et 2.2 AA sur :

- l’index et la feuille « Nouvel album » ;
- la mosaïque et les feuilles de renommage, suppression et QR ;
- le viewer photo et les reels.

Ces scénarios n’ont pas été exécutés dans cette passe, faute de navigateurs disponibles ; aucun résultat axe n’est revendiqué. La vérification manuelle avec VoiceOver sur un iPhone réel reste obligatoire avant toute déclaration de conformité.
