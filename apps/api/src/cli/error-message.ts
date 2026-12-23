export function errorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Unknown error";
  }
  const cause = error.cause;
  if (
    cause instanceof Error &&
    cause.message.length > 0 &&
    !error.message.includes(cause.message)
  ) {
    return `${error.message}: ${cause.message}`;
  }
  return error.message;
}
