import fs from "node:fs";
import path from "node:path";

const PROD_DATA_DIR = "/home/u240125368/domains/kialna.shop/files/data";

const MIME_TYPES_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

const EXT_BY_MIME_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

/**
 * Resolves the writable directory for uploaded user images.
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

export function getExtensionForMimeType(mimeType: string): string {
  return EXT_BY_MIME_TYPE[mimeType.toLowerCase()] ?? ".jpg";
}
