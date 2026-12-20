import { extname } from "path";

/**
 * The original name, made safe for a path, so a downloaded file keeps a
 * readable name ("Issue-3.pdf") instead of the form field's. Multer reads
 * multipart names as latin1, which garbles Arabic, so it is decoded first.
 */
export function readableBaseName(originalName: string): string {
  const decoded = decodeOriginalName(originalName);
  return decoded
    .slice(0, decoded.length - extname(decoded).length)
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function decodeOriginalName(originalName: string): string {
  return Buffer.from(originalName ?? "", "latin1").toString("utf8");
}

/** "Issue-3-1733700000000-123456789.pdf" → "Issue-3.pdf" */
export function downloadName(fileName: string): string {
  return fileName.replace(/-\d{10,}-\d+(\.\w+)$/, "$1");
}
