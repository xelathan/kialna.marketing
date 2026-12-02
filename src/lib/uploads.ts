import fs from "node:fs";
import path from "node:path";

const PROD_DATA_DIR = "/home/u240125368/domains/kialna.shop/files/data";

const IMAGE_MIME_TYPES_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

const VIDEO_MIME_TYPES_BY_EXT: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
};

const MIME_TYPES_BY_EXT: Record<string, string> = {
  ...IMAGE_MIME_TYPES_BY_EXT,
  ...VIDEO_MIME_TYPES_BY_EXT,
};

const EXT_BY_MIME_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-m4v": ".m4v",
};

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export const ALLOWED_VIDEO_MIME_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
]);

/**
 * Resolves the writable directory for uploaded user media.
 * On Hostinger production, stores uploads in the persistent data directory
 * alongside the SQLite database so files survive redeployments and standalone builds.
 */
export function getUploadsDir(): string {
  if (process.env.UPLOADS_DIR) {
    return process.env.UPLOADS_DIR;
  }

  if (fs.existsSync(PROD_DATA_DIR)) {
    return path.join(PROD_DATA_DIR, "uploads");
  }

  return path.join(process.cwd(), "public", "uploads");
}

/**
 * Returns candidate directories to check when serving an uploaded file,
 * including legacy public/uploads paths.
 */
export function getUploadSearchDirs(): string[] {
  const dirs = new Set<string>([
    getUploadsDir(),
    path.join(process.cwd(), "public", "uploads"),
  ]);
  return Array.from(dirs);
}

/**
 * Validates and sanitizes a filename to prevent directory traversal.
 */
export function sanitizeUploadFilename(filename: string): string | null {
  const base = path.basename(filename);
  if (!base || base !== filename || base.includes("..") || !/^[a-zA-Z0-9._-]+$/.test(base)) {
    return null;
  }
  return base;
}

export function getContentTypeForFilename(filename: string): string | null {
  const ext = path.extname(filename).toLowerCase();
  return MIME_TYPES_BY_EXT[ext] ?? null;
}

export function isVideoMimeType(mimeType: string): boolean {
  return ALLOWED_VIDEO_MIME_TYPES.has(mimeType.toLowerCase());
}

export function isVideoFilename(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return ext in VIDEO_MIME_TYPES_BY_EXT;
}

export function getExtensionForMimeType(mimeType: string): string {
  return EXT_BY_MIME_TYPE[mimeType.toLowerCase()] ?? ".jpg";
}
