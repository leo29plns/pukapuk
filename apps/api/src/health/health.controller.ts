import { Public } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";

@Controller("api/health")
export class HealthController {
  @Public()
  @Get()
  health(): { status: string } {
    return { status: "ok" };
  }
}
