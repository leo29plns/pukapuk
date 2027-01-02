import type { IdentityMessages } from "./en";

export const fr: IdentityMessages = {
  username: "Nom d’utilisateur",
  usernameHint:
    "Des lettres, des chiffres, et les signes « . », « _ » et « - ».",
  password: "Mot de passe",
  showPassword: "Afficher le mot de passe",
  currentPassword: "Mot de passe actuel",
  newPassword: "Nouveau mot de passe",
  changePassword: "Changer le mot de passe",
  login: {
    title: "Connexion",
    welcome: "Bonjour !",
    submit: "Se connecter",
    errors: {
      credentials: "Nom d’utilisateur ou mot de passe incorrect.",
      throttle: "Trop de tentatives. Attendez une minute avant de réessayer.",
      unavailable: "La connexion est momentanément indisponible. Réessayez.",
      logout: "La déconnexion a échoué. Réessayez.",
    },
  },
  logout: "Déconnexion",
  account: {
    signedInAs: "Compte",
    passwordHint: (minimum) =>
      `Au moins ${minimum} caractères. Vos autres appareils seront déconnectés.`,
    changed:
      "Votre mot de passe est changé. Vos autres appareils devront se reconnecter.",
    errors: {
      password: "Le mot de passe actuel est incorrect.",
      length: (minimum) =>
        `Le nouveau mot de passe doit avoir entre ${minimum} et 256 caractères.`,
      throttle: "Trop de tentatives. Attendez une minute avant de réessayer.",
      unavailable: "Le mot de passe n’a pas pu être changé. Réessayez.",
    },
  },
  users: {
    list: "Comptes",
    back: "Retour aux utilisateurs",
    you: "(vous)",
    admin: "Admin",
    createdOn: "Créé le",
    new: "Nouveau compte",
    create: "Créer le compte",
    passwordHint: (minimum) =>
      `Au moins ${minimum} caractères. Chacun peut ensuite le changer dans « Mon compte ».`,
    resetHint: (minimum, username) =>
      `Au moins ${minimum} caractères. Les appareils de ${username} seront déconnectés.`,
    delete: "Supprimer le compte",
    deleteQuestion: (username) => `Supprimer le compte ${username} ?`,
    deleteHint: (username) =>
      `${username} ne pourra plus se connecter et perdra ses favoris. Les albums et les photos restent.`,
    deleteConfirm: "Je veux supprimer ce compte",
    deleteFinal: "Cette action est définitive.",
    done: {
      created: "Le compte est créé.",
      password: "Le mot de passe est changé.",
      deleted: "Le compte est supprimé.",
    },
    errors: {
      username:
        "Le nom d’utilisateur ne peut contenir que des lettres, des chiffres, et les signes « . », « _ » et « - ».",
      length: (minimum) =>
        `Le mot de passe doit avoir entre ${minimum} et 256 caractères.`,
      taken: "Ce nom d’utilisateur est déjà pris.",
      unavailable: "L’action a échoué. Réessayez.",
    },
  },
};
