export const en = {
  skipToContent: "Skip to content",
  mainNavigation: "Main navigation",
  albums: "Albums",
  favorites: "Favourites",
  users: "Users",
  accountMenu: (username: string) => `Account menu for ${username}`,
  myAccount: "My account",
  backToAlbums: "Back to albums",
  close: "Close",
  notFound: {
    title: "Not found",
    message: "This album or item does not exist, or no longer does.",
  },
  failure: {
    title: "This page could not be shown",
    message: "Try again in a moment.",
  },
  seeAlbums: "See the albums",
};

export type SiteMessages = typeof en;
