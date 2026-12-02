import { NextRequest, NextResponse } from "next/server";
import { open, readFile, stat } from "node:fs/promises";
import path from "node:path";
import {
  getContentTypeForFilename,
  getUploadSearchDirs,
  sanitizeUploadFilename,
} from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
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
      const fileStat = await stat(filePath);
      const totalSize = fileStat.size;
      const rangeHeader = request.headers.get("range");

      if (rangeHeader && rangeHeader.startsWith("bytes=")) {
        const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
        const start = startStr ? parseInt(startStr, 10) : 0;
        const end = endStr ? parseInt(endStr, 10) : totalSize - 1;

        if (isNaN(start) || isNaN(end) || start < 0 || start >= totalSize || end < start) {
          return new NextResponse(null, {
            status: 416,
            headers: {
              "Content-Range": `bytes */${totalSize}`,
            },
          });
        }

        const clampedEnd = Math.min(end, totalSize - 1);
        const chunkSize = clampedEnd - start + 1;
        const chunk = Buffer.alloc(chunkSize);
        const fh = await open(filePath, "r");
        try {
          await fh.read(chunk, 0, chunkSize, start);
        } finally {
          await fh.close();
        }

        return new NextResponse(chunk, {
          status: 206,
          headers: {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${clampedEnd}/${totalSize}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(chunkSize),
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      const fileBuffer = await readFile(filePath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Content-Length": String(totalSize),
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
