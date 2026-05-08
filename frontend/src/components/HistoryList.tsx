import { useEffect } from "react";

export interface HistoryItem {
  id: string;
  time: string;
  prompt: string;
  hfOk: boolean;
  rmOk: boolean;
}

interface Props {
  items: HistoryItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClearSelection: () => void;
  onRefresh: () => void;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

export function HistoryList({
  items,
  selectedId,
  onSelect,
  onClearSelection,
  onRefresh,
}: Props) {
  useEffect(() => {
    onRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <aside className="history">
      <div className="history-head">
        <span>历史 ({items.length})</span>
        <button
          className="history-current"
          onClick={onClearSelection}
          disabled={selectedId === null}
          title="返回到当前生成结果"
        >
          当前
        </button>
      </div>
      <ul className="history-list">
        {items.length === 0 && (
          <li className="history-empty">尚无历史记录</li>
        )}
        {items.map((it) => (
          <li
            key={it.id}
            className={`history-item ${selectedId === it.id ? "selected" : ""}`}
            onClick={() => onSelect(it.id)}
            title={it.prompt}
          >
            <div className="history-line-1">
              <span className="history-time">{formatTime(it.time)}</span>
              <span className="history-flags">
                <span className={`flag ${it.hfOk ? "ok" : "bad"}`} title="Hyperframes">
                  H
                </span>
                <span className={`flag ${it.rmOk ? "ok" : "bad"}`} title="Remotion">
                  R
                </span>
              </span>
            </div>
            <div className="history-prompt">{truncate(it.prompt, 60)}</div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
