import express, { type Request, type Response } from "express";
import cors from "cors";
import path from "node:path";
import { existsSync } from "node:fs";
import { callClaude, stripCodeFence } from "./claude.js";
import { HYPERFRAMES_SYSTEM, REMOTION_SYSTEM } from "./systemPrompts.js";
import {
  writeHyperframesHtml,
  renderHyperframesMp4,
  RENDERS_DIR,
} from "./hyperframes.js";
import {
  writeRemotionComposition,
  renderRemotion,
  extractDurationSeconds,
} from "./remotion.js";
import {
  HISTORY_ROOT,
  saveHistoryEntry,
  listHistory,
  readHistoryEntry,
} from "./history.js";
import type { GenerateResponse, SidePayload, Side } from "./types.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const REMOTION_OUT = path.resolve(process.cwd(), "../remotion-project/out");
const LIVE_MP4 = path.join(REMOTION_OUT, "video.mp4");

app.use("/assets/remotion", express.static(REMOTION_OUT));
app.use("/assets/remotion-history", express.static(HISTORY_ROOT));
app.use("/assets/hyperframes-renders", express.static(RENDERS_DIR));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

async function generateHyperframes(prompt: string): Promise<SidePayload> {
  try {
    const { text, ms: generateMs } = await callClaude(HYPERFRAMES_SYSTEM, prompt);
    const code = stripCodeFence(text);
    const prepareMs = await writeHyperframesHtml(code);
    return { code, generateMs, prepareMs };
  } catch (err) {
    return {
      code: "",
      generateMs: 0,
      prepareMs: 0,
      error: { message: (err as Error).message, stage: "generate" },
    };
  }
}

async function generateRemotion(prompt: string): Promise<SidePayload> {
  let code = "";
  let generateMs = 0;
  try {
    const r = await callClaude(REMOTION_SYSTEM, prompt);
    code = stripCodeFence(r.text);
    generateMs = r.ms;
    await writeRemotionComposition(code);
  } catch (err) {
    return {
      code: "",
      generateMs,
      prepareMs: 0,
      error: { message: (err as Error).message, stage: "generate" },
    };
  }

  try {
    const duration = extractDurationSeconds(code);
    const { ms: prepareMs } = await renderRemotion(duration);
    return {
      code,
      generateMs,
      prepareMs,
      videoUrl: `/assets/remotion/video.mp4?t=${Date.now()}`,
    };
  } catch (err) {
    return {
      code,
      generateMs,
      prepareMs: 0,
      error: { message: (err as Error).message, stage: "prepare" },
    };
  }
}

app.post("/api/generate", async (req: Request, res: Response) => {
  const { prompt } = req.body as { prompt?: string };
  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({ error: "prompt is required" });
  }

  const [hyperframes, remotion] = await Promise.all([
    generateHyperframes(prompt),
    generateRemotion(prompt),
  ]);

  const payload: GenerateResponse = { prompt, hyperframes, remotion };
  res.json(payload);

  saveHistoryEntry(prompt, hyperframes, remotion, LIVE_MP4).catch((err) => {
    console.error("[backend] failed to save history entry:", err);
  });
});

app.post("/api/regenerate", async (req: Request, res: Response) => {
  const { side, prompt } = req.body as { side?: Side; prompt?: string };
  if (!prompt || (side !== "hyperframes" && side !== "remotion")) {
    return res.status(400).json({ error: "side and prompt required" });
  }

  const result =
    side === "hyperframes"
      ? await generateHyperframes(prompt)
      : await generateRemotion(prompt);

  res.json(result);
});

app.get("/api/history", async (_req, res) => {
  try {
    const items = await listHistory();
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get("/api/history/:id", async (req, res) => {
  try {
    const entry = await readHistoryEntry(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: "not found" });
    }
    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post("/api/hyperframes/render", async (req, res) => {
  try {
    const html = (req.body as { html?: string })?.html;
    const { filename, ms } = await renderHyperframesMp4(html);
    res.json({
      mp4Url: `/assets/hyperframes-renders/${encodeURIComponent(filename)}`,
      filename,
      ms,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const PORT = Number(process.env.PORT ?? 3030);
app.listen(PORT, () => {
  console.log(`[backend] listening on http://localhost:${PORT}`);

  const assetsDir = path.resolve(process.cwd(), "../assets");
  if (!existsSync(assetsDir)) {
    console.warn(`[backend] WARNING: assets dir missing at ${assetsDir}`);
  }
});
