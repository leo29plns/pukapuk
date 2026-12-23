export interface ApiOriginEnvironment {
  API_ORIGIN?: string | undefined;
  PORT?: string | number | undefined;
}

export function resolveApiOrigin(env: ApiOriginEnvironment): string {
  const configuredOrigin = env.API_ORIGIN?.trim();
  if (configuredOrigin) {
    return configuredOrigin;
  }
  const port = String(env.PORT ?? "").trim() || "3000";
  return `http://127.0.0.1:${port}`;
}
