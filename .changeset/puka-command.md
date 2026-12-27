---
"pukapuk": minor
---

Toutes les commandes d’administration se lancent avec `puka <commande>` dans le conteneur, et remplacent les anciens chemins `node apps/api/dist/…cli.js`. La nouvelle commande `puka storage:migrate` copie une galerie existante vers un bucket S3, puis libère le volume avec `--remove-local`
