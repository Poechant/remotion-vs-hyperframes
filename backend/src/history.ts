import { mkdir, writeFile, readFile, readdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import type { GenerateResponse, SidePayload } from "./types.js";

export const HISTORY_ROOT = path.resolve(process.cwd(), "history");

interface HistoryMeta {
  id: string;
  time: string;
  prompt: string;
  hyperframes: SidePayload;
  remotion: SidePayload;
}

interface HistoryListItem {
  id: string;
  time: string;
  prompt: string;
  hfOk: boolean;
  rmOk: boolean;
}

async function ensureRoot(): Promise<void> {
  await mkdir(HISTORY_ROOT, { recursive: true });
}

/**
 * Persist a generation result. Writes meta.json, copies the generated code,
 * and (if available) copies the rendered mp4 to a history folder.
 *
 * The video URL inside the persisted meta is rewritten to point at
 * /assets/remotion-history/<id>/video.mp4 so loaded entries serve the
 * frozen mp4 instead of the live one which gets overwritten on each render.
 */
export async function saveHistoryEntry(
  prompt: string,
  hyperframes: SidePayload,
  remotion: SidePayload,
  liveMp4Path: string,
): Promise<HistoryMeta> {
  await ensureRoot();
  const id = String(Date.now());
  const dir = path.join(HISTORY_ROOT, id);
  await mkdir(dir, { recursive: true });

  // Save code copies (best-effort; only if non-empty)
  if (hyperframes.code) {
    await writeFile(path.join(dir, "hyperframes.html"), hyperframes.code, "utf8");
  }
  if (remotion.code) {
    await writeFile(path.join(dir, "remotion.tsx"), remotion.code, "utf8");
  }

  // Snapshot mp4 if it was rendered successfully
  const persistedRemotion: SidePayload = { ...remotion };
  if (!remotion.error && existsSync(liveMp4Path)) {
    const dst = path.join(dir, "video.mp4");
    await copyFile(liveMp4Path, dst);
    persistedRemotion.videoUrl = `/assets/remotion-history/${id}/video.mp4`;
  } else {
    persistedRemotion.videoUrl = undefined;
  }

  // Hyperframes previewUrl is not stable across server restarts; clear it so
  // frontend uses srcdoc(code) when loading history.
  const persistedHyperframes: SidePayload = { ...hyperframes, previewUrl: undefined };

  const meta: HistoryMeta = {
    id,
    time: new Date().toISOString(),
    prompt,
    hyperframes: persistedHyperframes,
    remotion: persistedRemotion,
  };
  await writeFile(path.join(dir, "meta.json"), JSON.stringify(meta, null, 2), "utf8");
  return meta;
}

export async function listHistory(): Promise<HistoryListItem[]> {
  await ensureRoot();
  const entries = await readdir(HISTORY_ROOT, { withFileTypes: true });
  const items: HistoryListItem[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const metaPath = path.join(HISTORY_ROOT, e.name, "meta.json");
    if (!existsSync(metaPath)) continue;
    try {
      const raw = await readFile(metaPath, "utf8");
      const meta = JSON.parse(raw) as HistoryMeta;
      items.push({
        id: meta.id,
        time: meta.time,
        prompt: meta.prompt,
        hfOk: !meta.hyperframes.error,
        rmOk: !meta.remotion.error,
      });
    } catch {
      // skip malformed
    }
  }
  // Newest first.
  items.sort((a, b) => (a.id < b.id ? 1 : -1));
  return items;
}

export async function readHistoryEntry(id: string): Promise<HistoryMeta | null> {
  // Defend against path traversal.
  if (!/^\d+$/.test(id)) return null;
  const metaPath = path.join(HISTORY_ROOT, id, "meta.json");
  if (!existsSync(metaPath)) return null;
  const raw = await readFile(metaPath, "utf8");
  return JSON.parse(raw) as HistoryMeta;
}

export type { HistoryMeta, HistoryListItem };

export function historyDir(id: string): string {
  return path.join(HISTORY_ROOT, id);
}
