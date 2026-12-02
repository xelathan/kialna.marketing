import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/session";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  getContentTypeForFilename,
  getExtensionForMimeType,
  getUploadsDir,
  isVideoMimeType,
} from "@/lib/uploads";

export const runtime = "nodejs";

const MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please sign in to upload files." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    // Validate mime type (normalize casing, fall back to filename extension if browser leaves type blank)
    const normalizedMime =
      file.type?.toLowerCase() || getContentTypeForFilename(file.name) || "";
    const isImage = ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime);
    const isVideo = ALLOWED_VIDEO_MIME_TYPES.has(normalizedMime);

    if (!isImage && !isVideo) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Invalid file type. Allowed photos: JPEG, PNG, WebP, GIF, AVIF. Allowed videos: MP4, WebM, MOV.",
        },
        { status: 400 }
      );
    }

    // Validate size based on media type
    const maxSize = isVideo ? MAX_VIDEO_FILE_SIZE : MAX_IMAGE_FILE_SIZE;
    if (file.size > maxSize) {
      return NextResponse.json(
        {
          success: false,
          error: isVideo
            ? "Video file size exceeds 50MB limit."
            : "Image file size exceeds 10MB limit.",
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate safe unique filename derived from validated MIME type
    const sanitizedExt = getExtensionForMimeType(normalizedMime);
    const uniqueId = crypto.randomUUID();
    const fileName = `${uniqueId}${sanitizedExt}`;

    // Target directory: persistent data/uploads in production, public/uploads locally
    const uploadDir = getUploadsDir();
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    await writeFile(filePath, buffer);

    const publicUrl = `/api/uploads/${fileName}`;

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName,
      size: file.size,
      mediaType: isVideoMimeType(normalizedMime) ? "video" : "image",
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to upload file" },
      { status: 500 }
    );
  }
}
