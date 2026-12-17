// Bloom's Alt + Tab switcher, live: SwitcherView.qml ported to React, with
// the shell's own switcher.js. The previews are the real windows, cut from
// the floating desktop render at the rectangles the render placed them.
import { useEffect, useRef, useState } from "react";
import * as Tokens from "../vendor/bloom-shell/common/tokens.js";
import * as Logic from "../vendor/bloom-shell/modules/switcher/switcher.js";
import { COMPOSITOR_BLUR, accentAlpha } from "./motion";

const W = Tokens.switcher;
const POPUP = Tokens.dock.popup;
/** The render's desktop is 1470 × 956 logical pixels. */
const SCREEN = { width: 1470, height: 956 };

/** render-kit/bin/place.lua: where each window floats in desktop-floating. */
const WINDOWS = [
  { id: "org.kde.dolphin", title: "Home — Dolphin", rect: [750, 118, 660, 430] },
  { id: "kitty", title: "~/Projects/bloom-dots", rect: [380, 400, 720, 440] },
  { id: "io.missioncenter.MissionCenter", title: "Mission Center", rect: [60, 74, 780, 480] },
] as const;

function Preview({ rect }: { rect: readonly [number, number, number, number] }) {
  const boxW = W.tile.width - 2 * W.tile.padding;
  const boxH = W.tile.preview;
  const [x, y, w, h] = rect;
  const scale = Math.min(boxW / w, boxH / h);
  return (
    <span
      className="flex items-center justify-center overflow-hidden"
      style={{ width: boxW, height: boxH, borderRadius: Tokens.overview.windowRadius, background: "rgba(255, 255, 255, 0.06)", border: "1px solid rgba(255, 255, 255, 0.12)" }}
    >
      <span
        aria-hidden="true"
        style={{
          width: w * scale,
          height: h * scale,
          backgroundImage: "url(/ui/03-windows--desktop-floating.webp)",
          backgroundSize: `${SCREEN.width * scale}px ${SCREEN.height * scale}px`,
          backgroundPosition: `${-x * scale}px ${-y * scale}px`,
        }}
      />
    </span>
  );
}

export function LiveSwitcher() {
  const [index, setIndex] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  const n = WINDOWS.length;
  const columns = Logic.columns(n, W.columns);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key === "ArrowRight") setIndex((i) => (e.shiftKey && e.key === "Tab" ? (i - 1 + n) % n : (i + 1) % n));
      else if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + n) % n);
      else return;
      e.preventDefault();
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [n]);

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="listbox"
      aria-label="Alt + Tab: press Tab or the arrow keys to step through windows"
      className="bloom-live outline-none focus-visible:ring-2 focus-visible:ring-[var(--bloom-accent)]"
      style={{
        ...COMPOSITOR_BLUR,
        display: "grid",
        gridTemplateColumns: `repeat(${columns}, ${W.tile.width}px)`,
        gap: W.gap,
        padding: W.padding,
        borderRadius: Tokens.launcher.radius,
        // SwitcherView.qml's own theme: a denser fill than the other surfaces.
        background: "rgba(0, 0, 0, 0.92)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        boxShadow: `0 12px ${POPUP.shadow.blur}px rgba(0,0,0,${POPUP.shadow.alpha})`,
        maxWidth: "100%",
      }}
    >
      {WINDOWS.map((win, i) => {
        const on = i === Logic.clamp(index, n);
        return (
          <div
            key={win.id}
            role="option"
            aria-selected={on}
            onMouseEnter={() => setIndex(i)}
            className="flex cursor-pointer flex-col"
            style={{
              padding: W.tile.padding,
              gap: W.tile.gap,
              borderRadius: W.tile.radius,
              background: on ? accentAlpha(POPUP.selectedAlpha) : "transparent",
              boxShadow: on ? `inset 0 0 0 1px ${accentAlpha(POPUP.selectedEdgeAlpha)}` : "none",
            }}
          >
            <Preview rect={win.rect} />
            <span className="flex min-w-0 items-center" style={{ gap: W.tile.gap }}>
              <img src={`/live/app-icons/${win.id}.svg`} alt="" width={W.tile.icon} height={W.tile.icon} />
              <span className="truncate" style={{ fontSize: W.tile.title, fontWeight: 500 }}>
                {win.title}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
