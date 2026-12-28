import { PASSWORD_MIN_LENGTH } from "@pukapuk/contract/identity";

const errors: Record<string, string> = {
  username:
    "Le nom d’utilisateur ne peut contenir que des lettres, des chiffres, et les signes « . », « _ » et « - ».",
  length: `Le mot de passe doit avoir entre ${PASSWORD_MIN_LENGTH} et 256 caractères.`,
  taken: "Ce nom d’utilisateur est déjà pris.",
};

const successes: Record<string, string> = {
  created: "Le compte est créé.",
  password: "Le mot de passe est changé.",
  deleted: "Le compte est supprimé.",
};

/** What the last action on the accounts did, if the address tells it. */
export function userMessage(
  url: URL,
): { tone: "danger" | "success"; text: string } | undefined {
  const error = url.searchParams.get("error");
  if (error !== null) {
    return {
      tone: "danger",
      text: errors[error] ?? "L’action a échoué. Réessayez.",
    };
  }
  const text = successes[url.searchParams.get("done") ?? ""];
  return text === undefined ? undefined : { tone: "success", text };
}
