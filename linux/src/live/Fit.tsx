// Shows a live component at its real size, scaled down only when the space it
// is given is smaller: Bloom's surfaces have fixed sizes, and squeezing them
// would break the shell's layout. Scaling follows the width everywhere, and
// with `fill` also the height while the home page pins each section to one
// viewport (TideStage's pinned mode).
import { useEffect, useRef, useState, type ReactNode } from "react";

/** TideStage pins its scenes on screens this size and up. */
const PINNED = "(min-width: 768px) and (min-height: 640px)";

export function Fit({
  children,
  origin = "top",
  fill = false,
  reference,
  width,
  hug = false,
  reflow = false,
}: {
  children: ReactNode;
  origin?: "top" | "bottom";
  /** Take the height left in the section, and scale to fit it, when pinned. */
  fill?: boolean;
  /** Scale against this height rather than the current one, so a surface that resizes doesn't rescale. */
  reference?: number;
  /** Lay the child out at this width (or less) instead of its own, for components that reflow. */
  width?: number;
  /**
   * Pinned, with fill: keep the child at its full layout width and size this
   * box to the scaled child, so the plate around it hugs it instead of
   * stretching to the section's height.
   */
  hug?: boolean;
  /** With hug: reflow to the width instead of keeping the full layout width. */
  reflow?: boolean;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0, outerWidth: 0, pinned: false, wide: false });

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const query = window.matchMedia(PINNED);
    const measure = () => {
      const pinned = fill && query.matches;
      const w = i.offsetWidth;
      const h = i.offsetHeight;
      let scale = Math.min(1, o.clientWidth / Math.max(1, w));
      const room = pinned ? (hug ? roomIn(o) : o.clientHeight) : 0;
      if (pinned && room > 0) scale = Math.min(scale, room / Math.max(1, reference ?? h));
      setFit({ scale, height: h * scale, outerWidth: o.clientWidth, pinned: pinned && !hug, wide: pinned && hug && !reflow });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    query.addEventListener("change", measure);
    measure();
    return () => {
      ro.disconnect();
      query.removeEventListener("change", measure);
    };
  }, [fill, reference, hug, reflow]);

  return (
    <div
      ref={outer}
      className={`relative w-full overflow-hidden ${fill && !hug ? "fit-fill" : ""}`}
      style={{ height: fit.pinned ? undefined : fit.height || undefined }}
    >
      <div
        ref={inner}
        className="absolute left-1/2"
        style={{
          [origin]: 0,
          // Pinned and hugging, the child keeps its full layout and is scaled; otherwise it reflows to the width.
          width: width ? (fit.wide ? width : Math.min(width, fit.outerWidth || width)) : "max-content",
          transform: `translateX(-50%) scale(${fit.scale})`,
          transformOrigin: `${origin} center`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * The height this box may take: the section's stage, less everything else in
 * it (the other rows, their gaps, and the padding between this box and the
 * stage).
 */
function roomIn(box: HTMLElement) {
  const stage = box.closest<HTMLElement>(".showcase-stage");
  if (!stage) return 0;
  const rows = Array.from(stage.children) as HTMLElement[];
  const gap = parseFloat(getComputedStyle(stage).rowGap) || 0;
  const used = rows.reduce((sum, row) => sum + row.offsetHeight, 0) + gap * Math.max(0, rows.length - 1);
  return stage.clientHeight - (used - box.offsetHeight);
}
