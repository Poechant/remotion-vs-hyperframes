import { forwardRef, useLayoutEffect, useRef, useState } from "react";

interface Props {
  srcDoc: string;
  contentWidth: number;
  contentHeight: number;
  title?: string;
}

/**
 * Renders fixed-size HTML in an iframe, CSS-scaled to fit its container while
 * preserving aspect ratio. Centered, with black bars on the unused axis.
 *
 * Forwards a ref to the underlying iframe so callers can postMessage to it.
 */
export const ScaledFrame = forwardRef<HTMLIFrameElement, Props>(
  function ScaledFrame({ srcDoc, contentWidth, contentHeight, title }, ref) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0);

    useLayoutEffect(() => {
      const el = wrapRef.current;
      if (!el) return;

      const recompute = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (w === 0 || h === 0) return;
        setScale(Math.min(w / contentWidth, h / contentHeight));
      };

      recompute();
      const ro = new ResizeObserver(recompute);
      ro.observe(el);
      return () => ro.disconnect();
    }, [contentWidth, contentHeight]);

    const scaledW = contentWidth * scale;
    const scaledH = contentHeight * scale;

    return (
      <div ref={wrapRef} className="scaled-frame-wrap">
        <iframe
          ref={ref}
          title={title ?? "scaled-frame"}
          srcDoc={srcDoc}
          className="scaled-frame"
          style={{
            width: contentWidth,
            height: contentHeight,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            position: "absolute",
            left: `calc(50% - ${scaledW / 2}px)`,
            top: `calc(50% - ${scaledH / 2}px)`,
            visibility: scale > 0 ? "visible" : "hidden",
          }}
        />
      </div>
    );
  },
);
