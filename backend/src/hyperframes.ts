import { execFile } from "node:child_process";
import { writeFile, mkdir, readdir, stat } from "node:fs/promises";
import { promisify } from "node:util";
import path from "node:path";

const execFileP = promisify(execFile);

export const HYPERFRAMES_DIR = path.resolve(process.cwd(), "../hyperframes-project");
const INDEX_PATH = path.join(HYPERFRAMES_DIR, "index.html");
export const RENDERS_DIR = path.join(HYPERFRAMES_DIR, "renders");

/**
 * Write the LLM-generated HTML to hyperframes-project/index.html.
 * Returns ms spent (writes are essentially instant; reported for parity
 * with the Remotion side's render time).
 */
export async function writeHyperframesHtml(html: string): Promise<number> {
  const start = Date.now();
  await mkdir(HYPERFRAMES_DIR, { recursive: true });
  await writeFile(INDEX_PATH, html, "utf8");
  return Date.now() - start;
}

export interface HyperframesRenderResult {
  filename: string;
  ms: number;
}

/**
 * Run `npm run render` in hyperframes-project to produce an MP4. If `html`
 * is provided, it is written to index.html first so the render reflects
 * exactly that content (used to render historical entries on demand).
 * Otherwise the current index.html is used.
 *
 * Hyperframes writes timestamped files into renders/; we diff before/after
 * to find the new one. Only invoked on demand (download button).
 */
export async function renderHyperframesMp4(
  html?: string,
): Promise<HyperframesRenderResult> {
  const start = Date.now();
  if (html) {
    await writeHyperframesHtml(html);
  }
  await mkdir(RENDERS_DIR, { recursive: true });

  const before = new Set<string>(
    (await readdir(RENDERS_DIR)).filter((f) => f.endsWith(".mp4")),
  );

  await execFileP("npm", ["run", "render"], {
    cwd: HYPERFRAMES_DIR,
    timeout: 5 * 60_000,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, FORCE_COLOR: "0" },
  });

  const after = (await readdir(RENDERS_DIR)).filter((f) => f.endsWith(".mp4"));
  const fresh = after.filter((f) => !before.has(f));
  if (fresh.length === 0) {
    throw new Error("hyperframes render finished but produced no new mp4");
  }

  let newest = fresh[0];
  let newestTime = 0;
  for (const f of fresh) {
    const st = await stat(path.join(RENDERS_DIR, f));
    if (st.mtimeMs > newestTime) {
      newestTime = st.mtimeMs;
      newest = f;
    }
  }

  return { filename: newest, ms: Date.now() - start };
}
