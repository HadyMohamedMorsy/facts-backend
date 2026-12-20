import { Body, Controller, Get, Param, ParseIntPipe, Put, Query } from "@nestjs/common";
import { ActiveUser } from "src/shared/decorators/active-user.decorator";
import { GradeDto } from "./dto/learning.dto";
import { TeachingService } from "./teaching.service";

@Controller("teaching")
export class TeachingController {
  constructor(private readonly service: TeachingService) {}

  @Get("courses")
  async courses(@ActiveUser("sub") userId: number) {
    return { data: await this.service.courses(+userId) };
  }

  @Get("students")
  async students(@ActiveUser("sub") userId: number, @Query("educationId") educationId?: string) {
    return { data: await this.service.students(+userId, +educationId || undefined) };
  }

  @Get("comments")
  async comments(
    @ActiveUser("sub") userId: number,
    @Query("educationId") educationId?: string,
    @Query("skip") skip?: string,
  ) {
    return {
      data: await this.service.lessonComments(+userId, +educationId || undefined, +skip || 0),
    };
  }

  @Get("submissions")
  async submissions(
    @ActiveUser("sub") userId: number,
    @Query("educationId") educationId?: string,
    @Query("status") status?: string,
    @Query("skip") skip?: string,
  ) {
    return {
      data: await this.service.listSubmissions(+userId, {
        educationId: +educationId || undefined,
        status,
        skip: +skip || 0,
      }),
    };
  }

  @Put("submissions/:id")
  async grade(
    @ActiveUser("sub") userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: GradeDto,
  ) {
    return { data: await this.service.grade(+userId, id, body) };
  }
}
