import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { AnyFilesInterceptor } from "@nestjs/platform-express";
import { ActiveUser } from "src/shared/decorators/active-user.decorator";
import { Auth } from "src/shared/decorators/auth.decorator";
import { Roles } from "src/shared/decorators/roles.decorator";
import { AuthType } from "src/shared/enum/global-enum";
import { decodeOriginalName } from "src/shared/global-api/uploads/file-name";
import { CurriculumService } from "./curriculum.service";
import { InstructorsDto, LessonDto, ReorderDto, SectionDto } from "./dto/curriculum.dto";
import { LESSON_FILE_PREFIX, lessonUpload } from "./lesson-files";

const STAFF = [
  "CEO",
  "TECH_SUPPORT",
  "STORE_MANAGER",
  "SUPER_ADMIN",
  "CONTENT_MANAGER",
  "SYSTEM_ADMIN",
];
const EDITORS = [...STAFF, "INSTRUCTOR"];

@Controller("curriculum")
export class CurriculumController {
  constructor(private readonly service: CurriculumService) {}

  @Get("front/:slug")
  @Auth(AuthType.None)
  async forSite(@Param("slug") slug: string) {
    return { data: await this.service.getForSite(slug) };
  }

  @Post("files")
  @Roles(...EDITORS)
  @UseInterceptors(AnyFilesInterceptor(lessonUpload))
  uploadFiles(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException("No files were uploaded");
    return files.map(file => ({
      name: LESSON_FILE_PREFIX + file.filename,
      original_name: decodeOriginalName(file.originalname),
    }));
  }

  @Get("instructors")
  @Roles(...STAFF)
  async instructors() {
    return { data: await this.service.listInstructors() };
  }

  @Get(":educationId")
  @Roles(...EDITORS)
  async forAdmin(
    @ActiveUser("sub") userId: number,
    @Param("educationId", ParseIntPipe) educationId: number,
  ) {
    return { data: await this.service.getForAdmin(+userId, educationId) };
  }

  @Post("section")
  @Roles(...EDITORS)
  async createSection(@ActiveUser("sub") userId: number, @Body() body: SectionDto) {
    return { data: await this.service.saveSection(+userId, body) };
  }

  @Put("section")
  @Roles(...EDITORS)
  async updateSection(@ActiveUser("sub") userId: number, @Body() body: SectionDto) {
    return { data: await this.service.saveSection(+userId, body) };
  }

  @Post("lesson")
  @Roles(...EDITORS)
  async createLesson(@ActiveUser("sub") userId: number, @Body() body: LessonDto) {
    return { data: await this.service.saveLesson(+userId, body) };
  }

  @Put("lesson")
  @Roles(...EDITORS)
  async updateLesson(@ActiveUser("sub") userId: number, @Body() body: LessonDto) {
    return { data: await this.service.saveLesson(+userId, body) };
  }

  @Delete("section/:id")
  @Roles(...EDITORS)
  async deleteSection(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.deleteSection(+userId, id) };
  }

  @Delete("lesson/:id")
  @Roles(...EDITORS)
  async deleteLesson(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.deleteLesson(+userId, id) };
  }

  @Put("reorder")
  @Roles(...EDITORS)
  async reorder(@ActiveUser("sub") userId: number, @Body() body: ReorderDto) {
    return { data: await this.service.reorder(+userId, body.type, body.ids) };
  }

  @Put("instructors")
  @Roles(...STAFF)
  async setInstructors(@Body() body: InstructorsDto) {
    return { data: await this.service.setInstructors(body.educationId, body.instructorIds) };
  }
}
