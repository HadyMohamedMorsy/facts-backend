import { QuizQuestion } from "src/curriculum/lesson.entity";
import { Repository } from "typeorm";
import { LessonProgress } from "./lesson-progress.entity";

export type QuizAnswers = Record<string, number | string>;
export type QuizResults = Record<string, number | null>;

export function cleanAnswers(questions: QuizQuestion[], raw: Record<string, unknown> = {}) {
  const answers: QuizAnswers = {};
  for (const q of questions) {
    const value = raw[q.id];
    if (q.type === "choice") {
      if (Number.isInteger(value) && +value >= 0 && +value < (q.options?.length ?? 0)) {
        answers[q.id] = +value;
      }
    } else if (typeof value === "string" && value.trim()) {
      answers[q.id] = value.trim().slice(0, 5000);
    }
  }
  return answers;
}

export function gradeQuiz(
  questions: QuizQuestion[],
  answers: QuizAnswers,
  manual: Record<string, number> = {},
) {
  const results: QuizResults = {};
  for (const q of questions) {
    if (q.type === "choice") results[q.id] = answers[q.id] === q.correct ? q.points : 0;
    else if (answers[q.id] == null) results[q.id] = 0;
    else
      results[q.id] = manual[q.id] == null ? null : Math.min(Math.max(0, manual[q.id]), q.points);
  }
  const values = Object.values(results);
  return {
    results,
    pending: values.includes(null),
    score: values.reduce<number>((n, v) => n + (v ?? 0), 0),
  };
}

export async function setCompleted(
  progress: Repository<LessonProgress>,
  userId: number,
  lessonId: number,
  completed: boolean,
) {
  const row =
    (await progress.findOne({ where: { user: { id: userId }, lesson: { id: lessonId } } })) ??
    progress.create({
      user: { id: userId },
      lesson: { id: lessonId },
      position: 0,
      length: 0,
      watched: 0,
    });
  row.completed = completed;
  await progress.save(row);
}
