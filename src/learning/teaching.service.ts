import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ApplicantEducation } from "src/applicants-education/applicant-education.entity";
import { GATED_TYPES, Lesson } from "src/curriculum/lesson.entity";
import { Education } from "src/educations/education.entity";
import { LEARNER_ROLES, Role } from "src/shared/enum/global-enum";
import { User } from "src/users/user.entity";
import { FindOptionsWhere, In, IsNull, Repository } from "typeorm";
import { AssignmentSubmission, SubmissionStatus } from "./assignment-submission.entity";
import { GradeDto } from "./dto/learning.dto";
import { gradeQuiz, setCompleted } from "./grading";
import { LessonComment } from "./lesson-comment.entity";
import { LessonProgress } from "./lesson-progress.entity";

const AUTHOR = { id: true, firstName: true, lastName: true, avatar: true, role: true };
const PAGE = 20;

@Injectable()
export class TeachingService {
  constructor(
    @InjectRepository(Education) private readonly educations: Repository<Education>,
    @InjectRepository(ApplicantEducation)
    private readonly enrollments: Repository<ApplicantEducation>,
    @InjectRepository(LessonProgress) private readonly progress: Repository<LessonProgress>,
    @InjectRepository(LessonComment) private readonly comments: Repository<LessonComment>,
    @InjectRepository(Lesson) private readonly lessons: Repository<Lesson>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(AssignmentSubmission)
    private readonly submissions: Repository<AssignmentSubmission>,
  ) {}

  async courses(userId: number) {
    const ids = await this.scope(userId);
    if (ids?.length === 0) return [];

    const courses = await this.educations.find({
      where: ids ? { id: In(ids) } : {},
      select: { id: true, slug: true, content: true, thumbnail: true, featuredImage: true },
      order: { id: "DESC" },
    });
    const courseIds = courses.map(c => c.id);
    if (!courseIds.length) return [];

    const [lessons, students, comments, pending] = await Promise.all([
      this.#countBy(
        this.lessons
          .createQueryBuilder("l")
          .innerJoin("l.section", "s")
          .innerJoin("s.education", "e"),
        courseIds,
      ),
      this.#countBy(
        this.enrollments
          .createQueryBuilder("a")
          .innerJoin("a.education", "e")
          .andWhere("a.isActive = true"),
        courseIds,
      ),
      this.#countBy(
        this.comments
          .createQueryBuilder("c")
          .innerJoin("c.lesson", "l")
          .innerJoin("l.section", "s")
          .innerJoin("s.education", "e"),
        courseIds,
      ),
      this.#countBy(
        this.submissions
          .createQueryBuilder("a")
          .innerJoin("a.lesson", "l")
          .innerJoin("l.section", "s")
          .innerJoin("s.education", "e")
          .andWhere("a.status = 'submitted'"),
        courseIds,
      ),
    ]);

    return courses.map(course => ({
      ...course,
      lessons: lessons.get(course.id) ?? 0,
      students: students.get(course.id) ?? 0,
      comments: comments.get(course.id) ?? 0,
      pending: pending.get(course.id) ?? 0,
    }));
  }

  async students(userId: number, educationId?: number) {
    const staff = (await this.scope(userId)) === null;
    const ids = await this.filter(userId, educationId);
    if (ids?.length === 0) return [];

    const rows = await this.enrollments.find({
      where: { isActive: true, ...(ids ? { education: { id: In(ids) } } : {}) },
      relations: { createdBy: true, education: true },
      select: {
        id: true,
        updatedAt: true,
        activatedAt: true,
        amountPaid: true,
        createdBy: { id: true, firstName: true, lastName: true, email: true, avatar: true },
        education: { id: true, slug: true, content: true },
      },
      order: { updatedAt: "DESC" },
    });
    const enrolled = rows.filter(r => r.createdBy && r.education);
    const courseIds = [...new Set(enrolled.map(r => r.education.id))];
    if (!courseIds.length) return [];

    const totals = await this.#countBy(
      this.lessons
        .createQueryBuilder("l")
        .innerJoin("l.section", "s")
        .innerJoin("s.education", "e"),
      courseIds,
    );
    const stats: {
      userId: number;
      educationId: number;
      done: string;
      watched: string;
      last: Date;
    }[] = await this.progress
      .createQueryBuilder("p")
      .innerJoin("p.user", "u")
      .innerJoin("p.lesson", "l")
      .innerJoin("l.section", "s")
      .innerJoin("s.education", "e")
      .select("u.id", "userId")
      .addSelect("e.id", "educationId")
      .addSelect("COUNT(*) FILTER (WHERE p.completed)", "done")
      .addSelect("SUM(p.watched)", "watched")
      .addSelect("MAX(p.updatedAt)", "last")
      .where("e.id IN (:...courseIds)", { courseIds })
      .groupBy("u.id")
      .addGroupBy("e.id")
      .getRawMany();
    const gatedTotals = await this.#countBy(
      this.lessons
        .createQueryBuilder("l")
        .innerJoin("l.section", "s")
        .innerJoin("s.education", "e")
        .andWhere("l.type IN (:...gated)", { gated: GATED_TYPES }),
      courseIds,
    );
    const grades: { userId: number; educationId: number; passed: string; avg: string | null }[] =
      await this.submissions
        .createQueryBuilder("a")
        .innerJoin("a.user", "u")
        .innerJoin("a.lesson", "l")
        .innerJoin("l.section", "s")
        .innerJoin("s.education", "e")
        .select("u.id", "userId")
        .addSelect("e.id", "educationId")
        .addSelect("COUNT(*) FILTER (WHERE a.status = 'passed')", "passed")
        .addSelect(
          "AVG(a.score * 100.0 / NULLIF(l.maxScore, 0)) FILTER (WHERE a.score IS NOT NULL)",
          "avg",
        )
        .where("e.id IN (:...courseIds)", { courseIds })
        .groupBy("u.id")
        .addGroupBy("e.id")
        .getRawMany();

    return enrolled.map(({ id, updatedAt, activatedAt, amountPaid, createdBy, education }) => {
      const stat = stats.find(s => +s.userId === createdBy.id && +s.educationId === education.id);
      const grade = grades.find(g => +g.userId === createdBy.id && +g.educationId === education.id);
      const total = totals.get(education.id) ?? 0;
      const done = +(stat?.done ?? 0);
      return {
        id,
        student: createdBy,
        course: education,
        activatedAt: activatedAt ?? updatedAt,
        ...(staff ? { amountPaid: amountPaid ?? null } : {}),
        gated: gatedTotals.get(education.id) ?? 0,
        passed: +(grade?.passed ?? 0),
        avgScore: grade?.avg == null ? null : Math.round(+grade.avg),
        total,
        done,
        percent: total ? Math.min(100, Math.round((done * 100) / total)) : 0,
        watched: +(stat?.watched ?? 0),
        lastSeen: stat?.last ?? null,
      };
    });
  }

  async lessonComments(userId: number, educationId?: number, skip = 0) {
    const ids = await this.filter(userId, educationId);
    if (ids?.length === 0) return { items: [], total: 0 };

    const where: FindOptionsWhere<LessonComment> = {
      parent: IsNull(),
      ...(ids ? { lesson: { section: { education: { id: In(ids) } } } } : {}),
    };
    const [items, total] = await this.comments.findAndCount({
      where,
      relations: { user: true, replies: { user: true }, lesson: { section: { education: true } } },
      select: {
        id: true,
        body: true,
        createdAt: true,
        user: AUTHOR,
        replies: { id: true, body: true, createdAt: true, user: AUTHOR },
        lesson: {
          id: true,
          content: true,
          section: { id: true, education: { id: true, slug: true, content: true } },
        },
      },
      order: { createdAt: "DESC", replies: { createdAt: "ASC" } },
      skip: Math.max(0, skip),
      take: PAGE,
    });

    return {
      total,
      items: items.map(({ lesson, ...comment }) => ({
        ...comment,
        lesson: { id: lesson.id, content: lesson.content },
        course: lesson.section.education,
      })),
    };
  }

  async listSubmissions(
    userId: number,
    { educationId, status, skip = 0 }: { educationId?: number; status?: string; skip?: number },
  ) {
    const ids = await this.filter(userId, educationId);
    if (ids?.length === 0) return { items: [], total: 0 };

    const where: FindOptionsWhere<AssignmentSubmission> = {
      ...(["submitted", "passed", "failed"].includes(status)
        ? { status: status as SubmissionStatus }
        : {}),
      ...(ids ? { lesson: { section: { education: { id: In(ids) } } } } : {}),
    };
    const [items, total] = await this.submissions.findAndCount({
      where,
      relations: { user: true, gradedBy: true, lesson: { section: { education: true } } },
      select: {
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
        user: { ...AUTHOR, email: true },
        gradedBy: { id: true, firstName: true, lastName: true },
        lesson: {
          id: true,
          content: true,
          maxScore: true,
          passScore: true,
          maxAttempts: true,
          type: true,
          kind: true,
          questions: true,
          section: { id: true, education: { id: true, slug: true, content: true } },
        },
      },
      order: { submittedAt: "DESC" },
      skip: Math.max(0, skip),
      take: PAGE,
    });

    return {
      total,
      items: items.map(({ lesson: { section, ...lesson }, ...submission }) => ({
        ...submission,
        lesson,
        course: section.education,
      })),
    };
  }

  async grade(userId: number, id: number, { score, points, feedback }: GradeDto) {
    const row = await this.submissions.findOne({
      where: { id },
      relations: { user: true, lesson: { section: { education: true } } },
    });
    if (!row) throw new NotFoundException("Submission not found");
    await this.filter(userId, row.lesson.section.education.id);

    const max = row.lesson.maxScore ?? 10;
    const pass = row.lesson.passScore ?? Math.ceil(max / 2);
    if (row.lesson.type === "quiz") {
      const questions = row.lesson.questions ?? [];
      const manual: Record<string, number> = {};
      for (const q of questions.filter(q => q.type === "text")) {
        const value = points?.[q.id] ?? row.results?.[q.id];
        if (value == null) continue;
        if (!Number.isInteger(value) || value < 0 || value > q.points) {
          throw new BadRequestException(`Points must be between 0 and ${q.points}`);
        }
        manual[q.id] = value;
      }
      const graded = gradeQuiz(questions, row.answers ?? {}, manual);
      if (graded.pending) throw new BadRequestException("Grade every written answer");
      row.results = graded.results;
      score = graded.score;
    } else if (score == null) {
      throw new BadRequestException("Score is required");
    }
    if (score > max) throw new BadRequestException(`Score can't exceed ${max}`);

    Object.assign(row, {
      score,
      feedback: feedback?.trim() || null,
      status: score >= pass ? "passed" : "failed",
      gradedBy: { id: userId },
      gradedAt: new Date(),
    });
    await this.submissions.save(row);
    await setCompleted(this.progress, row.user.id, row.lesson.id, row.status === "passed");

    return {
      id,
      score,
      results: row.results,
      feedback: row.feedback,
      status: row.status,
      gradedAt: row.gradedAt,
    };
  }

  /** null = every course (staff); otherwise the courses assigned to the instructor. */
  async scope(userId: number): Promise<number[] | null> {
    const user = await this.users.findOne({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });
    if (!user || user.isActive === false) throw new ForbiddenException("Your account is disabled");
    if (!LEARNER_ROLES.includes(user.role)) return null;
    if (user.role !== Role.INSTRUCTOR) throw new ForbiddenException("Instructors only");

    const courses = await this.educations.find({
      where: { instructors: { id: userId } },
      select: { id: true },
    });
    return courses.map(c => c.id);
  }

  async filter(userId: number, educationId?: number) {
    const ids = await this.scope(userId);
    if (!educationId) return ids;
    if (ids && !ids.includes(educationId)) throw new ForbiddenException("Not your course");
    return [educationId];
  }

  async #countBy(query: ReturnType<Repository<any>["createQueryBuilder"]>, courseIds: number[]) {
    const rows: { id: number; count: string }[] = await query
      .select("e.id", "id")
      .addSelect("COUNT(*)", "count")
      .andWhere("e.id IN (:...courseIds)", { courseIds })
      .groupBy("e.id")
      .getRawMany();
    return new Map(rows.map(r => [+r.id, +r.count]));
  }
}
