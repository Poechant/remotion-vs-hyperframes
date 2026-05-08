import { useEffect, useRef, useState } from "react";
import { ScaledFrame } from "./ScaledFrame";
import { injectHyperframesController } from "../hyperframesPreview";

interface Props {
  html: string;
}

export function HyperframesPlayer({ html }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!e.data || e.data.type !== "hf-state") return;
      if (e.data.status === "playing") setPlaying(true);
      else if (e.data.status === "paused" || e.data.status === "complete") {
        setPlaying(false);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  function send(action: "play" | "pause" | "restart") {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "hf-cmd", action },
      "*",
    );
  }

  async function onDownload() {
    if (downloading || !html) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const res = await fetch("/api/hyperframes/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as { mp4Url: string; filename: string };
      const a = document.createElement("a");
      a.href = data.mp4Url;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setDownloadError((err as Error).message);
    } finally {
      setDownloading(false);
    }
  }

  const downloadTitle = downloading
    ? "正在渲染（约 25s）…"
    : "运行 hyperframes render 生成 mp4 并下载（约 25s）";

  return (
    <div className="hf-player">
      <ScaledFrame
        ref={iframeRef}
        srcDoc={injectHyperframesController(html)}
        contentWidth={1920}
        contentHeight={1080}
        title="Hyperframes preview"
      />
      <div className="hf-controls">
        <button
          className="hf-btn primary"
          onClick={() => (playing ? send("pause") : send("play"))}
        >
          {playing ? "⏸ 暂停" : "▶ 播放"}
        </button>
        <button className="hf-btn" onClick={() => send("restart")}>
          ↻ 重播
        </button>
        <button
          className="hf-btn"
          onClick={onDownload}
          disabled={downloading || !html}
          title={downloadTitle}
        >
          {downloading ? "⏳ 渲染中…" : "⬇ 下载"}
        </button>
        {downloadError && (
          <span className="hf-download-err" title={downloadError}>
            失败
          </span>
        )}
      </div>
    </div>
  );
}
