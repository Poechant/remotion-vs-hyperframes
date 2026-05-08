import { useCallback, useRef, useState } from "react";
import type { SidePayload, Side } from "../types";
import { CodeBlock } from "./CodeBlock";
import { formatDuration } from "../format";

interface Props {
  title: string;
  side: Side;
  payload: SidePayload | null;
  loading: boolean;
  prepareLabel: string;
  language: "tsx" | "html";
  onRetry: () => void;
  renderPreview: (payload: SidePayload) => React.ReactNode;
  actions?: React.ReactNode;
}

const MIN_RATIO = 0.1;
const MAX_RATIO = 0.9;

export function Panel({
  title,
  side,
  payload,
  loading,
  prepareLabel,
  language,
  onRetry,
  renderPreview,
  actions,
}: Props) {
  const [codeRatio, setCodeRatio] = useState(0.5);
  const [dragging, setDragging] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  const onSplitterDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setDragging(true);

    const onMove = (ev: MouseEvent) => {
      const el = bodyRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const y = ev.clientY - rect.top;
      const raw = y / rect.height;
      const clamped = Math.max(MIN_RATIO, Math.min(MAX_RATIO, raw));
      setCodeRatio(clamped);
    };

    const onUp = () => {
      setDragging(false);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, []);

  return (
    <section className={`panel panel-${side}`}>
      <header className="panel-header">
        <h2>{title}</h2>
        <div className="metrics">
          <span>
            代码生成{" "}
            <strong>
              {loading ? "…" : payload ? formatDuration(payload.generateMs) : "—"}
            </strong>
          </span>
          <span>
            {prepareLabel}{" "}
            <strong>
              {loading ? "…" : payload ? formatDuration(payload.prepareMs) : "—"}
            </strong>
          </span>
        </div>
        {actions && <div className="panel-actions">{actions}</div>}
      </header>

      <div
        ref={bodyRef}
        className={`panel-body ${dragging ? "dragging" : ""}`}
      >
        <div
          className="panel-code"
          style={{ flexBasis: `${codeRatio * 100}%` }}
        >
          <CodeBlock code={payload?.code ?? ""} language={language} />
        </div>

        <div
          className={`panel-splitter ${dragging ? "active" : ""}`}
          onMouseDown={onSplitterDown}
          role="separator"
          aria-orientation="horizontal"
          title="上下拖拽调整代码区与预览区高度"
        />

        <div
          className="panel-preview"
          style={{ flexBasis: `${(1 - codeRatio) * 100}%` }}
        >
          {loading && <div className="placeholder">生成中…</div>}
          {!loading && payload?.error && (
            <div className="error-box">
              <div className="error-stage">[{payload.error.stage}] 失败</div>
              <pre className="error-msg">{payload.error.message}</pre>
              <button className="retry-btn" onClick={onRetry}>
                重试
              </button>
            </div>
          )}
          {!loading && payload && !payload.error && renderPreview(payload)}
          {!loading && !payload && (
            <div className="placeholder">输入 prompt 后点击生成对比</div>
          )}
        </div>
      </div>
    </section>
  );
}
