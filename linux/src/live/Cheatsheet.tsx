// Bloom's keybind cheatsheet, live: CheatsheetView.qml ported to React. The
// groups come from Bloom's real `hyprctl binds -j` through the shell's own
// cheatsheet.parse(), and columns() lays them out for the width.
import { useEffect, useRef, useState } from "react";
import * as Logic from "../vendor/bloom-shell/modules/cheatsheet/cheatsheet.js";
import * as Tokens from "../vendor/bloom-shell/common/tokens.js";
import binds from "../data/bloom-demo/hyprctl-binds.json?raw";
import { COMPOSITOR_BLUR } from "./motion";

const C = Tokens.cheatsheet;
type Group = { name: string; binds: { keys: string[]; text: string }[] };
const GROUPS: Group[] = Logic.parse(binds);

/**
 * The shell lays out three columns in its 1080 px card. The longest row
 * (three keys and a label) fits a 240 px column, so three columns hold down
 * to 760 px; narrower cards get fewer, at full text size.
 */
function columnCount(width: number) {
  return width >= 760 ? 3 : width >= 520 ? 2 : 1;
}

export function LiveCheatsheet() {
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(3);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setCount(columnCount(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const columns: Group[][] = Logic.columns(GROUPS, count);

  return (
    <div
      ref={ref}
      className="bloom-live w-full"
      style={{
        ...COMPOSITOR_BLUR,
        maxWidth: C.width,
        padding: C.padding,
        borderRadius: Tokens.launcher.radius,
        background: "var(--bloom-bg-expanded)",
        border: "1px solid var(--bloom-border)",
        boxShadow: `0 12px ${Tokens.dock.popup.shadow.blur}px rgba(0, 0, 0, ${Tokens.dock.popup.shadow.alpha})`,
      }}
    >
      <div className="grid" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, columnGap: C.gap }}>
        {columns.map((column, i) => (
          <div key={i} className="flex flex-col" style={{ gap: C.gap }}>
            {column.map((group) => (
              <section key={group.name} className="flex flex-col" style={{ gap: C.rowGap }}>
                <h4 className="m-0" style={{ fontSize: C.title, fontWeight: 600 }}>
                  {group.name}
                </h4>
                {group.binds.map((bind) => (
                  <div key={bind.text} className="flex min-w-0 items-center">
                    <span className="flex shrink-0" style={{ gap: C.capGap }}>
                      {bind.keys.map((key, k) => (
                        <kbd
                          key={k}
                          className="flex items-center justify-center"
                          style={{
                            height: C.capHeight,
                            paddingInline: C.capPadding,
                            borderRadius: C.capRadius,
                            background: "var(--bloom-group-bg)",
                            fontFamily: "inherit",
                            fontSize: C.cap,
                            fontWeight: 500,
                          }}
                        >
                          {key}
                        </kbd>
                      ))}
                    </span>
                    <span
                      className="truncate"
                      style={{ marginLeft: C.capGap * 2, fontSize: C.text, color: "var(--bloom-text-muted)" }}
                    >
                      {bind.text}
                    </span>
                  </div>
                ))}
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
