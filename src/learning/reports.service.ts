import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ApplicantEducation } from "src/applicants-education/applicant-education.entity";
import { Repository, SelectQueryBuilder } from "typeorm";
import { TeachingService } from "./teaching.service";

const DAY = 24 * 60 * 60 * 1000;

export interface Range {
  from: Date;
  to: Date;
}

export function parseRange(from?: string, to?: string): Range {
  const end = isDate(to) ? new Date(`${to}T23:59:59.999`) : endOfToday();
  const start = isDate(from)
    ? new Date(`${from}T00:00:00`)
    : new Date(end.getTime() - 30 * DAY + 1);
  return start <= end ? { from: start, to: end } : { from: end, to: start };
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly teaching: TeachingService,
    @InjectRepository(ApplicantEducation)
    private readonly enrollments: Repository<ApplicantEducation>,
  ) {}

  async learners(userId: number, educationId?: number) {
    return this.teaching.students(userId, educationId);
  }

  async courses(userId: number, range: Range) {
    const staff = (await this.teaching.scope(userId)) === null;
    const [courses, learners] = await Promise.all([
      this.teaching.courses(userId),
      this.teaching.students(userId),
    ]);
    const ids = courses.map(c => c.id);
    if (!ids.length) return [];

    const counts: {
      id: number;
      pending: string;
      fresh: string;
      earned: string | null;
      total: string | null;
    }[] = await this.#enrollments(ids)
      .select("e.id", "id")
      .addSelect("COUNT(*) FILTER (WHERE a.is_active = false)", "pending")
      .addSelect(
        `COUNT(*) FILTER (WHERE a.is_active AND ${ACTIVATED} BETWEEN :from AND :to)`,
        "fresh",
      )
      .addSelect(
        `SUM(a.amount_paid) FILTER (WHERE a.is_active AND ${ACTIVATED} BETWEEN :from AND :to)`,
        "earned",
      )
      .addSelect("SUM(a.amount_paid) FILTER (WHERE a.is_active)", "total")
      .setParameters(range)
      .groupBy("e.id")
      .getRawMany();

    return courses.map(course => {
      const mine = learners.filter(l => l.course.id === course.id);
      const row = counts.find(c => +c.id === course.id);
      return {
        id: course.id,
        slug: course.slug,
        content: course.content,
        lessons: course.lessons,
        students: course.students,
        pendingGrading: course.pending,
        applications: +(row?.pending ?? 0),
        newStudents: +(row?.fresh ?? 0),
        avgProgress: mine.length ? Math.round(avg(mine.map(l => l.percent))) : 0,
        completed: mine.filter(l => l.total && l.percent === 100).length,
        ...(staff ? { earned: +(row?.earned ?? 0), earnedTotal: +(row?.total ?? 0) } : {}),
      };
    });
  }

  async overview(userId: number, range: Range, educationId?: number) {
    const staff = (await this.teaching.scope(userId)) === null;
    const ids = await this.teaching.filter(userId, educationId);
    const learners = await this.teaching.students(userId, educationId);
    const unit = range.to.getTime() - range.from.getTime() > 62 * DAY ? "month" : "day";

    const base = () => this.#enrollments(ids);
    const [totals, series] = await Promise.all([
      base()
        .select("COUNT(*) FILTER (WHERE a.is_active = false)", "pending")
        .addSelect(`COUNT(*) FILTER (WHERE a.created_at BETWEEN :from AND :to)`, "applied")
        .addSelect(
          `COUNT(*) FILTER (WHERE a.is_active AND ${ACTIVATED} BETWEEN :from AND :to)`,
          "fresh",
        )
        .addSelect(
          `SUM(a.amount_paid) FILTER (WHERE a.is_active AND ${ACTIVATED} BETWEEN :from AND :to)`,
          "earned",
        )
        .addSelect("SUM(a.amount_paid) FILTER (WHERE a.is_active)", "total")
        .setParameters(range)
        .getRawOne<Record<string, string | null>>(),
      base()
        .select(`date_trunc('${unit}', ${ACTIVATED})`, "bucket")
        .addSelect("COUNT(*)", "students")
        .addSelect("COALESCE(SUM(a.amount_paid), 0)", "earned")
        .andWhere(`a.is_active AND ${ACTIVATED} BETWEEN :from AND :to`, range)
        .groupBy("bucket")
        .getRawMany<{ bucket: Date; students: string; earned: string }>(),
    ]);

    const byKey = new Map(series.map(s => [key(new Date(s.bucket), unit), s]));
    const points = buckets(range, unit).map(date => {
      const s = byKey.get(key(date, unit));
      return {
        date: key(date, unit),
        students: +(s?.students ?? 0),
        ...(staff ? { earned: +(s?.earned ?? 0) } : {}),
      };
    });

    return {
      range: { from: range.from, to: range.to, unit },
      totals: {
        students: learners.length,
        newStudents: +(totals?.fresh ?? 0),
        applications: +(totals?.applied ?? 0),
        pendingApplications: +(totals?.pending ?? 0),
        avgProgress: learners.length ? Math.round(avg(learners.map(l => l.percent))) : 0,
        completed: learners.filter(l => l.total && l.percent === 100).length,
        watchedMinutes: Math.round(learners.reduce((n, l) => n + l.watched, 0) / 60),
        ...(staff ? { earned: +(totals?.earned ?? 0), earnedTotal: +(totals?.total ?? 0) } : {}),
      },
      series: points,
    };
  }

  #enrollments(ids: number[] | null): SelectQueryBuilder<ApplicantEducation> {
    const query = this.enrollments.createQueryBuilder("a").innerJoin("a.education", "e");
    return ids ? query.where("e.id IN (:...ids)", { ids: ids.length ? ids : [0] }) : query;
  }
}

const ACTIVATED = "COALESCE(a.activated_at, a.updated_at)";

function isDate(value?: string) {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));
}

function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

function avg(values: number[]) {
  return values.reduce((a, b) => a + b, 0) / (values.length || 1);
}

function key(date: Date, unit: "day" | "month") {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return unit === "month" ? `${y}-${m}` : `${y}-${m}-${String(date.getDate()).padStart(2, "0")}`;
}

function buckets({ from, to }: Range, unit: "day" | "month") {
  const list: Date[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), unit === "day" ? from.getDate() : 1);
  while (cursor <= to) {
    list.push(new Date(cursor));
    if (unit === "day") cursor.setDate(cursor.getDate() + 1);
    else cursor.setMonth(cursor.getMonth() + 1);
  }
  return list;
}
