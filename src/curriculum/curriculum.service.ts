import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Education } from "src/educations/education.entity";
import { Role } from "src/shared/enum/global-enum";
import { AssignmentSubmission } from "src/learning/assignment-submission.entity";
import { User } from "src/users/user.entity";
import { In, Repository } from "typeorm";
import { CourseSection } from "./course-section.entity";
import { LessonDto, SectionDto } from "./dto/curriculum.dto";
import {
  LESSON_FILE_PREFIX,
  lessonFilePath,
  removeLessonFiles,
  removeSubmissionFiles,
} from "./lesson-files";
import { Lesson, LESSON_KINDS, LessonKind } from "./lesson.entity";

@Injectable()
export class CurriculumService {
  constructor(
    @InjectRepository(CourseSection) private readonly sections: Repository<CourseSection>,
    @InjectRepository(Lesson) private readonly lessons: Repository<Lesson>,
    @InjectRepository(Education) private readonly educations: Repository<Education>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(AssignmentSubmission)
    private readonly submissions: Repository<AssignmentSubmission>,
  ) {}

  async getForAdmin(userId: number, educationId: number) {
    await this.#assertCanEdit(userId, educationId);
    const education = await this.educations.findOne({
      where: { id: educationId },
      relations: { instructors: true },
      select: {
        id: true,
        slug: true,
        content: true,
        instructors: { id: true, firstName: true, lastName: true, email: true },
      },
    });
    if (!education) throw new NotFoundException("Course not found");

    return { education, sections: await this.#sectionsOf(educationId) };
  }

  /** The outline everyone can see. Video links and files only for preview lessons. */
  async getForSite(slug: string) {
    const education = await this.educations.findOne({ where: { slug }, select: { id: true } });
    if (!education) throw new NotFoundException("Course not found");

    const sections = await this.#sectionsOf(education.id);
    return sections.map(section => ({
      ...section,
      lessons: section.lessons.map(({ videoUrl, attachments, questions, ...lesson }) => ({
        ...lesson,
        questionsCount: questions?.length ?? 0,
        hasVideo: !!videoUrl,
        filesCount: attachments?.length ?? 0,
        videoUrl: lesson.isPreview ? videoUrl : null,
        attachments: lesson.isPreview ? attachments : null,
      })),
    }));
  }

  #sectionsOf(educationId: number) {
    return this.sections.find({
      where: { education: { id: educationId } },
      relations: { lessons: true },
      order: { sort: "ASC", id: "ASC", lessons: { sort: "ASC", id: "ASC" } },
    });
  }

  async saveSection(userId: number, { id, educationId, content }: SectionDto) {
    if (id) {
      await this.#assertCanEdit(userId, await this.#educationOfSection(id));
      await this.sections.update(id, { content });
      return this.#findSection(id);
    }
    await this.#assertCanEdit(userId, educationId);
    const count = await this.sections.count({ where: { education: { id: educationId } } });
    return this.sections.save({ content, sort: count, education: { id: educationId } });
  }

  async saveLesson(
    userId: number,
    {
      id,
      sectionId,
      afterId,
      content,
      videoUrl,
      attachments,
      duration,
      isPreview,
      readFirst,
      type = "lesson",
      kind,
      postUrl,
      maxScore,
      passScore,
      maxAttempts,
      dueDays,
      allowLate,
      questions,
    }: LessonDto,
  ) {
    const educationId = id
      ? await this.#educationOfLesson(id)
      : await this.#educationOfSection(sectionId);
    await this.#assertCanEdit(userId, educationId);
    await this.#assertFreeFiles(attachments, id);

    const quiz = type === "quiz";
    const assignment = type === "assignment" || quiz;
    const cleanQuestions =
      quiz || (type === "lesson" && questions?.length) ? this.#cleanQuestions(questions) : null;
    const max = quiz
      ? cleanQuestions.reduce((n, q) => n + q.points, 0)
      : assignment
        ? (maxScore ?? 10)
        : null;
    const pass = assignment ? (passScore ?? Math.ceil(max / 2)) : null;
    if (assignment && pass > max) {
      throw new BadRequestException("Pass score can't be above the max score");
    }

    const kinds: readonly LessonKind[] = type === "lesson" ? [] : LESSON_KINDS[type];
    const lessonKind = kinds.includes(kind) ? kind : (kinds[0] ?? null);

    const data = {
      content,
      videoUrl: assignment ? null : videoUrl,
      attachments,
      duration,
      isPreview,
      readFirst: readFirst ?? true,
      type,
      kind: lessonKind,
      postUrl: lessonKind === "fiction" ? (postUrl ?? null) : null,
      maxScore: max,
      passScore: pass,
      maxAttempts: assignment ? (maxAttempts ?? null) : null,
      dueDays: assignment ? (dueDays ?? null) : null,
      allowLate: assignment && !!dueDays && !!allowLate,
      questions: cleanQuestions,
    };
    if (id) {
      const old = await this.#findLesson(id);
      await this.lessons.update(id, data);
      removeLessonFiles(old.attachments?.filter(ref => !attachments?.includes(ref)));
      return this.#findLesson(id);
    }
    const others = await this.lessons.find({
      where: { section: { id: sectionId } },
      select: { id: true },
      order: { sort: "ASC", id: "ASC" },
    });
    const after = others.findIndex(l => l.id === afterId);
    const sort = after < 0 ? others.length : after + 1;
    await Promise.all(
      others.map((l, i) => this.lessons.update(l.id, { sort: i < sort ? i : i + 1 })),
    );
    return this.lessons.save({ ...data, sort, section: { id: sectionId } });
  }

  #cleanQuestions(questions: LessonDto["questions"]) {
    if (!questions?.length) throw new BadRequestException("Add at least one question");
    return questions.map(({ id, text, type, options, correct, points }) => {
      if (type === "text") return { id, text: text.trim(), type, points };
      const kept = (options ?? [])
        .map((option, index) => ({ option: option.trim(), index }))
        .filter(o => o.option);
      if (kept.length < 2) throw new BadRequestException("A choice question needs two options");
      const right = kept.findIndex(o => o.index === correct);
      if (right < 0) {
        throw new BadRequestException("Pick the correct option for every choice question");
      }
      return {
        id,
        text: text.trim(),
        type,
        options: kept.map(o => o.option),
        correct: right,
        points,
      };
    });
  }

  async deleteSection(userId: number, id: number) {
    await this.#assertCanEdit(userId, await this.#educationOfSection(id));
    const section = await this.sections.findOne({ where: { id }, relations: { lessons: true } });
    if (!section) throw new NotFoundException("Section not found");
    const submissionFiles = await this.#submissionFilesOf(section.lessons.map(l => l.id));
    await this.sections.remove(section);
    removeLessonFiles(section.lessons.flatMap(lesson => lesson.attachments ?? []));
    removeSubmissionFiles(submissionFiles);
    return true;
  }

  async deleteLesson(userId: number, id: number) {
    await this.#assertCanEdit(userId, await this.#educationOfLesson(id));
    const lesson = await this.#findLesson(id);
    const submissionFiles = await this.#submissionFilesOf([id]);
    await this.lessons.remove(lesson);
    removeLessonFiles(lesson.attachments);
    removeSubmissionFiles(submissionFiles);
    return true;
  }

  async #submissionFilesOf(lessonIds: number[]) {
    if (!lessonIds.length) return [];
    const rows = await this.submissions.find({
      where: { lesson: { id: In(lessonIds) } },
      select: { id: true, files: true, history: true },
    });
    return rows.flatMap(r => [...(r.files ?? []), ...(r.history ?? []).flatMap(h => h.files)]);
  }

  async reorder(userId: number, type: "section" | "lesson", ids: number[]) {
    const owners =
      type === "section"
        ? (
            await this.sections.find({ where: { id: In(ids) }, relations: { education: true } })
          ).map(s => s.education.id)
        : (
            await this.lessons.find({
              where: { id: In(ids) },
              relations: { section: { education: true } },
            })
          ).map(l => l.section.education.id);
    const educations = [...new Set(owners)];
    if (owners.length !== ids.length || educations.length !== 1) {
      throw new BadRequestException("Items must belong to one course");
    }
    await this.#assertCanEdit(userId, educations[0]);

    const repo = type === "section" ? this.sections : this.lessons;
    await Promise.all(ids.map((id, sort) => repo.update(id, { sort })));
    return true;
  }

  async setInstructors(educationId: number, instructorIds: number[]) {
    const education = await this.educations.findOne({ where: { id: educationId } });
    if (!education) throw new NotFoundException("Course not found");

    education.instructors = instructorIds.length
      ? await this.users.findBy({ id: In(instructorIds), role: Role.INSTRUCTOR })
      : [];
    await this.educations.save(education);
    return education.instructors.map(({ id, firstName, lastName, email }) => ({
      id,
      firstName,
      lastName,
      email,
    }));
  }

  listInstructors() {
    return this.users.find({
      where: { role: Role.INSTRUCTOR, isActive: true },
      select: { id: true, firstName: true, lastName: true, email: true },
      order: { firstName: "ASC" },
    });
  }

  /** Staff edit any course; an instructor only the courses assigned to them. */
  async #assertCanEdit(userId: number, educationId: number) {
    const user = await this.users.findOne({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });
    if (!user || user.isActive === false) throw new ForbiddenException("Your account is disabled");
    if (!(await this.educations.exists({ where: { id: educationId } }))) {
      throw new NotFoundException("Course not found");
    }
    if (user.role !== Role.INSTRUCTOR) return;
    const assigned = await this.educations.exists({
      where: { id: educationId, instructors: { id: userId } },
    });
    if (!assigned) throw new ForbiddenException("You are not an instructor of this course");
  }

  /** A private file may be attached to one lesson only, so it can't be pulled into another course. */
  async #assertFreeFiles(refs: string[] | null | undefined, lessonId?: number) {
    for (const ref of refs ?? []) {
      if (!ref.startsWith(LESSON_FILE_PREFIX)) continue;
      if (!lessonFilePath(ref)) throw new BadRequestException("File not found");
      const query = this.lessons
        .createQueryBuilder("l")
        .where("jsonb_exists(l.attachments::jsonb, :ref)", { ref });
      if (lessonId) query.andWhere("l.id != :lessonId", { lessonId });
      if (await query.getExists())
        throw new BadRequestException("This file belongs to another lesson");
    }
  }

  async #educationOfSection(id: number) {
    const section = await this.sections.findOne({
      where: { id },
      relations: { education: true },
      select: { id: true, education: { id: true } },
    });
    if (!section) throw new NotFoundException("Section not found");
    return section.education.id;
  }

  async #educationOfLesson(id: number) {
    const lesson = await this.lessons.findOne({
      where: { id },
      relations: { section: { education: true } },
      select: { id: true, section: { id: true, education: { id: true } } },
    });
    if (!lesson) throw new NotFoundException("Lesson not found");
    return lesson.section.education.id;
  }

  async #findSection(id: number) {
    const section = await this.sections.findOne({ where: { id } });
    if (!section) throw new NotFoundException("Section not found");
    return section;
  }

  async #findLesson(id: number) {
    const lesson = await this.lessons.findOne({ where: { id } });
    if (!lesson) throw new NotFoundException("Lesson not found");
    return lesson;
  }
}
