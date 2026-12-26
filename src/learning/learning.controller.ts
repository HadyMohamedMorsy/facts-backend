import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Res,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { AnyFilesInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import {
  isViewOnly,
  removeSubmissionFiles,
  SUBMISSION_FILE_PREFIX,
  submissionUpload,
} from "src/curriculum/lesson-files";
import { ActiveUser } from "src/shared/decorators/active-user.decorator";
import { Auth } from "src/shared/decorators/auth.decorator";
import { AuthType } from "src/shared/enum/global-enum";
import { decodeOriginalName } from "src/shared/global-api/uploads/file-name";
import {
  CommentDto,
  NoteDto,
  ProgressDto,
  QuizAnswersDto,
  SubmitAssignmentDto,
} from "./dto/learning.dto";
import { LearningService } from "./learning.service";

@Controller("learning")
export class LearningController {
  constructor(private readonly service: LearningService) {}

  @Get("files/:lessonId/:file")
  @Auth(AuthType.None)
  async file(
    @Param("lessonId", ParseIntPipe) lessonId: number,
    @Param("file") file: string,
    @Headers("authorization") authorization: string,
    @Res() res: Response,
  ) {
    const { path, name } = await this.service.lessonFile(lessonId, file, authorization);
    if (!isViewOnly(path)) return res.download(path, name);
    res.set({ "Cache-Control": "no-store", "Content-Disposition": "inline" });
    res.sendFile(path);
  }

  @Post("assignments/:lessonId/files")
  @UseInterceptors(AnyFilesInterceptor(submissionUpload))
  async uploadSubmissionFiles(
    @ActiveUser("sub") userId: number,
    @Param("lessonId", ParseIntPipe) lessonId: number,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const refs = (files ?? []).map(f => SUBMISSION_FILE_PREFIX + f.filename);
    try {
      if (!refs.length) throw new BadRequestException("No files were uploaded");
      await this.service.assertGated(+userId, lessonId, "assignment");
    } catch (e) {
      removeSubmissionFiles(refs);
      throw e;
    }
    return files.map((file, i) => ({
      name: refs[i],
      original_name: decodeOriginalName(file.originalname),
    }));
  }

  @Put("assignments/:lessonId")
  async submit(
    @ActiveUser("sub") userId: number,
    @Param("lessonId", ParseIntPipe) lessonId: number,
    @Body() body: SubmitAssignmentDto,
  ) {
    return { data: await this.service.submit(+userId, lessonId, body) };
  }

  @Put("quizzes/:lessonId")
  async submitQuiz(
    @ActiveUser("sub") userId: number,
    @Param("lessonId", ParseIntPipe) lessonId: number,
    @Body() body: QuizAnswersDto,
  ) {
    return { data: await this.service.submitQuiz(+userId, lessonId, body) };
  }

  @Get("submissions/:id/files/:file")
  async submissionFile(
    @ActiveUser("sub") userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Param("file") file: string,
    @Res() res: Response,
  ) {
    const { path, name } = await this.service.submissionFile(+userId, id, file);
    res.download(path, name);
  }

  @Get("tasks")
  async tasks(@ActiveUser("sub") userId: number) {
    return { data: await this.service.tasks(+userId) };
  }

  @Get("certificates")
  async certificates(@ActiveUser("sub") userId: number) {
    return { data: await this.service.certificates(+userId) };
  }

  @Get("certificates/:code")
  @Auth(AuthType.None)
  async certificate(@Param("code") code: string) {
    return { data: await this.service.certificate(code) };
  }

  @Get("dashboard")
  async dashboard(@ActiveUser("sub") userId: number) {
    return { data: await this.service.dashboard(+userId) };
  }

  @Get("enrollment/:slug")
  async enrollment(@ActiveUser("sub") userId: number, @Param("slug") slug: string) {
    return { data: await this.service.enrollment(+userId, slug) };
  }

  @Get("course/:slug")
  async course(@ActiveUser("sub") userId: number, @Param("slug") slug: string) {
    return { data: await this.service.course(+userId, slug) };
  }

  @Put("lessons/:id/read")
  async markRead(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.markRead(+userId, id) };
  }

  @Put("lessons/:id/answers")
  async answerLesson(
    @ActiveUser("sub") userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: QuizAnswersDto,
  ) {
    return { data: await this.service.answerLesson(+userId, id, body) };
  }

  @Put("progress")
  async progress(@ActiveUser("sub") userId: number, @Body() body: ProgressDto) {
    return { data: await this.service.saveProgress(+userId, body) };
  }

  @Get("lessons/:id/notes")
  async notes(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.listNotes(+userId, id) };
  }

  @Post("notes")
  async addNote(@ActiveUser("sub") userId: number, @Body() body: NoteDto) {
    return { data: await this.service.addNote(+userId, body) };
  }

  @Delete("notes/:id")
  async deleteNote(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.deleteNote(+userId, id) };
  }

  @Get("lessons/:id/comments")
  async comments(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.listComments(+userId, id) };
  }

  @Post("comments")
  async addComment(@ActiveUser("sub") userId: number, @Body() body: CommentDto) {
    return { data: await this.service.addComment(+userId, body) };
  }

  @Delete("comments/:id")
  async deleteComment(@ActiveUser("sub") userId: number, @Param("id", ParseIntPipe) id: number) {
    return { data: await this.service.deleteComment(+userId, id) };
  }
}
