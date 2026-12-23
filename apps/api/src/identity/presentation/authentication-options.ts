import type { AuthenticationModuleOptions } from "@nestjs/authentication";

import type { AppConfig } from "../../config/app-config.js";

export const createAuthenticationOptions = (
  config: AppConfig,
): AuthenticationModuleOptions => ({
  session: {
    cookie: {
      secure: config.isProduction,
      sameSite: "lax",
    },
  },
  password: {
    logN: config.passwordLogN,
  },
});
