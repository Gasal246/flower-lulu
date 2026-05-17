import { readdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const flowersRoot = path.join(process.cwd(), "flowers");
const allowedFlowers = new Set(["rose", "edelweiss"]);
const imageExtensions = new Set([".jpg", ".jpeg"]);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const flower = searchParams.get("flower") || "rose";

  if (!allowedFlowers.has(flower)) {
    return NextResponse.json({ frames: [] }, { status: 400 });
  }

  try {
    const files = await readdir(path.join(flowersRoot, flower));
    const frames = files
      .filter((file) => imageExtensions.has(path.extname(file).toLowerCase()))
      .sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
      )
      .map((file) => `/api/flowers/${flower}/${encodeURIComponent(file)}`);

    return NextResponse.json({ frames });
  } catch {
    return NextResponse.json({ frames: [] });
  }
}
