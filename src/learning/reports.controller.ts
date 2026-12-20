import { Controller, Get, Query } from "@nestjs/common";
import { ActiveUser } from "src/shared/decorators/active-user.decorator";
import { parseRange, ReportsService } from "./reports.service";

@Controller("reports")
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get("overview")
  async overview(
    @ActiveUser("sub") userId: number,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("educationId") educationId?: string,
  ) {
    return {
      data: await this.service.overview(+userId, parseRange(from, to), +educationId || undefined),
    };
  }

  @Get("courses")
  async courses(
    @ActiveUser("sub") userId: number,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return { data: await this.service.courses(+userId, parseRange(from, to)) };
  }

  @Get("learners")
  async learners(@ActiveUser("sub") userId: number, @Query("educationId") educationId?: string) {
    return { data: await this.service.learners(+userId, +educationId || undefined) };
  }
}
