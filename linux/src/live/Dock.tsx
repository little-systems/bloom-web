// Bloom's dock, live: DockView.qml, DockIcon.qml and WorkspaceSegment.qml
// ported to React. The row comes from the shell's own dock.js (buildItems,
// slots, layout, dotCount); the outline is the shell's edge contour, flipped
// for the bottom edge.
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import * as Tokens from "../vendor/bloom-shell/common/tokens.js";
import * as Edge from "../vendor/bloom-shell/common/edge.js";
import * as Dock from "../vendor/bloom-shell/modules/dock/dock.js";
import desktop from "../data/bloom-demo/desktop.json";
import { Icon } from "./kit";
import { COMPOSITOR_BLUR, spring } from "./motion";

const D = Tokens.dock;
const SP = Tokens.springs;
const FLARE = Tokens.edge.flareSize;

/** The render's desktop: kitty, Dolphin and Mission Center are open; Firefox is pinned. */
const RUNNING: Record<string, number> = { kitty: 1, "org.kde.dolphin": 1, "io.missioncenter.MissionCenter": 1 };
const APPS = Object.fromEntries(desktop.launcherApps.map((a) => [a.id, { name: a.name, icon: `/live/${a.icon.replace(/^assets\//, "")}` }]));

const ITEMS = Dock.buildItems(
  desktop.dockPins,
  Object.entries(RUNNING).map(([id, n]) => ({ id, cls: id, windows: Array.from({ length: n }, (_, i) => ({ address: `${id}-${i}`, focus: i })) })),
  [],
  (id: string) => APPS[id] ?? { name: id, icon: "" },
);

type Slot = { key: string; kind: string; name: string; icon: string; windows: number; backgroundDot?: boolean };

function Tile({ children, width = D.iconBox }: { children: React.ReactNode; width?: number }) {
  return (
    <span
      className="relative flex items-center justify-center"
      style={{
        width,
        height: D.iconBox,
        borderRadius: D.iconRadius,
        background: "linear-gradient(rgba(255,255,255,0.2), rgba(255,255,255,0.05))",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
      }}
    >
      {children}
    </span>
  );
}

function Tooltip({ text, shown }: { text: string; shown: boolean }) {
  const T = D.tooltip;
  return (
    <AnimatePresence>
      {shown ? (
        <motion.span
          className="pointer-events-none absolute left-1/2 whitespace-nowrap"
          style={{
            bottom: T.offset + 4,
            x: "-50%",
            padding: `${T.paddingV}px ${T.paddingH}px`,
            borderRadius: T.radius,
            fontSize: T.size,
            background: `rgba(0,0,0,${T.alpha})`,
            color: "white",
          }}
          initial={{ opacity: 0, y: T.slide, scale: T.from }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: T.slide, scale: T.from }}
          transition={{ duration: T.fadeMs / 1000 }}
        >
          {text}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

function AppIcon({ slot }: { slot: Slot }) {
  const [hover, setHover] = useState(false);
  const dots = slot.windows > 0 ? Dock.dotCount(slot.windows) : slot.backgroundDot ? 1 : 0;
  return (
    <span
      className="relative flex"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <Tooltip text={slot.name} shown={hover} />
      <motion.span
        role="img"
        tabIndex={0}
        aria-label={slot.name}
        className="inline-block rounded-lg focus-visible:outline focus-visible:outline-2"
        animate={{ y: hover ? D.hover.y : 0, scale: hover ? D.hover.scale : 1 }}
        transition={{ y: spring(SP.hoverY), scale: spring(SP.hoverScale) }}
      >
        <Tile>
          <img src={slot.icon} alt="" width={D.iconImage} height={D.iconImage} />
        </Tile>
      </motion.span>
      <span className="absolute left-1/2 flex -translate-x-1/2" style={{ top: D.iconBox + D.dot.offset - D.dot.size + 2, gap: D.dot.gap }}>
        {Array.from({ length: dots }, (_, i) => (
          <span
            key={i}
            style={{
              width: D.dot.size,
              height: D.dot.size,
              borderRadius: "50%",
              background: slot.windows > 0 ? "white" : "rgba(255,255,255,0.45)",
              boxShadow: slot.windows > 0 ? `0 0 ${D.dot.glow}px rgba(255,255,255,0.6)` : "none",
            }}
          />
        ))}
      </span>
    </span>
  );
}

function Workspaces({ active, onPick }: { active: number; onPick: (n: number) => void }) {
  const W = D.workspaces;
  const cells = desktop.workspaces;
  return (
    <Tile width={Dock.segmentWidth(cells.length)}>
      <span className="relative flex" style={{ width: Dock.segmentWidth(cells.length), height: D.iconBox, paddingInline: W.padding, gap: W.gap, alignItems: "center" }}>
        <motion.span
          className="absolute"
          style={{ top: (D.iconBox - W.cell) / 2, width: W.cell, height: W.cell, borderRadius: W.cellRadius, background: `rgba(255,255,255,${W.highlightAlpha})` }}
          animate={{ left: W.padding + cells.indexOf(active) * (W.cell + W.gap) }}
          transition={spring(SP.dockLayout)}
        />
        {cells.map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`Workspace ${n}`}
            aria-current={n === active}
            onClick={() => onPick(n)}
            className="relative cursor-pointer border-0 bg-transparent p-0"
            style={{ width: W.cell, height: W.cell, fontSize: W.size, color: "white", opacity: n === active ? 1 : W.idleOpacity }}
          >
            {n}
          </button>
        ))}
      </span>
    </Tile>
  );
}

export function LiveDock() {
  const [active, setActive] = useState(desktop.workspaces[desktop.workspaces.length - 1]);
  const slots: Slot[] = [
    ...Dock.slots(ITEMS, true, desktop.workspaces, [], "none", [], true, { icons: true, ids: [] }),
  ];
  const keys = slots.map((s) => s.key);
  const width = Dock.layout(keys, desktop.workspaces.length).width + 2 * D.padding;
  const height = D.height;
  const far = 18;
  // The bottom surface is the top contour, flipped (EdgeSurface edge: "bottom").
  const path = Edge.contour(width + 2 * FLARE, height, [[0, 0], [0, 0], [far, far], [far, far]], "top", true) + " Z";

  return (
    <div className="bloom-live relative" style={{ width: width + 2 * FLARE, height }}>
      <div className="absolute inset-0" style={{ clipPath: `path('${path}')`, transform: "scaleY(-1)" }}>
        <div className="absolute inset-0" style={{ ...COMPOSITOR_BLUR, background: "var(--bloom-bg)" }} />
      </div>
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width={width + 2 * FLARE} height={height} style={{ transform: "scaleY(-1)" }} aria-hidden="true">
        <path d={path.replace(/ Z$/, "")} fill="none" stroke="rgb(46,46,46)" strokeWidth={1} />
      </svg>
      <div className="absolute top-0 flex items-center" style={{ left: FLARE + D.padding, height, gap: 12 }}>
        {slots.map((s) =>
          s.kind === "workspaces" ? (
            <Workspaces key={s.key} active={active} onPick={setActive} />
          ) : s.kind === "divider" ? (
            <span key={s.key} style={{ width: D.divider.width, height: D.divider.height, marginInline: D.divider.margin, background: `rgba(255,255,255,${D.divider.alpha})` }} />
          ) : s.kind === "trayToggle" ? (
            <Tile key={s.key}>
              <Icon name="chevron-up" size={18} color="white" />
            </Tile>
          ) : (
            <AppIcon key={s.key} slot={s} />
          ),
        )}
      </div>
    </div>
  );
}
