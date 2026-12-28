import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import type { User } from "@pukapuk/contract/identity";

/** Runs after the guard that reads the session, which finds the user again. */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<{ user?: User }>();
    if (user?.isAdmin !== true) {
      throw new ForbiddenException("Only administrators manage the accounts");
    }
    return true;
  }
}
