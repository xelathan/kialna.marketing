import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  getContentTypeForFilename,
  getUploadSearchDirs,
  sanitizeUploadFilename,
} from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const safeName = sanitizeUploadFilename(filename);

  if (!safeName) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const contentType = getContentTypeForFilename(safeName);
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }

  for (const dir of getUploadSearchDirs()) {
    const filePath = path.join(dir, safeName);
    try {
      const fileBuffer = await readFile(filePath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error: any) {
      if (error?.code !== "ENOENT") {
        console.error("Failed to read uploaded file:", error);
      }
    }
  }

  return NextResponse.json(
    { error: "File not found" },
    { status: 404, headers: { "Cache-Control": "no-store" } }
  );
}
