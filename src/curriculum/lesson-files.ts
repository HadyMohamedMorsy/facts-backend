import { BadRequestException } from "@nestjs/common";
import { MulterOptions } from "@nestjs/platform-express/multer/interfaces/multer-options.interface";
import { existsSync, promises as fs } from "fs";
import { diskStorage } from "multer";
import { basename, extname, join } from "path";
import { REQUEST_USER_KEY } from "src/auth/constants/auth.constants";
import { readableBaseName } from "src/shared/global-api/uploads/file-name";

const ALLOWED = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".zip",
  ".rar",
  ".txt",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

export const VIEW_ONLY = new Set([".pdf", ".docx", ".jpg", ".jpeg", ".png", ".webp"]);
export const isViewOnly = (file: string) => VIEW_ONLY.has(extname(file).toLowerCase());

function privateStore(folder: string, prefix: string, allowed = ALLOWED) {
  const dir = join(process.cwd(), "dist", "uploads", folder);

  const upload = (maxMb: number, maxFiles: number, owner = false): MulterOptions => ({
    limits: { fileSize: maxMb * 1024 * 1024, files: maxFiles },
    fileFilter: (req, file, cb) =>
      allowed.has(extname(file.originalname).toLowerCase())
        ? cb(null, true)
        : cb(new BadRequestException("Invalid file type"), false),
    storage: diskStorage({
      destination: dir,
      filename: (req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        const base = readableBaseName(file.originalname) || "file";
        const tag = owner ? `u${req[REQUEST_USER_KEY]?.sub}-` : "";
        cb(null, `${tag}${base}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
      },
    }),
  });

  const path = (ref: string) => {
    if (!ref?.startsWith(prefix)) return null;
    const file = join(dir, basename(ref.slice(prefix.length)));
    return existsSync(file) ? file : null;
  };

  const remove = (refs: (string | null | undefined)[] | null | undefined) => {
    for (const ref of refs ?? []) {
      const file = path(ref);
      if (file) fs.unlink(file).catch(() => undefined);
    }
  };

  return { prefix, upload, path, remove };
}

const lessons = privateStore(
  ".lessons",
  "lesson-files/",
  new Set([...ALLOWED].filter(ext => ext !== ".doc")),
);
export const LESSON_FILE_PREFIX = lessons.prefix;
export const lessonUpload = lessons.upload(50, 10);
export const lessonFilePath = lessons.path;
export const removeLessonFiles = lessons.remove;

const submissions = privateStore(".submissions", "submission-files/");
export const SUBMISSION_FILE_PREFIX = submissions.prefix;
export const submissionUpload = submissions.upload(20, 5, true);
export const submissionFilePath = submissions.path;
export const removeSubmissionFiles = submissions.remove;

export function ownsSubmissionFile(ref: string, userId: number) {
  return basename(ref ?? "").startsWith(`u${userId}-`);
}
