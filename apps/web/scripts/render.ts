import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { storySchema } from "../src/lib/story";

async function main() {
  const [storyPath, outputPath, mediaUrlsPath] = process.argv.slice(2);
  if (!storyPath || !outputPath) {
    throw new Error("Usage: npm run render -- <story.json> <output.mp4>");
  }

  const story = storySchema.parse(
    JSON.parse(await readFile(resolve(storyPath), "utf8")),
  );
  if (story.scenes.some((scene) => scene.mediaPath) && !mediaUrlsPath) {
    throw new Error("This story uses private scene media. Render it through the signed-in companion.");
  }
  const serveUrl = await bundle({
    entryPoint: resolve("src/remotion/index.ts"),
  });
  const mediaUrls = mediaUrlsPath
    ? JSON.parse(await readFile(resolve(mediaUrlsPath), "utf8")) as Record<string, string>
    : {};
  const inputProps = { story, mediaUrls };
  const composition = await selectComposition({
    serveUrl,
    id: "ReelStudio",
    inputProps,
  });
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: "h264",
    outputLocation: resolve(outputPath),
    concurrency: 2,
  });
  console.log(`Rendered ${outputPath}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
