import type { AuthenticationModuleOptions } from "@nestjs/authentication";
import type { ConfigType } from "@nestjs/config";

import type { appConfig } from "../../../config/app.config.js";

export const createAuthenticationOptions = (
  config: ConfigType<typeof appConfig>,
): AuthenticationModuleOptions => ({
  session: {
    cookie: {
      secure: config.isProduction,
      sameSite: "lax",
    },
  },
});
