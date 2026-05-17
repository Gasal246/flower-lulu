import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const videoRoot = path.join(process.cwd(), "flowers", "backvid");
const contentTypes = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

async function findBackgroundVideo() {
  const files = await readdir(videoRoot);
  const video = files
    .filter((file) => contentTypes[path.extname(file).toLowerCase()])
    .sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
    )[0];

  return video ? path.join(videoRoot, video) : null;
}

export async function GET(request) {
  const videoPath = await findBackgroundVideo();

  if (!videoPath) {
    return new NextResponse("Not found", { status: 404 });
  }

  const extension = path.extname(videoPath).toLowerCase();
  const contentType = contentTypes[extension] || "application/octet-stream";
  const { size } = await stat(videoPath);
  const range = request.headers.get("range");

  if (range) {
    const [startText, endText] = range.replace("bytes=", "").split("-");
    const start = Number.parseInt(startText, 10);
    const end = endText ? Number.parseInt(endText, 10) : size - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || end >= size) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${size}`,
        },
      });
    }

    const stream = createReadStream(videoPath, { start, end });

    return new NextResponse(Readable.toWeb(stream), {
      status: 206,
      headers: {
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Length": String(end - start + 1),
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Type": contentType,
      },
    });
  }

  const stream = createReadStream(videoPath);

  return new NextResponse(Readable.toWeb(stream), {
    headers: {
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Length": String(size),
      "Content-Type": contentType,
    },
  });
}
