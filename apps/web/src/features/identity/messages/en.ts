export const en = {
  username: "Username",
  usernameHint: "Letters, digits, and the signs “.”, “_” and “-”.",
  password: "Password",
  showPassword: "Show the password",
  currentPassword: "Current password",
  newPassword: "New password",
  changePassword: "Change the password",
  login: {
    title: "Sign in",
    welcome: "Hello!",
    submit: "Sign in",
    errors: {
      credentials: "Wrong username or password.",
      throttle: "Too many attempts. Wait a minute before trying again.",
      unavailable: "Signing in is not possible right now. Try again.",
      logout: "Signing out failed. Try again.",
    },
  },
  logout: "Sign out",
  account: {
    signedInAs: "Signed in as",
    passwordHint: (minimum: number) =>
      `At least ${minimum} characters. Your other devices will be signed out.`,
    changed:
      "Your password is changed. Your other devices will have to sign in again.",
    errors: {
      password: "The current password is wrong.",
      length: (minimum: number) =>
        `The new password must have between ${minimum} and 256 characters.`,
      throttle: "Too many attempts. Wait a minute before trying again.",
      unavailable: "The password could not be changed. Try again.",
    },
  },
  users: {
    list: "Accounts",
    back: "Back to users",
    you: "(you)",
    admin: "Admin",
    createdOn: "Created on",
    new: "New account",
    create: "Create the account",
    passwordHint: (minimum: number) =>
      `At least ${minimum} characters. They can then change it in “My account”.`,
    resetHint: (minimum: number, username: string) =>
      `At least ${minimum} characters. The devices of ${username} will be signed out.`,
    delete: "Delete the account",
    deleteQuestion: (username: string) => `Delete the account ${username}?`,
    deleteHint: (username: string) =>
      `${username} will no longer be able to sign in and will lose their favourites. The albums and photos stay.`,
    deleteConfirm: "I want to delete this account",
    deleteFinal: "This cannot be undone.",
    done: {
      created: "The account is created.",
      password: "The password is changed.",
      deleted: "The account is deleted.",
    },
    errors: {
      username:
        "The username can only have letters, digits, and the signs “.”, “_” and “-”.",
      length: (minimum: number) =>
        `The password must have between ${minimum} and 256 characters.`,
      taken: "This username is already taken.",
      unavailable: "The action failed. Try again.",
    },
  },
};

export type IdentityMessages = typeof en;
