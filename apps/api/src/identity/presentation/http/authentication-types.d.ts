import type { User } from "@pukapuk/contract/identity";

declare module "@nestjs/authentication" {
  interface AuthenticationTypes {
    user: User;
  }
}
