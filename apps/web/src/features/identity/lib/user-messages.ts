import { PASSWORD_MIN_LENGTH } from "@pukapuk/contract/identity";

import { identityMessages } from "../messages";

/** What the last action on the accounts did, if the address tells it. */
export function userMessage(
  url: URL,
  locale: string,
): { tone: "danger" | "success"; text: string } | undefined {
  const t = identityMessages(locale).users;
  const error = url.searchParams.get("error");
  if (error !== null) {
    const errors: Record<string, string> = {
      ...t.errors,
      length: t.errors.length(PASSWORD_MIN_LENGTH),
    };
    return { tone: "danger", text: errors[error] ?? t.errors.unavailable };
  }
  const successes: Record<string, string> = t.done;
  const text = successes[url.searchParams.get("done") ?? ""];
  return text === undefined ? undefined : { tone: "success", text };
}
