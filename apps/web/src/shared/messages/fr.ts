import type { SiteMessages } from "./en";

export const fr: SiteMessages = {
  skipToContent: "Aller au contenu",
  mainNavigation: "Navigation principale",
  albums: "Albums",
  favorites: "Favoris",
  users: "Utilisateurs",
  accountMenu: (username) => `Menu du compte ${username}`,
  myAccount: "Mon compte",
  backToAlbums: "Retour aux albums",
  close: "Fermer",
  notFound: {
    title: "Introuvable",
    message: "Cet album ou ce média n’existe pas, ou n’existe plus.",
  },
  failure: {
    title: "La page n’a pas pu s’afficher",
    message: "Réessayez dans un instant.",
  },
  seeAlbums: "Voir les albums",
};
