import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { randomBytes } from "crypto";
import { ApplicantEducation } from "src/applicants-education/applicant-education.entity";
import { CourseSection } from "src/curriculum/course-section.entity";
import {
  LESSON_FILE_PREFIX,
  lessonFilePath,
  ownsSubmissionFile,
  removeSubmissionFiles,
  SUBMISSION_FILE_PREFIX,
  submissionFilePath,
} from "src/curriculum/lesson-files";
import { GATED_TYPES, hasCheck, kindOf, Lesson, mustRead } from "src/curriculum/lesson.entity";
import { Education } from "src/educations/education.entity";
import { LEARNER_ROLES } from "src/shared/enum/global-enum";
import { downloadName } from "src/shared/global-api/uploads/file-name";
import { User } from "src/users/user.entity";
import { In, IsNull, Repository } from "typeorm";
import { AssignmentSubmission } from "./assignment-submission.entity";
import {
  CommentDto,
  NoteDto,
  ProgressDto,
  QuizAnswersDto,
  SubmitAssignmentDto,
} from "./dto/learning.dto";
import { Certificate } from "./certificate.entity";
import { cleanAnswers, gradeQuiz, setCompleted } from "./grading";
import { LessonComment } from "./lesson-comment.entity";
import { LessonNote } from "./lesson-note.entity";
import { LessonProgress } from "./lesson-progress.entity";

const AUTHOR = { id: true, firstName: true, lastName: true, avatar: true, role: true };
const COURSE = { id: true, slug: true, content: true, thumbnail: true, featuredImage: true };
const SUBMISSION = {
  id: true,
  answer: true,
  files: true,
  status: true,
  score: true,
  feedback: true,
  gradedAt: true,
  submittedAt: true,
  attempts: true,
  late: true,
  history: true,
  answers: true,
  results: true,
};
const isImage = (file: string) => /\.(jpe?g|png|webp)$/i.test(file);
const DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class LearningService {
  readonly #jwt = new JwtService();

  constructor(
    @InjectRepository(LessonProgress) private readonly progress: Repository<LessonProgress>,
    @InjectRepository(LessonNote) private readonly notes: Repository<LessonNote>,
    @InjectRepository(LessonComment) private readonly comments: Repository<LessonComment>,
    @InjectRepository(Lesson) private readonly lessons: Repository<Lesson>,
    @InjectRepository(CourseSection) private readonly sections: Repository<CourseSection>,
    @InjectRepository(Education) private readonly educations: Repository<Education>,
    @InjectRepository(ApplicantEducation)
    private readonly enrollments: Repository<ApplicantEducation>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(AssignmentSubmission)
    private readonly submissions: Repository<AssignmentSubmission>,
    @InjectRepository(Certificate) private readonly certs: Repository<Certificate>,
  ) {}

  async dashboard(userId: number) {
    const enrollments = await this.enrollments.find({
      where: { createdBy: { id: userId } },
      relations: { education: true },
      select: { id: true, isActive: true, education: COURSE },
      order: { createdAt: "DESC" },
    });
    const ids = enrollments.map(e => e.education?.id).filter(Boolean);
    const totals: { id: number; total: string }[] = ids.length
      ? await this.lessons
          .createQueryBuilder("l")
          .innerJoin("l.section", "s")
          .innerJoin("s.education", "e")
          .select("e.id", "id")
          .addSelect("COUNT(l.id)", "total")
          .where("e.id IN (:...ids)", { ids })
          .groupBy("e.id")
          .getRawMany()
      : [];
    const rows = await this.progress.find({
      where: { user: { id: userId } },
      relations: { lesson: { section: { education: true } } },
      select: {
        id: true,
        completed: true,
        watched: true,
        updatedAt: true,
        lesson: { id: true, section: { id: true, education: { id: true } } },
      },
      order: { updatedAt: "DESC" },
    });

    const courses = enrollments
      .filter(e => e.education)
      .map(({ isActive, education }) => {
        const mine = rows.filter(r => r.lesson.section.education.id === education.id);
        const total = +(totals.find(t => +t.id === education.id)?.total ?? 0);
        const done = mine.filter(r => r.completed).length;
        return {
          ...education,
          isActive,
          total,
          done,
          percent: total ? Math.min(100, Math.round((done * 100) / total)) : 0,
          lastLessonId: mine[0]?.lesson.id ?? null,
          lastSeen: mine[0]?.updatedAt ?? null,
        };
      })
      .sort((a, b) => +b.isActive - +a.isActive || +(b.lastSeen ?? 0) - +(a.lastSeen ?? 0));

    const active = courses.filter(c => c.isActive);
    return {
      stats: {
        enrolled: active.length,
        inProgress: active.filter(c => c.percent > 0 && c.percent < 100).length,
        completed: active.filter(c => c.percent === 100).length,
        watched: rows.reduce((n, r) => n + r.watched, 0),
      },
      courses,
    };
  }

  async tasks(userId: number) {
    const enrollments = await this.enrollments.find({
      where: { createdBy: { id: userId }, isActive: true },
      relations: { education: true },
      select: { id: true, activatedAt: true, updatedAt: true, education: COURSE },
    });
    const courses = enrollments.filter(e => e.education);
    const mine = {
      user: { id: userId },
      lesson: { section: { education: { id: In(courses.map(e => e.education.id)) } } },
    };
    const [lessons, completed, submitted] = await Promise.all([
      this.lessons.find({
        where: mine.lesson,
        relations: { section: { education: true } },
        select: {
          id: true,
          type: true,
          kind: true,
          content: true,
          maxScore: true,
          passScore: true,
          dueDays: true,
          section: { id: true, content: true, education: { id: true } },
        },
        order: { section: { sort: "ASC", id: "ASC" }, sort: "ASC", id: "ASC" },
      }),
      this.progress.find({
        where: { ...mine, completed: true },
        relations: { lesson: true },
        select: { id: true, lesson: { id: true } },
      }),
      this.submissions.find({
        where: mine,
        relations: { lesson: true, gradedBy: true },
        select: {
          id: true,
          gradedBy: AUTHOR,
          status: true,
          score: true,
          feedback: true,
          submittedAt: true,
          gradedAt: true,
          attempts: true,
          late: true,
          lesson: { id: true },
        },
      }),
    ]);
    const done = new Set(completed.map(p => p.lesson.id));
    const passed = new Set(submitted.filter(s => s.status === "passed").map(s => s.lesson.id));
    const submissionOf = new Map(submitted.map(({ lesson, ...s }) => [lesson.id, s]));

    return courses.flatMap(({ education, activatedAt, updatedAt }) => {
      const ordered = lessons.filter(l => l.section.education.id === education.id);
      const locked = lockedLessons(ordered, done, passed);
      const chapters = [...new Set(ordered.map(l => l.section.id))];
      return ordered
        .filter(l => GATED_TYPES.includes(l.type))
        .map(l => ({
          lessonId: l.id,
          type: l.type,
          kind: kindOf(l),
          content: l.content.map(({ title, language_id }) => ({ title, language_id })),
          chapter: chapters.indexOf(l.section.id) + 1,
          section: { id: l.section.id, content: l.section.content },
          course: education,
          maxScore: l.maxScore,
          passScore: l.passScore,
          dueAt: this.#dueAt(activatedAt ?? updatedAt, l.dueDays),
          locked: locked.has(l.id),
          submission: submissionOf.get(l.id) ?? null,
        }));
    });
  }

  async certificates(userId: number) {
    const { courses } = await this.dashboard(userId);
    const finished = courses.filter(c => c.isActive && c.total > 0 && c.done >= c.total);
    if (finished.length) {
      const user = await this.users.findOne({ where: { id: userId } });
      const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username;
      await this.certs
        .createQueryBuilder()
        .insert()
        .values(
          finished.map(c => ({
            code: `FA-${randomBytes(6).toString("hex").toUpperCase()}`,
            name,
            user: { id: userId },
            education: { id: c.id },
          })),
        )
        .orIgnore()
        .execute();
    }
    return this.certs.find({
      where: { user: { id: userId } },
      relations: { education: true },
      select: { id: true, code: true, name: true, issuedAt: true, education: COURSE },
      order: { issuedAt: "DESC" },
    });
  }

  async certificate(code: string) {
    const certificate = await this.certs.findOne({
      where: { code },
      relations: { education: true },
      select: {
        id: true,
        code: true,
        name: true,
        issuedAt: true,
        education: { id: true, slug: true, content: true },
      },
    });
    if (!certificate) throw new NotFoundException("Certificate not found");
    return certificate;
  }

  async enrollment(userId: number, slug: string) {
    const education = await this.educations.findOne({ where: { slug }, select: { id: true } });
    if (!education) throw new NotFoundException("Course not found");
    if (await this.#isStaffOrInstructor(userId, education.id)) return { status: "active" };

    const row = await this.enrollments.findOne({
      where: { createdBy: { id: userId }, education: { id: education.id } },
      select: { id: true, isActive: true },
    });
    return { status: !row ? "none" : row.isActive ? "active" : "pending" };
  }

  async course(userId: number, slug: string) {
    const education = await this.educations.findOne({
      where: { slug },
      relations: { instructors: true },
      select: {
        ...COURSE,
        instructors: { id: true, firstName: true, lastName: true, avatar: true },
      },
    });
    if (!education) throw new NotFoundException("Course not found");
    await this.#assertAccess(userId, education.id);

    const sections = await this.sections.find({
      where: { education: { id: education.id } },
      relations: { lessons: true },
      order: { sort: "ASC", id: "ASC", lessons: { sort: "ASC", id: "ASC" } },
    });
    const rows = await this.progress.find({
      where: { user: { id: userId }, lesson: { section: { education: { id: education.id } } } },
      relations: { lesson: true },
      select: {
        id: true,
        position: true,
        length: true,
        completed: true,
        readAt: true,
        answers: true,
        results: true,
        lesson: { id: true },
      },
    });
    const byLesson = new Map(rows.map(({ lesson, ...p }) => [lesson.id, p]));
    const submitted = await this.submissions.find({
      where: { user: { id: userId }, lesson: { section: { education: { id: education.id } } } },
      relations: { lesson: true },
      select: { ...SUBMISSION, lesson: { id: true } },
    });
    const submissionOf = new Map(submitted.map(({ lesson, ...s }) => [lesson.id, s]));
    const start = await this.#startedAt(userId, education.id);
    const staff = await this.#isStaffOrInstructor(userId, education.id);
    const unread = (lesson: Lesson) =>
      !staff && mustRead(lesson) && !byLesson.get(lesson.id)?.readAt;
    const unanswered = (lesson: Lesson) =>
      !staff && hasCheck(lesson) && !byLesson.get(lesson.id)?.answers;
    const locked = staff
      ? new Set<number>()
      : lockedLessons(
          sections.flatMap(s => s.lessons),
          new Set(rows.filter(r => r.completed).map(r => r.lesson.id)),
          new Set(submitted.filter(s => s.status === "passed").map(s => s.lesson.id)),
        );

    return {
      education,
      sections: sections.map(section => ({
        ...section,
        lessons: section.lessons.map(lesson => ({
          ...(locked.has(lesson.id)
            ? {
                ...lesson,
                postUrl: null,
                content: lesson.content.map(({ title, language_id }) => ({ title, language_id })),
                videoUrl: null,
                attachments: null,
                questions: null,
              }
            : {
                ...lesson,
                videoUrl: unread(lesson) || unanswered(lesson) ? null : lesson.videoUrl,
                questions: lesson.questions?.map(({ correct, ...q }) => q) ?? null,
              }),
          kind: kindOf(lesson),
          locked: locked.has(lesson.id),
          mustRead: !locked.has(lesson.id) && unread(lesson),
          mustAnswer: !locked.has(lesson.id) && unanswered(lesson),
          progress: byLesson.get(lesson.id) ?? null,
          ...(GATED_TYPES.includes(lesson.type)
            ? {
                submission: submissionOf.get(lesson.id) ?? null,
                dueAt: this.#dueAt(start, lesson.dueDays),
              }
            : {}),
        })),
      })),
    };
  }

  async saveProgress(
    userId: number,
    { lessonId, position, length, watched, completed }: ProgressDto,
  ) {
    const lesson = await this.#assertLessonAccess(userId, lessonId);
    if (GATED_TYPES.includes(lesson.type)) {
      throw new BadRequestException("This lesson is completed by passing it");
    }
    const row = await this.#progressRow(userId, lessonId);
    if (
      ((!row.readAt && mustRead(lesson)) || (!row.answers && hasCheck(lesson))) &&
      !(await this.#isStaffOrInstructor(userId, lesson.section.education.id))
    ) {
      throw new BadRequestException("Read the lesson and answer its questions first");
    }

    row.position = position;
    row.length = Math.max(row.length, length);
    row.watched += watched;
    row.completed =
      row.completed || !!completed || (row.length > 0 && position >= row.length * 0.9);
    const { id } = await this.progress.save(row);
    return { id, position: row.position, length: row.length, completed: row.completed };
  }

  async markRead(userId: number, lessonId: number) {
    const lesson = await this.#assertLessonAccess(userId, lessonId);
    const row = await this.#progressRow(userId, lessonId);
    row.readAt ??= new Date();
    await this.progress.save(row);
    return { readAt: row.readAt, videoUrl: lesson.videoUrl ?? null };
  }

  async answerLesson(userId: number, lessonId: number, { answers: raw }: QuizAnswersDto) {
    const lesson = await this.#assertLessonAccess(userId, lessonId);
    if (!hasCheck(lesson)) throw new BadRequestException("This lesson has no questions");
    const row = await this.#progressRow(userId, lessonId);
    if (row.answers) throw new BadRequestException("Already answered");
    const answers = cleanAnswers(lesson.questions, raw);
    if (Object.keys(answers).length < lesson.questions.length) {
      throw new BadRequestException("Answer every question");
    }
    row.answers = answers;
    row.results = gradeQuiz(lesson.questions, answers).results;
    await this.progress.save(row);
    return { answers, results: row.results, videoUrl: lesson.videoUrl ?? null };
  }

  async #progressRow(userId: number, lessonId: number) {
    return (
      (await this.progress.findOne({
        where: { user: { id: userId }, lesson: { id: lessonId } },
      })) ??
      this.progress.create({
        user: { id: userId },
        lesson: { id: lessonId },
        length: 0,
        watched: 0,
      })
    );
  }

  async assertGated(userId: number, lessonId: number, type: "assignment" | "quiz") {
    const lesson = await this.#assertLessonAccess(userId, lessonId);
    if (lesson.type !== type) throw new BadRequestException(`Not a ${type}`);
    return lesson;
  }

  async submit(userId: number, lessonId: number, dto: SubmitAssignmentDto) {
    const lesson = await this.assertGated(userId, lessonId, "assignment");
    const late = await this.#checkDeadline(userId, lesson);
    const answer = dto.answer?.trim() || null;
    const files = [...new Set(dto.files ?? [])];
    if (!answer && !files.length) {
      throw new BadRequestException("Write an answer or attach a file");
    }
    const kind = kindOf(lesson);
    if (kind === "fiction" && (!["fact", "fiction"].includes(answer) || !files.some(isImage))) {
      throw new BadRequestException("Choose fact or fiction and upload the screenshot");
    }
    if (kind === "video" && !/^https:\/\/\S+$/.test(answer ?? "")) {
      throw new BadRequestException("Add the link of your video");
    }
    if (files.some(f => !ownsSubmissionFile(f, userId) || !submissionFilePath(f))) {
      throw new BadRequestException("Invalid file");
    }

    const row = await this.#attemptRow(userId, lesson);
    if (row.id && row.status === "submitted") {
      const kept = new Set([...files, ...(row.history ?? []).flatMap(h => h.files)]);
      removeSubmissionFiles((row.files ?? []).filter(f => !kept.has(f)));
    }
    Object.assign(row, {
      late,
      answer,
      files,
      status: "submitted",
      score: null,
      feedback: null,
      gradedBy: null,
      gradedAt: null,
      submittedAt: new Date(),
    });
    const { id } = await this.submissions.save(row);
    return this.submissions.findOne({ where: { id }, select: SUBMISSION });
  }

  async submitQuiz(userId: number, lessonId: number, { answers: raw }: QuizAnswersDto) {
    const lesson = await this.assertGated(userId, lessonId, "quiz");
    const late = await this.#checkDeadline(userId, lesson);
    const row = await this.#attemptRow(userId, lesson);
    if (row.id && row.status === "submitted") {
      throw new BadRequestException("Your quiz is waiting for the instructor's grade");
    }

    const questions = lesson.questions ?? [];
    const answers = cleanAnswers(questions, raw);
    const { results, pending, score } = gradeQuiz(questions, answers);
    const status = pending ? "submitted" : score >= lesson.passScore ? "passed" : "failed";
    Object.assign(row, {
      late,
      answer: null,
      files: [],
      answers,
      results,
      status,
      score: pending ? null : score,
      feedback: null,
      gradedBy: null,
      gradedAt: pending ? null : new Date(),
      submittedAt: new Date(),
    });
    const { id } = await this.submissions.save(row);
    if (!pending) await setCompleted(this.progress, userId, lessonId, status === "passed");
    return this.submissions.findOne({ where: { id }, select: SUBMISSION });
  }

  async #checkDeadline(userId: number, lesson: Lesson) {
    const dueAt = this.#dueAt(
      await this.#startedAt(userId, lesson.section.education.id),
      lesson.dueDays,
    );
    const late = !!dueAt && Date.now() > dueAt.getTime();
    if (late && !lesson.allowLate) throw new BadRequestException("The deadline has passed");
    return late;
  }

  async #attemptRow(userId: number, lesson: Lesson) {
    const row =
      (await this.submissions.findOne({
        where: { user: { id: userId }, lesson: { id: lesson.id } },
      })) ?? this.submissions.create({ user: { id: userId }, lesson: { id: lesson.id } });
    if (row.status === "passed") throw new BadRequestException("Already passed");
    if (row.status !== "failed") return row;

    if (lesson.maxAttempts && row.attempts >= lesson.maxAttempts) {
      throw new BadRequestException("No attempts left");
    }
    row.history = [
      ...(row.history ?? []),
      {
        answer: row.answer ?? null,
        files: row.files ?? [],
        answers: row.answers ?? null,
        results: row.results ?? null,
        status: row.status,
        score: row.score ?? null,
        feedback: row.feedback ?? null,
        late: row.late,
        submittedAt: row.submittedAt,
        gradedAt: row.gradedAt ?? null,
      },
    ];
    row.attempts += 1;
    return row;
  }

  async submissionFile(userId: number, id: number, file: string) {
    const ref = SUBMISSION_FILE_PREFIX + file;
    const row = await this.submissions.findOne({
      where: { id },
      relations: { user: true, lesson: { section: { education: true } } },
      select: {
        id: true,
        files: true,
        history: true,
        user: { id: true },
        lesson: { id: true, section: { id: true, education: { id: true } } },
      },
    });
    const all = [...(row?.files ?? []), ...(row?.history ?? []).flatMap(h => h.files)];
    const path = row && all.includes(ref) ? submissionFilePath(ref) : null;
    if (!path) throw new NotFoundException("File not found");
    if (
      row.user.id !== userId &&
      !(await this.#isStaffOrInstructor(userId, row.lesson.section.education.id))
    ) {
      throw new ForbiddenException();
    }
    return { path, name: downloadName(file.replace(/^u\d+-/, "")) };
  }

  listNotes(userId: number, lessonId: number) {
    return this.notes.find({
      where: { user: { id: userId }, lesson: { id: lessonId } },
      select: { id: true, body: true, at: true, createdAt: true },
      order: { createdAt: "DESC" },
    });
  }

  async addNote(userId: number, { lessonId, body, at }: NoteDto) {
    await this.#assertLessonAccess(userId, lessonId);
    const note = await this.notes.save({
      user: { id: userId },
      lesson: { id: lessonId },
      body,
      at: at ?? null,
    });
    return { id: note.id, body, at: note.at, createdAt: note.createdAt };
  }

  async deleteNote(userId: number, id: number) {
    const note = await this.notes.findOne({ where: { id, user: { id: userId } } });
    if (!note) throw new NotFoundException("Note not found");
    await this.notes.remove(note);
    return true;
  }

  async listComments(userId: number, lessonId: number) {
    await this.#assertLessonAccess(userId, lessonId);
    return this.comments.find({
      where: { lesson: { id: lessonId }, parent: IsNull() },
      relations: { user: true, replies: { user: true } },
      select: {
        id: true,
        body: true,
        createdAt: true,
        user: AUTHOR,
        replies: { id: true, body: true, createdAt: true, user: AUTHOR },
      },
      order: { createdAt: "DESC", replies: { createdAt: "ASC" } },
    });
  }

  async addComment(userId: number, { lessonId, body, parentId }: CommentDto) {
    await this.#assertLessonAccess(userId, lessonId);
    let parent: LessonComment | null = null;
    if (parentId) {
      parent = await this.comments.findOne({
        where: { id: parentId, lesson: { id: lessonId } },
        relations: { parent: true },
      });
      if (!parent) throw new NotFoundException("Comment not found");
      parent = parent.parent ?? parent;
    }

    const { id } = await this.comments.save({
      user: { id: userId },
      lesson: { id: lessonId },
      body,
      parent: parent ? { id: parent.id } : null,
    });
    return this.comments.findOne({
      where: { id },
      relations: { user: true },
      select: { id: true, body: true, createdAt: true, user: AUTHOR },
    });
  }

  async deleteComment(userId: number, id: number) {
    const comment = await this.comments.findOne({
      where: { id },
      relations: { user: true, lesson: { section: { education: true } } },
    });
    if (!comment) throw new NotFoundException("Comment not found");
    const own = comment.user?.id === userId;
    if (!own && !(await this.#isStaffOrInstructor(userId, comment.lesson.section.education.id))) {
      throw new ForbiddenException("You can only delete your own comments");
    }
    await this.comments.remove(comment);
    return true;
  }

  async #isStaffOrInstructor(userId: number, educationId: number) {
    const user = await this.users.findOne({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });
    if (!user || user.isActive === false) throw new ForbiddenException("Your account is disabled");
    if (!LEARNER_ROLES.includes(user.role)) return true;
    return this.educations.exists({ where: { id: educationId, instructors: { id: userId } } });
  }

  async lessonFile(lessonId: number, file: string, authorization?: string) {
    const ref = LESSON_FILE_PREFIX + file;
    const lesson = await this.lessons.findOne({
      where: { id: lessonId },
      relations: { section: { education: true } },
      select: {
        id: true,
        isPreview: true,
        attachments: true,
        section: { id: true, education: { id: true } },
      },
    });
    const path = lesson?.attachments?.includes(ref) ? lessonFilePath(ref) : null;
    if (!path) throw new NotFoundException("File not found");

    if (!lesson.isPreview) {
      const token = authorization?.split(" ")[1];
      const payload = token
        ? await this.#jwt.verifyAsync(token, { secret: process.env.JWT_SECRET }).catch(() => null)
        : null;
      if (!payload?.sub) throw new UnauthorizedException();
      await this.#assertAccess(+payload.sub, lesson.section.education.id);
      await this.#assertUnlocked(+payload.sub, lesson.id, lesson.section.education.id);
    }
    return { path, name: downloadName(file) };
  }

  async #startedAt(userId: number, educationId: number) {
    const row = await this.enrollments.findOne({
      where: { createdBy: { id: userId }, education: { id: educationId }, isActive: true },
      select: { id: true, activatedAt: true, updatedAt: true },
    });
    return row ? (row.activatedAt ?? row.updatedAt) : null;
  }

  async #assertUnlocked(userId: number, lessonId: number, educationId: number) {
    if (await this.#isStaffOrInstructor(userId, educationId)) return;
    const [lessons, completed, passed] = await Promise.all([
      this.lessons.find({
        where: { section: { education: { id: educationId } } },
        relations: { section: true },
        select: { id: true, type: true, section: { id: true } },
        order: { section: { sort: "ASC", id: "ASC" }, sort: "ASC", id: "ASC" },
      }),
      this.progress.find({
        where: {
          user: { id: userId },
          completed: true,
          lesson: { section: { education: { id: educationId } } },
        },
        relations: { lesson: true },
        select: { id: true, lesson: { id: true } },
      }),
      this.submissions.find({
        where: {
          user: { id: userId },
          status: "passed",
          lesson: { section: { education: { id: educationId } } },
        },
        relations: { lesson: true },
        select: { id: true, lesson: { id: true } },
      }),
    ]);
    const done = new Set(completed.map(p => p.lesson.id));
    if (lockedLessons(lessons, done, new Set(passed.map(p => p.lesson.id))).has(lessonId)) {
      throw new ForbiddenException("Finish the lessons before this one first");
    }
  }

  #dueAt(start: Date | null, days?: number | null) {
    return start && days ? new Date(new Date(start).getTime() + days * DAY) : null;
  }

  async #assertAccess(userId: number, educationId: number) {
    if (await this.#isStaffOrInstructor(userId, educationId)) return;
    const enrolled = await this.enrollments.exists({
      where: { createdBy: { id: userId }, education: { id: educationId }, isActive: true },
    });
    if (!enrolled) throw new ForbiddenException("You are not enrolled in this course");
  }

  async #assertLessonAccess(userId: number, lessonId: number) {
    const lesson = await this.lessons.findOne({
      where: { id: lessonId },
      relations: { section: { education: true } },
      select: {
        id: true,
        type: true,
        kind: true,
        readFirst: true,
        videoUrl: true,
        content: true,
        maxAttempts: true,
        dueDays: true,
        allowLate: true,
        passScore: true,
        questions: true,
        section: { id: true, education: { id: true } },
      },
    });
    if (!lesson) throw new NotFoundException("Lesson not found");
    await this.#assertAccess(userId, lesson.section.education.id);
    await this.#assertUnlocked(userId, lesson.id, lesson.section.education.id);
    return lesson;
  }
}

function lockedLessons(
  ordered: Pick<Lesson, "id" | "type">[],
  completed: Set<number>,
  passed: Set<number>,
) {
  const locked = new Set<number>();
  let blocked = false;
  let allDone = true;
  for (const lesson of ordered) {
    const gated = GATED_TYPES.includes(lesson.type);
    if (blocked || (gated && !allDone)) locked.add(lesson.id);
    const done = gated ? passed.has(lesson.id) : completed.has(lesson.id);
    if (gated && !done) blocked = true;
    allDone &&= done;
  }
  return locked;
}
