// The windows spring between Hyprland's tiled and floating layouts under
// the live Island and dock. The preview uses a widescreen desktop frame. The
// window contents are cut from the two full-desktop renders; everything Bloom
// draws on top of them is the live component.
import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { LiveDock } from "./Dock";
import { LiveIsland, type IslandView } from "./Island";

const CAPTURE = { width: 1470, height: 956 };
const SCREEN = { width: 1600, height: 880 };
const RENDER = {
  tiled: "/ui/03-windows--desktop-tiled.webp",
  floating: "/ui/03-windows--desktop-floating.webp",
};
/** Hyprland's window rounding and the spring float-all's move animates with. */
const ROUNDING = 18;
const MOVE = { type: "spring", stiffness: 260, damping: 30 } as const;

type Rect = readonly [number, number, number, number];
/**
 * Tiled: Hyprland's dwindle layout (gaps_in 4, gaps_out 5) as the render
 * shows it. Floating: render-kit/bin/place.lua.
 */
const WINDOWS: { id: string; tiled: Rect; floating: Rect; z: number }[] = [
  { id: "org.kde.dolphin", tiled: [7, 48, 723, 417], floating: [750, 118, 660, 430], z: 1 },
  { id: "io.missioncenter.MissionCenter", tiled: [7, 475, 723, 418], floating: [60, 74, 780, 480], z: 2 },
  { id: "kitty", tiled: [739, 48, 724, 845], floating: [380, 400, 720, 440], z: 3 },
];

function onScreen(rect: Rect): Rect {
  const [x, y, width, height] = rect;
  return [
    x * SCREEN.width / CAPTURE.width,
    y * SCREEN.height / CAPTURE.height,
    width * SCREEN.width / CAPTURE.width,
    height * SCREEN.height / CAPTURE.height,
  ];
}

function Cut({ src, rect, size, shown }: { src: string; rect: Rect; size: Rect; shown: boolean }) {
  const [x, y, w, h] = rect;
  // Fill the window without distorting the UI in the capture. The window clips
  // the excess, keeping the title bar and top-left content visible.
  const scale = Math.max(size[2] / w, size[3] / h);
  return (
    <motion.div
      aria-hidden="true"
      className="absolute top-0 left-0"
      style={{
        width: w,
        height: h,
        originX: 0,
        originY: 0,
        backgroundImage: `url(${src})`,
        backgroundSize: `${CAPTURE.width}px ${CAPTURE.height}px`,
        backgroundPosition: `${-x}px ${-y}px`,
      }}
      initial={false}
      animate={{ scale, opacity: shown ? 1 : 0 }}
      transition={{ ...MOVE, opacity: { duration: 0.25 } }}
    />
  );
}

/** Fit scales the widescreen desktop to the space available in the section. */
function Screen({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="relative overflow-hidden rounded-[24px] bg-[#111216] bg-cover bg-center shadow-[0_32px_84px_-18px_rgba(12,23,41,0.34)]"
      style={{ width: SCREEN.width, height: SCREEN.height, backgroundImage: "url(/wallpapers/wallpaper-dark.jpg)" }}
    >
      {children}
    </div>
  );
}

export function LiveDesktop({ floating, overlay }: { floating: boolean; overlay?: ReactNode }) {
  const [island, setIsland] = useState<IslandView>("status");
  return (
    <Screen label={floating ? "Bloom desktop with every window floating" : "Bloom desktop with tiled windows"}>
      {WINDOWS.map((win) => {
        const at = onScreen(floating ? win.floating : win.tiled);
        return (
          <motion.div
            key={win.id}
            className="absolute overflow-hidden"
            style={{ zIndex: win.z, borderRadius: ROUNDING, boxShadow: "0 2px 20px rgba(0,0,0,0.13)" }}
            initial={false}
            animate={{ left: at[0], top: at[1], width: at[2], height: at[3] }}
            transition={MOVE}
          >
            <Cut src={RENDER.tiled} rect={win.tiled} size={at} shown={!floating} />
            <Cut src={RENDER.floating} rect={win.floating} size={at} shown={floating} />
          </motion.div>
        );
      })}
      <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2">
        <LiveIsland view={island} onView={setIsland} />
      </div>
      <div className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2">
        <LiveDock />
      </div>
      {overlay ? <div className="absolute inset-0 z-20 flex items-center justify-center">{overlay}</div> : null}
    </Screen>
  );
}
