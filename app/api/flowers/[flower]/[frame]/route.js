import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const flowersRoot = path.join(process.cwd(), "flowers");
const allowedFlowers = new Set(["rose", "edelweiss"]);
const allowedExtensions = new Set([".jpg", ".jpeg"]);

export async function GET(_request, { params }) {
  const { flower, frame } = await params;
  const decodedFrame = decodeURIComponent(frame);
  const extension = path.extname(decodedFrame).toLowerCase();

  if (
    !allowedFlowers.has(flower) ||
    !allowedExtensions.has(extension) ||
    decodedFrame.includes("/") ||
    decodedFrame.includes("\\")
  ) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const filePath = path.join(flowersRoot, flower, decodedFrame);
    const file = await readFile(filePath);

    return new NextResponse(file, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
