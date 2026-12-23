import { SignInService } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";

/** Signs out the current opaque session. */
@Injectable()
export class Logout {
  constructor(private readonly signInService: SignInService) {}

  async execute(): Promise<void> {
    await this.signInService.signOut();
  }
}
