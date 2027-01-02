# Progression

## Fait

- API : comptes et sessions, albums, imports, envois en flux, conversions photo et vidéo, favoris, corbeille. Un média dont la conversion a échoué peut être relancé depuis sa tuile.
- Site : albums, mosaïque, viewer, reels, favoris, QR codes, gestion des albums, thème, mode et langue. Tout fonctionne aussi sans JavaScript.
- Tests : unitaires et intégration (Vitest), parcours et accessibilité (Playwright et axe) sur WebKit mobile, Chromium mobile et ordinateur.
- Conteneur : image construite et lancée avec un volume vide, création de compte, import d’un JPEG et d’un HEIC, arrêt propre.
- CI Dagger 1.0, versions et images : voir [RELEASING.md](RELEASING.md).

## Reste à faire

- Contrôles sur appareils réels : voir [TESTING.md](TESTING.md). Safari iOS est le plus important : la CI teste WebKit sous Linux, pas Safari.
- Lignes « non conforme » de [OPQUAST.md](OPQUAST.md).

## Décisions

- Les albums sont identifiés par leur UUID, pour que les QR codes survivent à un renommage. Un QR code mène toujours à l’album, même créé depuis les favoris.
- Les favoris se parcourent dans `/favourites/…`. Un média retiré des favoris renvoie vers son adresse dans l’album.
- La suppression déplace les fichiers dans `trash`, sinon l’import suivant les recréerait.
- TypeScript reste en 6 : Nest CLI et `astro check` utilisent l’API de compilation, absente de la version 7.
- Les tâches moon passent par `pnpm exec`, qui trouve les binaires locaux sans configurer de toolchain.
- Télémétrie : coupée pour les trois outils qui en envoient, moon (`.moon/workspace.yml`), Astro (`apps/web/moon.yml`) et Dagger (`DO_NOT_TRACK` dans les workflows). L’application n’en envoie aucune. Sur votre machine, définir aussi `DO_NOT_TRACK=1` avant d’appeler Dagger, et `ASTRO_TELEMETRY_DISABLED=1` avant d’appeler Astro sans moon.
- Les versions communes sont dans le `catalog` de `pnpm-workspace.yaml`.
- `first.css` est chargée avant les autres feuilles : elle fixe l’ordre des couches et active les transitions de page. La toute première navigation, cache vide, peut se faire sans transition.
- `security.allowedDomains` d’Astro accepte tout hôte, car `WebRuntime` refuse déjà les hôtes inconnus selon `WEB_ALLOWED_HOSTS`.
- `page-transitions` bloque le premier affichage (`blocking="render"`) : chargé plus tard, il manquait `pagereveal` et aucune image ne se déplaçait d’une page à l’autre.
- Polices : Albert Sans, et Parkinsans pour les grands titres, en WOFF2 servis par l’application. Les icônes Tabler sont intégrées au HTML pendant le build. Les cartes sont la seule demande faite à un serveur extérieur, voir plus bas.
- Cartes : Leaflet et les images d’OpenStreetMap, sans compte ni clé. Rien n’est demandé avant qu’une carte soit à l’écran. OpenStreetMap reçoit alors l’adresse IP, l’adresse du site sans la page, et la zone affichée ; jamais les photos ni leurs coordonnées exactes. L’en-tête `Referer` est envoyé pour ces seules images, car OpenStreetMap l’exige.
- Les coordonnées et les réglages de l’appareil sont lus dans l’original et gardés dans la base. Ils restent absents des fichiers convertis. Au démarrage, le serveur complète les médias déjà présents, sans les convertir de nouveau.
- Légendes et petits mots : un seul texte par photo, vidéo ou album, commun à tous les comptes. Le dernier enregistré remplace le précédent. Ils sont dans la base, pas dans les fichiers.
- Un album va de la plus ancienne photo à la plus récente. Le tri inverse se règle dans son menu et vaut pour tous les comptes. Les favoris gardent leur ordre.
- Dans le viewer, changer de photo ne change pas de page : seules les images glissent, puis les commandes sont reprises de la page suivante. Le serveur reste ainsi le seul à connaître le HTML.
- `favicon.ico` est fabriqué pendant le build à partir de `favicon.svg`.
- Bibliothèques externes : `exifreader` pour les métadonnées, `leaflet` pour les cartes, `uqr` pour les QR codes, `sharp` pour les images. Node n’a pas d’équivalent.

- Une seule version pour toute l’application, portée par la racine, l’API et le site grâce à `fixed` de Changesets. Les autres paquets ne sont jamais publiés et n’ont pas de version suivie.
- Changesets ne met pas ses fichiers en forme : il appelle `pnpm exec @biomejs/biome`, qui n’existe pas. Biome passe au commit et dans la CI.
- Le test des reels retire `loop` sous WebKit : le lecteur Linux de Playwright se fige sur une vidéo en boucle. La boucle reste à vérifier sur Safari.

## Modules Nest

Utilisés :

- `@nestjs/authentication`, `config`, `drizzle`, `platform-node`, `throttler`, `testing` et `cli`.
- `@nestjs/storage` : sert les fichiers convertis, avec lecture partielle et cache, et parle à S3 quand `S3_BUCKET` est défini. Sur le disque, il ne fait que lire les originaux, car il ne sait pas renommer un dossier d’album entier. Les deux rangements passent les mêmes tests (`library-storage.test.ts`).
- `@nestjs/terminus` : `/api/health` contrôle la base et signale un disque rempli à plus de 95 %.
- `@nestjs/schedule` : vidage de la corbeille, seulement si `TRASH_RETENTION_DAYS` est défini.
- Intégrés à Nest : protection CSRF, en-têtes de sécurité, validation par schéma zod.

Écartés, faute de besoin :

- `@nestjs/mail` : les comptes n’ont pas d’adresse e-mail et rien n’est envoyé. Il servira si on ajoute la réinitialisation du mot de passe.
- `@nestjs/authorization` : le seul droit particulier est celui des administrateurs, qui gèrent les comptes.
- `@nestjs/bullmq` : demande un serveur Redis ou PostgreSQL. La file de conversion est déjà conservée dans SQLite.
- `@nestjs/cache-manager`, `cqrs`, `event-emitter`, `http-client`, `i18n`, `swagger`, `serve-static` : l’API n’envoie aucun texte à traduire, un seul client, aucun appel extérieur depuis le serveur.
