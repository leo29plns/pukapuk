import type { User } from "@pukapuk/shared/identity";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: User;
  }
}
