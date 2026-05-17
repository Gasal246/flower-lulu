import FlowerExperience from "@/components/FlowerExperience";
import { readdir } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-static";

const flowersRoot = path.join(process.cwd(), "public", "flowers");
const imageExtensions = new Set([".jpg", ".jpeg"]);
const flowerIds = ["rose", "edelweiss"];

async function getFlowerFrames() {
  const entries = await Promise.all(
    flowerIds.map(async (flowerId) => {
      try {
        const files = await readdir(path.join(flowersRoot, flowerId));
        const frames = files
          .filter((file) => imageExtensions.has(path.extname(file).toLowerCase()))
          .sort((a, b) =>
            a.localeCompare(b, undefined, {
              numeric: true,
              sensitivity: "base",
            }),
          )
          .map((file) => `/flowers/${flowerId}/${encodeURIComponent(file)}`);

        return [flowerId, frames];
      } catch {
        return [flowerId, []];
      }
    }),
  );

  return Object.fromEntries(entries);
}

export default async function Home() {
  const flowerFrames = await getFlowerFrames();

  return <FlowerExperience flowerFrames={flowerFrames} />;
}
