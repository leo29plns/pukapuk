import type { User } from "@pukapuk/shared";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: User;
  }
}
