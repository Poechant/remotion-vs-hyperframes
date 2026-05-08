import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const REMOTION_DIR = path.resolve(process.cwd(), "../remotion-project");
const COMPOSITION_PATH = path.join(REMOTION_DIR, "src", "Composition.tsx");
const OUT_DIR = path.join(REMOTION_DIR, "out");
const OUT_PATH = path.join(OUT_DIR, "video.mp4");
const ENTRY = path.join(REMOTION_DIR, "src", "index.ts");

export interface RemotionRenderResult {
  outPath: string;
  ms: number;
}

/**
 * Parses `// @duration-seconds: 3` trailing comment Claude is asked to emit.
 * Falls back to 5 seconds if missing.
 */
export function extractDurationSeconds(code: string): number {
  const m = code.match(/@duration-seconds\s*:\s*([0-9]+(?:\.[0-9]+)?)/);
  if (!m) return 5;
  const n = parseFloat(m[1]);
  return Number.isFinite(n) && n > 0 && n <= 60 ? n : 5;
}

export async function writeRemotionComposition(code: string): Promise<void> {
  await mkdir(path.dirname(COMPOSITION_PATH), { recursive: true });
  await writeFile(COMPOSITION_PATH, code, "utf8");
}

export async function renderRemotion(durationSeconds: number): Promise<RemotionRenderResult> {
  await mkdir(OUT_DIR, { recursive: true });
  const start = Date.now();

  const bundleLocation = await bundle({
    entryPoint: ENTRY,
    webpackOverride: (c) => c,
  });

  const fps = 30;
  const durationInFrames = Math.max(1, Math.round(durationSeconds * fps));

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: "MyComp",
    inputProps: {},
  });

  await renderMedia({
    composition: {
      ...composition,
      durationInFrames,
      fps,
    },
    serveUrl: bundleLocation,
    codec: "h264",
    outputLocation: OUT_PATH,
    inputProps: {},
  });

  return { outPath: OUT_PATH, ms: Date.now() - start };
}
