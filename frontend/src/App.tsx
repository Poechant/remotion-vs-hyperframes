import { useCallback, useState } from "react";
import type { GenerateResponse, SidePayload, Side } from "./types";
import { EXAMPLE_PROMPTS } from "./prompts";
import { Panel } from "./components/Panel";
import { HistoryList, type HistoryItem } from "./components/HistoryList";
import { HyperframesPlayer } from "./components/HyperframesPlayer";

interface HistoryEntry {
  id: string;
  time: string;
  prompt: string;
  hyperframes: SidePayload;
  remotion: SidePayload;
}

export function App() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [hyperframes, setHyperframes] = useState<SidePayload | null>(null);
  const [remotion, setRemotion] = useState<SidePayload | null>(null);
  const [retrySide, setRetrySide] = useState<Side | null>(null);

  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [viewingHistoryId, setViewingHistoryId] = useState<string | null>(null);

  const refreshHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/history");
      const data = (await res.json()) as { items: HistoryItem[] };
      setHistoryItems(data.items ?? []);
    } catch {
      // ignore
    }
  }, []);

  async function submit() {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setViewingHistoryId(null);
    setHyperframes(null);
    setRemotion(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data: GenerateResponse = await res.json();
      setHyperframes(data.hyperframes);
      setRemotion(data.remotion);
      // History was just persisted; pick it up.
      refreshHistory();
    } catch (err) {
      const msg = (err as Error).message;
      const errPayload: SidePayload = {
        code: "",
        generateMs: 0,
        prepareMs: 0,
        error: { message: msg, stage: "generate" },
      };
      setHyperframes(errPayload);
      setRemotion(errPayload);
    } finally {
      setLoading(false);
    }
  }

  async function retry(side: Side) {
    if (!prompt.trim() || viewingHistoryId !== null) return;
    setRetrySide(side);
    try {
      const res = await fetch("/api/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ side, prompt }),
      });
      const data: SidePayload = await res.json();
      if (side === "hyperframes") setHyperframes(data);
      else setRemotion(data);
    } finally {
      setRetrySide(null);
    }
  }

  async function loadHistory(id: string) {
    try {
      const res = await fetch(`/api/history/${id}`);
      if (!res.ok) return;
      const data = (await res.json()) as HistoryEntry;
      setViewingHistoryId(id);
      setPrompt(data.prompt);
      setHyperframes(data.hyperframes);
      setRemotion(data.remotion);
    } catch {
      // ignore
    }
  }

  function clearHistorySelection() {
    setViewingHistoryId(null);
  }

  return (
    <div className="app">
      <HistoryList
        items={historyItems}
        selectedId={viewingHistoryId}
        onSelect={loadHistory}
        onClearSelection={clearHistorySelection}
        onRefresh={refreshHistory}
      />

      <div className="main">
        <header className="topbar">
          <h1>
            Hyperframes vs Remotion{" "}
            {viewingHistoryId && <span className="badge-history">浏览历史</span>}
          </h1>
          <p className="subtitle">
            同一个 prompt，让 Claude 分别生成两套代码并以各自的原生方式渲染
          </p>
        </header>

        <section className="prompt-bar">
          <textarea
            className="prompt-input"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="在这里输入 prompt，或点击下方示例"
            rows={3}
          />
          <button
            className="submit-btn"
            onClick={submit}
            disabled={loading || !prompt.trim()}
          >
            {loading ? "生成中…" : "生成对比"}
          </button>
        </section>

        <section className="examples">
          <span className="examples-label">示例：</span>
          {EXAMPLE_PROMPTS.map((p) => (
            <button
              key={p.id}
              className={`example-btn cat-${p.category}`}
              onClick={() => setPrompt(p.text)}
              disabled={loading}
              title={p.category === "procedural" ? "程序化动画" : "素材合成"}
            >
              {p.text}
            </button>
          ))}
        </section>

        <main className="panels">
          <Panel
            title="Hyperframes"
            side="hyperframes"
            payload={hyperframes}
            loading={loading || retrySide === "hyperframes"}
            prepareLabel="写盘"
            language="html"
            onRetry={() => retry("hyperframes")}
            renderPreview={(p) => {
              if (!p.code) {
                return <div className="placeholder">无预览</div>;
              }
              return <HyperframesPlayer key={p.code} html={p.code} />;
            }}
          />
          <Panel
            title="Remotion"
            side="remotion"
            payload={remotion}
            loading={loading || retrySide === "remotion"}
            prepareLabel="视频渲染"
            language="tsx"
            onRetry={() => retry("remotion")}
            renderPreview={(p) =>
              p.videoUrl ? (
                <video
                  key={p.videoUrl}
                  className="preview-video"
                  src={p.videoUrl}
                  controls
                  autoPlay
                />
              ) : (
                <div className="placeholder">无视频</div>
              )
            }
          />
        </main>
      </div>
    </div>
  );
}
