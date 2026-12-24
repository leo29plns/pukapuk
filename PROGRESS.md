# Progression

## Fait

- API : comptes et sessions, albums, imports, envois en flux, conversions photo et vidéo, favoris, corbeille. Un média dont la conversion a échoué peut être relancé depuis sa tuile.
- Site : albums, mosaïque, viewer, reels, favoris, QR codes, gestion des albums, thème et mode. Tout fonctionne aussi sans JavaScript.
- Tests : unitaires et intégration (Vitest), parcours et accessibilité (Playwright et axe) sur Chromium mobile et ordinateur.

## Reste à faire

- Contrôles sur appareils réels : voir [TESTING.md](TESTING.md). Safari iOS est le plus important, WebKit n’a pas encore été testé, même automatiquement.
- Lignes « non conforme » de [OPQUAST.md](OPQUAST.md).

## Décisions

- Les albums sont identifiés par leur UUID, pour que les QR codes survivent à un renommage. Un QR code mène toujours à l’album, même créé depuis les favoris.
- Les favoris se parcourent dans `/favoris/…`. Un média retiré des favoris renvoie vers son adresse dans l’album.
- La suppression déplace les fichiers dans `trash`, sinon l’import suivant les recréerait.
- TypeScript reste en 6 : Nest CLI et `astro check` utilisent l’API de compilation, absente de la version 7.
- Les tâches moon passent par `pnpm exec`, qui trouve les binaires locaux sans configurer de toolchain.
- Les versions communes sont dans le `catalog` de `pnpm-workspace.yaml`.
- `first.css` est chargée avant les autres feuilles : elle fixe l’ordre des couches et active les transitions de page. La toute première navigation, cache vide, peut se faire sans transition.
- `security.allowedDomains` d’Astro accepte tout hôte, car `WebRuntime` refuse déjà les hôtes inconnus selon `WEB_ALLOWED_HOSTS`.
- Bibliothèques externes : `exifreader` pour la date de prise de vue, `uqr` pour les QR codes, `sharp` pour les images. Node n’a pas d’équivalent.
