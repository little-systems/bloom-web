import { memo, useCallback, useEffect, useRef, useState } from "react";
import { GripHorizontal, Minus, X } from "lucide-react";
import {
  DEMO_DEVICES,
  DEMO_TRACKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SHELF_ITEMS,
  LINUX_THEMES,
  SANDBOX_APPS,
  type BarMode,
  type DemoDevice,
  type DemoNotification,
  type DemoShelfItem,
  type LinuxThemeMode,
  type NotchPanelId,
  type SandboxAppId,
} from "../../data/linuxDemoData";
import { ACT_FOCUS_HEIGHT, ACT_FOCUS_WIDTH, type KeynoteActId } from "../../lib/keynote";
import { keynoteAudio } from "../../lib/keynoteAudio";
import { LinuxNotch } from "./LinuxNotch";
import { LinuxDock } from "./LinuxDock";
import {
  LinuxAltTabOverlay,
  LinuxEdgeOsd,
  LinuxLauncherOverlay,
  LinuxLockOverlay,
  LinuxNotificationStack,
  LinuxSessionOverlay,
} from "./LinuxOverlays";
import {
  AboutAppContent,
  ChangelogAppContent,
  CheatsheetAppContent,
  KittyTerminalContent,
  MissionCenterContent,
  MusicAppContent,
  SettingsAppContent,
} from "./DesktopApps";

const STAGE_W = 960;
const STAGE_H = 540;

export type DesktopCommandId =
  | "idle"
  | "island-music"
  | "island-command"
  | "island-agents"
  | "island-calendar"
  | "island-close"
  | "dock-fixed"
  | "dock-smart"
  | "dock-peek"
  | "notch-fixed"
  | "notch-smart"
  | "notch-peek"
  | "windows"
  | "terminal"
  | "settings"
  | "float-on"
  | "float-off"
  | "alttab"
  | "cheatsheet"
  | "launcher"
  | "theme-dark"
  | "theme-light"
  | "theme-adaptive"
  | "theme-custom";

export interface DesktopState {
  floating: boolean;
  dockMode: BarMode;
  notchMode: BarMode;
  theme: LinuxThemeMode;
  panel: NotchPanelId | null;
}

export interface HyprlandDesktopProps {
  /**
   * "cinema" = act-driven, scaled Steadicam frame (legacy keynote);
   * "embed" = interactive, fitted inline into any container;
   * "stage" = interactive, camera-driven, edge-to-edge (hero + scrollytelling);
   * "sandbox" = fullscreen playable OS.
   */
  mode: "cinema" | "embed" | "stage" | "sandbox";
  actId: KeynoteActId;
  localT: number;
  cameraScale: number;
  cameraYPercent: number;
  themeOverride?: LinuxThemeMode | null;
  notchPanelOverride?: NotchPanelId | null;
  floatAllOverride?: boolean | null;
  altTabOverride?: boolean | null;
  surfacePreviewOverride?: "launcher" | "notifications" | "osd" | "lock" | "session" | null;
  onUserInteract?: () => void;
  onOpenInstall?: () => void;
  onExitSandbox?: () => void;
  /** stage mode: zoom around a focus point, expressed in 0–1 of the 960×540 rig. */
  zoom?: number;
  focusX?: number;
  focusY?: number;
  /** stage mode: where the focus point lands, 0–1 of the container. Defaults to centre. */
  anchorX?: number;
  anchorY?: number;
  /** apps open on first paint (stage mode). */
  initialApps?: SandboxAppId[];
  /** always-visible dock window preview (stage mode). */
  dockPreview?: SandboxAppId | null;
  /** imperative demo actions (stage mode). */
  command?: { id: DesktopCommandId; n: number } | null;
  onState?: (state: DesktopState) => void;
}

/**
 * Shared live Arch Linux + Hyprland + Quickshell desktop rig.
 * Drives BOTH the Mac-style 7-act Keynote Cinema (fixed 960x540 responsive Steadicam scaling)
 * AND the Windows-style fullscreen interactive Desktop OS Sandbox!
 */
export const HyprlandDesktop = memo(function HyprlandDesktop({
  mode,
  actId,
  localT,
  cameraScale,
  cameraYPercent,
  themeOverride,
  notchPanelOverride,
  floatAllOverride,
  altTabOverride,
  surfacePreviewOverride,
  onUserInteract,
  onOpenInstall,
  onExitSandbox,
  zoom = 1,
  focusX = 0.5,
  focusY = 0.5,
  anchorX = 0.5,
  anchorY = 0.5,
  initialApps,
  dockPreview,
  command,
  onState,
}: HyprlandDesktopProps) {
  const [themeMode, setThemeMode] = useState<LinuxThemeMode>("dark");
  const [notchMode, setNotchMode] = useState<BarMode>("smart");
  const [dockMode, setDockMode] = useState<BarMode>("smart");
  const [roundedCorners, setRoundedCorners] = useState(true);
  const [edgeShine, setEdgeShine] = useState(true);

  const [openPanel, setOpenPanel] = useState<NotchPanelId | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [trackIdx, setTrackIdx] = useState(0);
  const [volume, setVolume] = useState(0.74);
  const [brightness, setBrightness] = useState(0.88);
  const [shelfItems, setShelfItems] = useState<DemoShelfItem[]>(INITIAL_SHELF_ITEMS);
  const [deviceCue, setDeviceCue] = useState<DemoDevice | null>(null);
  const [osdCue, setOsdCue] = useState<{ kind: "volume" | "brightness"; value: number } | null>(null);

  // Hyprland Window Management state (Tiling <-> Float All + Workspace + Draggable floating coords!)
  const [activeWorkspace, setActiveWorkspace] = useState(1);
  const [floatingAll, setFloatingAll] = useState(false);
  const [openApps, setOpenApps] = useState<SandboxAppId[]>(
    initialApps ?? ["about", "terminal", "music"],
  );
  const [trayApps, setTrayApps] = useState<SandboxAppId[]>(["monitor"]);
  const [focusedApp, setFocusedApp] = useState<SandboxAppId | null>(
    initialApps ? (initialApps[0] ?? null) : "terminal",
  );
  const [floatRects, setFloatRects] = useState<Record<SandboxAppId, { x: number; y: number }>>(() =>
    Object.fromEntries(
      SANDBOX_APPS.map((a) => [a.id, { x: a.defaultFloat.x, y: a.defaultFloat.y }]),
    ) as Record<SandboxAppId, { x: number; y: number }>,
  );

  // Overlays
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [launcherQuery, setLauncherQuery] = useState("");
  const [altTabOpen, setAltTabOpen] = useState(false);
  const [altTabTarget, setAltTabTarget] = useState<SandboxAppId>("music");
  const [lockOpen, setLockOpen] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [notifications, setNotifications] = useState<DemoNotification[]>(INITIAL_NOTIFICATIONS);
  const [notifExpanded, setNotifExpanded] = useState(false);

  // Dragging floating windows in Sandbox mode
  const dragRef = useRef<{
    id: SandboxAppId;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Responsive wrapper measurement for Cinema mode (Mac site's proven 960x540 responsive pattern)
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const [wrapperW, setWrapperW] = useState(STAGE_W);
  const [wrapperH, setWrapperH] = useState(STAGE_H);
  const [viewportH, setViewportH] = useState(
    typeof window !== "undefined" ? window.innerHeight : 900,
  );

  useEffect(() => {
    if (mode === "sandbox") return;
    const measure = () => {
      if (wrapperRef.current) {
        setWrapperW(wrapperRef.current.clientWidth);
        setWrapperH(wrapperRef.current.clientHeight);
      }
      setViewportH(window.innerHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (wrapperRef.current) ro.observe(wrapperRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [mode]);

  const isLive = mode !== "cinema";

  // Choreographed Cinema act state (overridden immediately when user interacts or enters Sandbox)
  const effectiveThemeMode: LinuxThemeMode =
    isLive
      ? themeMode
      : themeOverride ??
        (actId === "theming"
          ? localT < 0.25
            ? "dark"
            : localT < 0.5
              ? "light"
              : localT < 0.78
                ? "adaptive"
                : "custom"
          : themeMode);

  const theme = LINUX_THEMES[effectiveThemeMode];

  const effectiveNotchPanel: NotchPanelId | null =
    isLive
      ? openPanel
      : notchPanelOverride !== undefined
        ? notchPanelOverride
        : actId === "island"
          ? localT < 0.34
            ? "command-center"
            : localT < 0.62
              ? "music"
              : localT < 0.84
                ? "agents"
                : "calendar"
          : null;

  const effectiveFloatAll: boolean =
    isLive
      ? floatingAll
      : floatAllOverride !== null && floatAllOverride !== undefined
        ? floatAllOverride
        : actId === "hyprland"
          ? localT >= 0.32
          : false;

  const effectiveAltTab: boolean =
    isLive
      ? altTabOpen
      : altTabOverride !== null && altTabOverride !== undefined
        ? altTabOverride
        : actId === "hyprland" && localT >= 0.72;

  const cinemaSurface =
    isLive
      ? null
      : surfacePreviewOverride ??
        (actId === "surfaces"
          ? localT < 0.42
            ? "launcher"
            : localT < 0.72
              ? "notifications"
              : "lock"
          : null);

  const effectiveLauncherOpen = isLive ? launcherOpen : cinemaSurface === "launcher";
  const effectiveLockOpen = isLive ? lockOpen : cinemaSurface === "lock";
  const effectiveSessionOpen = isLive ? sessionOpen : cinemaSurface === "session";
  const showNotifications =
    isLive ? notifications.length > 0 && notifExpanded : cinemaSurface === "notifications";
  const activeOsd =
    isLive
      ? osdCue
      : cinemaSurface === "osd"
        ? { kind: "volume" as const, value: volume }
        : null;

  // Determine visible windows for current act or sandbox workspace
  const visibleApps: SandboxAppId[] =
    isLive
      ? openApps
      : actId === "desktop"
        ? []
        : actId === "hyprland"
          ? ["terminal", "music"]
          : actId === "theming"
            ? ["terminal", "settings"]
            : [];

  // Damped rAF Steadicam follower for Cinema mode
  const camRef = useRef({ scale: 1, y: 0 });
  const fit = Math.min(1, wrapperW / STAGE_W);
  const compact = fit < 1;
  const targetScale = (() => {
    if (mode === "sandbox") return 1;
    if (mode === "embed") return Math.min(1, wrapperW / STAGE_W);
    if (!compact) return cameraScale;
    const focusW = ACT_FOCUS_WIDTH[actId];
    const focusH = ACT_FOCUS_HEIGHT[actId];
    const heightCap = Math.max(0.42, (viewportH - 210) / focusH);
    const widthFit = Math.min(cameraScale, wrapperW / focusW);
    return Math.min(heightCap, Math.max(fit * cameraScale, widthFit));
  })();
  const targetY = mode === "sandbox" || mode === "embed" || compact ? 0 : cameraYPercent;

  useEffect(() => {
    if (mode !== "cinema") return;
    let raf = 0;
    let last = performance.now();
    const apply = () => {
      if (!rigRef.current) return;
      rigRef.current.style.transform = `translate3d(0, ${camRef.current.y.toFixed(3)}%, 0) scale(${camRef.current.scale.toFixed(5)})`;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const alpha = 1 - Math.exp(-dt * 9.5);
      camRef.current.scale += (targetScale - camRef.current.scale) * alpha;
      camRef.current.y += (targetY - camRef.current.y) * alpha;
      apply();
      if (
        Math.abs(camRef.current.scale - targetScale) > 0.0005 ||
        Math.abs(camRef.current.y - targetY) > 0.015
      ) {
        raf = window.requestAnimationFrame(tick);
      } else {
        camRef.current.scale = targetScale;
        camRef.current.y = targetY;
        apply();
      }
    };
    apply();
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [mode, targetScale, targetY]);

  // Sandbox keyboard shortcuts (Alt+Tab, Escape, Super+/ via Ctrl+/)
  useEffect(() => {
    if (mode !== "sandbox") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") {
        setLauncherOpen(false);
        setAltTabOpen(false);
        setSessionOpen(false);
        setOpenPanel(null);
      } else if (e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFloatingAll((f) => !f);
        keynoteAudio.playTap(108, 0.14);
      } else if (e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLauncherOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  // Pointer drag for floating windows in Sandbox
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      setFloatRects((prev) => ({
        ...prev,
        [d.id]: {
          x: Math.max(12, Math.min(window.innerWidth - 360, d.origX + (e.clientX - d.startX))),
          y: Math.max(46, Math.min(window.innerHeight - 240, d.origY + (e.clientY - d.startY))),
        },
      }));
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleOpenApp = useCallback((id: SandboxAppId) => {
    setOpenApps((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setTrayApps((prev) => prev.filter((a) => a !== id));
    setFocusedApp(id);
    const meta = SANDBOX_APPS.find((a) => a.id === id);
    if (meta) setActiveWorkspace(meta.workspace);
  }, []);

  const handleCloseApp = useCallback((id: SandboxAppId) => {
    setOpenApps((prev) => prev.filter((a) => a !== id));
    if (id === "music" || id === "monitor") {
      setTrayApps((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
    setFocusedApp((prev) => (prev === id ? null : prev));
  }, []);

  /* Scripted-but-live demo actions, used by the site's act controls and the source lab. */
  useEffect(() => {
    if (!command) return;
    const id = command.id;
    keynoteAudio.playTap(104, 0.1);
    switch (id) {
      case "idle":
        setOpenPanel(null);
        setOpenApps([]);
        setFloatingAll(false);
        setAltTabOpen(false);
        setLauncherOpen(false);
        break;
      case "island-music":
        setOpenApps([]);
        setOpenPanel("music");
        break;
      case "island-command":
        setOpenApps([]);
        setOpenPanel("command-center");
        break;
      case "island-agents":
        setOpenApps([]);
        setOpenPanel("agents");
        break;
      case "island-calendar":
        setOpenApps([]);
        setOpenPanel("calendar");
        break;
      case "island-close":
        setOpenPanel(null);
        break;
      case "dock-fixed":
        setDockMode("fixed");
        break;
      case "dock-smart":
        setDockMode("smart");
        break;
      case "dock-peek":
        setDockMode("peek");
        break;
      case "notch-fixed":
        setNotchMode("fixed");
        break;
      case "notch-smart":
        setNotchMode("smart");
        break;
      case "notch-peek":
        setNotchMode("peek");
        break;
      case "windows":
        setOpenPanel(null);
        setOpenApps(["about", "terminal", "music"]);
        setFloatingAll(false);
        setFocusedApp("terminal");
        break;
      case "terminal":
        setOpenPanel(null);
        setOpenApps(["terminal"]);
        setFloatingAll(false);
        setFocusedApp("terminal");
        break;
      case "settings":
        setOpenPanel(null);
        setOpenApps(["settings"]);
        setFloatingAll(false);
        setFocusedApp("settings");
        break;
      case "float-on":
        setOpenApps(["about", "terminal", "music"]);
        setFloatingAll(true);
        break;
      case "float-off":
        setFloatingAll(false);
        break;
      case "alttab":
        setOpenApps(["about", "terminal", "music"]);
        setAltTabOpen(true);
        break;
      case "cheatsheet":
        handleOpenApp("cheatsheet");
        break;
      case "launcher":
        setLauncherOpen(true);
        break;
      case "theme-dark":
        setThemeMode("dark");
        break;
      case "theme-light":
        setThemeMode("light");
        break;
      case "theme-adaptive":
        setThemeMode("adaptive");
        break;
      case "theme-custom":
        setThemeMode("custom");
        break;
    }
  }, [command, handleOpenApp]);

  useEffect(() => {
    onState?.({
      floating: floatingAll,
      dockMode,
      notchMode,
      theme: themeMode,
      panel: openPanel,
    });
  }, [onState, floatingAll, dockMode, notchMode, themeMode, openPanel]);

  const triggerOsd = (kind: "volume" | "brightness", v: number) => {
    setOsdCue({ kind, value: v });
    window.setTimeout(() => setOsdCue(null), 1600);
  };

  const renderAppBody = (id: SandboxAppId) => {
    switch (id) {
      case "about":
        return (
          <AboutAppContent
            onOpenApp={handleOpenApp}
            onOpenInstall={() => onOpenInstall?.()}
            onToggleFloatAll={() => setFloatingAll((f) => !f)}
            floatingAll={effectiveFloatAll}
          />
        );
      case "terminal":
        return (
          <KittyTerminalContent
            theme={theme}
            onToggleFloatAll={() => setFloatingAll((f) => !f)}
            onSetTheme={setThemeMode}
          />
        );
      case "music":
        return (
          <MusicAppContent
            isPlaying={isPlaying}
            trackIdx={trackIdx}
            onTogglePlay={() => {
              const next = !isPlaying;
              setIsPlaying(next);
              keynoteAudio.setMusicPlaying(next);
              keynoteAudio.playTap(104, 0.14);
            }}
            onPrev={() => setTrackIdx((i) => (i - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length)}
            onNext={() => setTrackIdx((i) => (i + 1) % DEMO_TRACKS.length)}
          />
        );
      case "settings":
        return (
          <SettingsAppContent
            themeMode={effectiveThemeMode}
            onSetTheme={setThemeMode}
            notchMode={notchMode}
            onSetNotchMode={setNotchMode}
            dockMode={dockMode}
            onSetDockMode={setDockMode}
            roundedCorners={roundedCorners}
            onToggleCorners={() => setRoundedCorners((v) => !v)}
            edgeShine={edgeShine}
            onToggleEdgeShine={() => setEdgeShine((v) => !v)}
          />
        );
      case "monitor":
        return <MissionCenterContent />;
      case "changelog":
        return <ChangelogAppContent />;
      case "cheatsheet":
        return <CheatsheetAppContent />;
    }
  };

  const desktopCanvas = (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden ${
        mode === "cinema" ? "rounded-[18px] border border-white/[0.10]" : ""
      }`}
      style={{
        backgroundColor: effectiveThemeMode === "light" ? "#e5e6ea" : "#0b0c10",
        backgroundImage: `url(${theme.wallpaper})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: `brightness(${0.45 + brightness * 0.55})`,
        transition: "background-image 420ms ease, filter 160ms linear",
      }}
    >
      {/* Adaptive / Custom subtle color wash when demonstrating Matugen */}
      {(effectiveThemeMode === "adaptive" || effectiveThemeMode === "custom") && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              effectiveThemeMode === "adaptive"
                ? "radial-gradient(ellipse 75% 65% at 75% 70%, rgba(56,189,248,0.16), transparent 65%)"
                : "radial-gradient(ellipse 75% 65% at 75% 70%, rgba(232,197,229,0.16), transparent 65%)",
          }}
        />
      )}

      {/* Bloom Rounded Screen Corners (shell/modules/corners) */}
      {roundedCorners && (
        <>
          <span className="bloom-screen-corner tl" aria-hidden="true" />
          <span className="bloom-screen-corner tr" aria-hidden="true" />
          <span className="bloom-screen-corner bl" aria-hidden="true" />
          <span className="bloom-screen-corner br" aria-hidden="true" />
        </>
      )}

      {/* Top Sandbox Controls Strip (only in Fullscreen Sandbox mode) */}
      {mode === "sandbox" && (
        <div className="pointer-events-none absolute top-2.5 right-4 left-4 z-30 flex items-center justify-between text-[11px]">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/12 bg-black/70 px-2.5 py-1 text-white/85 backdrop-blur-xl">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="font-medium">Bloom Linux Sandbox</span>
            <span className="hidden text-white/35 sm:inline">· Hyprland {effectiveFloatAll ? "Floating" : "Tiled"}</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFloatingAll((f) => !f);
                keynoteAudio.playTap(108, 0.14);
              }}
              className={`cursor-pointer rounded-full border px-2.5 py-1 font-medium backdrop-blur-xl transition ${
                effectiveFloatAll
                  ? "border-white/40 bg-white text-black"
                  : "border-white/12 bg-black/70 text-white/80 hover:text-white"
              }`}
              title="Toggle Super + Alt + Space"
            >
              {effectiveFloatAll ? "Tile All" : "Float All"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAltTabOpen((o) => !o);
                keynoteAudio.playTap(102, 0.12);
              }}
              className="hidden cursor-pointer rounded-full border border-white/12 bg-black/70 px-2.5 py-1 font-medium text-white/80 backdrop-blur-xl hover:text-white sm:inline-flex"
            >
              Alt+Tab
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifExpanded((e) => !e);
                if (notifications.length === 0) setNotifications(INITIAL_NOTIFICATIONS);
                keynoteAudio.playTap(100, 0.12);
              }}
              className="hidden cursor-pointer rounded-full border border-white/12 bg-black/70 px-2.5 py-1 font-medium text-white/80 backdrop-blur-xl hover:text-white md:inline-flex"
            >
              Notifications
            </button>
            <button
              type="button"
              onClick={() => setSessionOpen(true)}
              className="hidden cursor-pointer rounded-full border border-white/12 bg-black/70 px-2.5 py-1 font-medium text-white/80 backdrop-blur-xl hover:text-white md:inline-flex"
            >
              Session
            </button>
            {onExitSandbox && (
              <button
                type="button"
                onClick={onExitSandbox}
                className="cursor-pointer rounded-full border border-white/20 bg-white/14 px-3 py-1 font-semibold text-white backdrop-blur-xl transition hover:bg-white/24"
              >
                Back to Tour
              </button>
            )}
          </div>
        </div>
      )}

      {/* TOP: Bloom Linux Notch (Island) */}
      <LinuxNotch
        theme={theme}
        notchMode={notchMode}
        dockMode={dockMode}
        onCycleNotchMode={() =>
          setNotchMode((m) => (m === "fixed" ? "smart" : m === "smart" ? "peek" : "fixed"))
        }
        onCycleDockMode={() =>
          setDockMode((m) => (m === "fixed" ? "smart" : m === "smart" ? "peek" : "fixed"))
        }
        openPanel={effectiveNotchPanel}
        onOpenPanel={setOpenPanel}
        isPlaying={isPlaying}
        trackIdx={trackIdx}
        onTogglePlay={() => {
          const next = !isPlaying;
          setIsPlaying(next);
          keynoteAudio.setMusicPlaying(next);
          keynoteAudio.playTap(104, 0.14);
        }}
        onPrevTrack={() => setTrackIdx((i) => (i - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length)}
        onNextTrack={() => setTrackIdx((i) => (i + 1) % DEMO_TRACKS.length)}
        volume={volume}
        brightness={brightness}
        onVolumeChange={(v) => {
          setVolume(v);
          keynoteAudio.setMusicVolume(v);
          triggerOsd("volume", v);
        }}
        onBrightnessChange={(v) => {
          setBrightness(v);
          triggerOsd("brightness", v);
        }}
        shelfItems={shelfItems}
        onAddShelfItem={() =>
          setShelfItems((prev) => [
            {
              id: `sh-${Date.now()}`,
              name: `hypr-capture-${prev.length + 1}.png`,
              kind: "file",
              ext: "PNG",
              size: "820 KB",
              preview: "Screenshot region",
            },
            ...prev,
          ])
        }
        onRemoveShelfItem={(id) => setShelfItems((prev) => prev.filter((i) => i.id !== id))}
        onOpenSettings={() => handleOpenApp("settings")}
        onOpenMissionCenter={() => handleOpenApp("monitor")}
        onTriggerDeviceCue={(dev) => {
          setDeviceCue(dev);
          window.setTimeout(() => setDeviceCue(null), 3200);
        }}
        activeDeviceCue={deviceCue ?? (actId === "island" && localT > 0.9 ? DEMO_DEVICES[0] : null)}
        onInteract={onUserInteract}
      />

      {/* MIDDLE: Live Hyprland Windows Layer (Tiled Grid <-> Remembered Floating Geometry + Grab Handles!) */}
      <div className="relative z-20 flex-1 overflow-hidden px-4 py-3">
        {visibleApps.length > 0 && !effectiveFloatAll ? (
          /* Hyprland Tiling Mode */
          <div
            className="grid h-full w-full gap-3 transition-all duration-300"
            style={{
              gridTemplateColumns:
                visibleApps.length === 1
                  ? "1fr"
                  : visibleApps.length === 2
                    ? "1.08fr 1fr"
                    : "1fr 1fr 1fr",
            }}
          >
            {visibleApps.map((id) => {
              const meta = SANDBOX_APPS.find((a) => a.id === id)!;
              const isFocused = focusedApp === id;
              return (
                <div
                  key={id}
                  onMouseDown={() => setFocusedApp(id)}
                  className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] border backdrop-blur-xl transition-all duration-300 ${
                    edgeShine ? "bloom-edge-shine" : ""
                  }`}
                  style={{
                    background: "rgba(9, 10, 14, 0.90)",
                    borderColor: isFocused ? theme.borderActive : "rgba(255, 255, 255, 0.09)",
                  }}
                >
                  <div className="flex h-[30px] shrink-0 items-center justify-between border-b border-white/8 bg-white/[0.03] px-3">
                    <span className="truncate text-[11px] font-medium text-white/75">
                      {meta.windowTitle}
                    </span>
                    {isLive && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCloseApp(id)}
                          aria-label={`Close ${meta.windowTitle}`}
                          className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white/70 hover:bg-rose-500/80 hover:text-white"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="min-h-0 flex-1 overflow-hidden">{renderAppBody(id)}</div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Hyprland Float All Mode (Remembered geometry, nudged apart, top-edge grab handles!) */
          <div className="relative h-full w-full">
            {visibleApps.map((id, idx) => {
              const meta = SANDBOX_APPS.find((a) => a.id === id)!;
              const isFocused = focusedApp === id;
              const pos =
                mode === "sandbox"
                  ? floatRects[id]
                  : idx === 0
                    ? { x: 46, y: 18 }
                    : { x: 446, y: 54 };
              const w = mode === "sandbox" ? meta.defaultFloat.w : idx === 0 ? 430 : 410;
              const h = mode === "sandbox" ? meta.defaultFloat.h : 292;

              return (
                <div
                  key={id}
                  onMouseDown={() => setFocusedApp(id)}
                  className={`absolute flex flex-col overflow-hidden rounded-[15px] border shadow-[0_24px_70px_rgba(0,0,0,0.72)] backdrop-blur-xl transition-shadow duration-200 ${
                    edgeShine ? "bloom-edge-shine" : ""
                  }`}
                  style={{
                    left: pos.x,
                    top: mode === "sandbox" ? pos.y - 44 : pos.y,
                    width: w,
                    height: h,
                    zIndex: isFocused ? 30 : 15 + idx,
                    background: "rgba(9, 10, 14, 0.92)",
                    borderColor: isFocused ? theme.borderActive : "rgba(255, 255, 255, 0.11)",
                  }}
                >
                  {/* v1.2.0 Frameless Grab Handle OR Playful Windows-Style Title Bar */}
                  {meta.frameless ? (
                    <div
                      onPointerDown={(e) => {
                        if (mode !== "sandbox") return;
                        dragRef.current = {
                          id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: pos.x,
                          origY: pos.y,
                        };
                      }}
                      className="flex h-[22px] shrink-0 cursor-grab items-center justify-center border-b border-white/8 bg-white/[0.04] active:cursor-grabbing"
                      title="v1.2.0 Grab Handle for frameless floating windows"
                    >
                      <span className="flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-0.5 text-[9px] font-medium text-white/70">
                        <GripHorizontal className="h-3 w-3" />
                        {meta.windowTitle}
                      </span>
                    </div>
                  ) : (
                    <div
                      onPointerDown={(e) => {
                        if (mode !== "sandbox") return;
                        dragRef.current = {
                          id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: pos.x,
                          origY: pos.y,
                        };
                      }}
                      className="flex h-[30px] shrink-0 cursor-grab items-center justify-between border-b border-white/8 bg-white/[0.03] px-3 active:cursor-grabbing"
                    >
                      <span className="truncate text-[11px] font-medium text-white/80">
                        {meta.windowTitle}
                      </span>
                      {isLive && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCloseApp(id)}
                            aria-label={`Minimize ${meta.windowTitle}`}
                            className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white/70 hover:bg-white/20"
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCloseApp(id)}
                            aria-label={`Close ${meta.windowTitle}`}
                            className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white/70 hover:bg-rose-500/80 hover:text-white"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="min-h-0 flex-1 overflow-hidden">{renderAppBody(id)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM: Bloom Linux Dock (Workspaces + Reorder + Live Previews) */}
      <LinuxDock
        dockMode={dockMode}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={setActiveWorkspace}
        openApps={mode === "sandbox" ? openApps : ["about", "terminal", "music"]}
        trayApps={trayApps}
        focusedApp={focusedApp}
        onOpenApp={handleOpenApp}
        onCloseApp={handleCloseApp}
        onToggleLauncher={() => setLauncherOpen((o) => !o)}
        previewAppOverride={dockPreview ?? (mode === "cinema" && actId === "desktop" && localT > 0.35 ? "terminal" : null)}
        onInteract={onUserInteract}
      />

      {/* SYSTEM OVERLAYS */}
      <LinuxLauncherOverlay
        open={effectiveLauncherOpen}
        initialQuery={mode === "cinema" && actId === "surfaces" ? (localT > 0.2 ? "= 2940 / 2" : "") : launcherQuery}
        onClose={() => {
          setLauncherOpen(false);
          setLauncherQuery("");
        }}
        onLaunchApp={handleOpenApp}
      />

      {showNotifications && (
        <LinuxNotificationStack
          items={notifications}
          expanded={mode === "cinema" ? true : notifExpanded}
          onToggleExpand={() => setNotifExpanded((e) => !e)}
          onClearAll={() => setNotifications([])}
          onDismiss={(id) => setNotifications((prev) => prev.filter((n) => n.id !== id))}
        />
      )}

      <LinuxEdgeOsd kind={activeOsd?.kind ?? null} value={activeOsd?.value ?? 0.7} />

      <LinuxAltTabOverlay
        open={effectiveAltTab}
        selectedId={altTabTarget}
        onSelect={(id) => {
          setAltTabTarget(id);
          handleOpenApp(id);
          setAltTabOpen(false);
        }}
        onClose={() => setAltTabOpen(false)}
      />

      <LinuxLockOverlay
        open={effectiveLockOpen}
        wallpaper={theme.wallpaper}
        onUnlock={() => setLockOpen(false)}
      />

      <LinuxSessionOverlay
        open={effectiveSessionOpen}
        onClose={() => setSessionOpen(false)}
        onLock={() => {
          setSessionOpen(false);
          setLockOpen(true);
        }}
      />
    </div>
  );

  if (mode === "stage") {
    const stageScale = Math.min(wrapperW / STAGE_W, wrapperH / STAGE_H) * zoom;
    const rigW = STAGE_W * stageScale;
    const rigH = STAGE_H * stageScale;
    /* keep the screen covering the frame: crop, never letterbox, once zoomed in */
    const clamp = (value: number, size: number, view: number) =>
      size >= view ? Math.min(0, Math.max(view - size, value)) : (view - size) / 2;
    const stageTx = clamp(wrapperW * anchorX - focusX * STAGE_W * stageScale, rigW, wrapperW);
    const stageTy = clamp(wrapperH * anchorY - focusY * STAGE_H * stageScale, rigH, wrapperH);

    return (
      <div ref={wrapperRef} className="relative h-full w-full overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `url(${theme.wallpaper})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "brightness(0.17) saturate(0.85) blur(26px)",
            transform: "scale(1.06)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 60% 40%, rgba(0,0,0,0) 0%, rgba(3,4,6,0.55) 100%)",
          }}
        />
        <div
          className="absolute top-0 left-0 overflow-hidden"
          style={{
            width: STAGE_W,
            height: STAGE_H,
            transformOrigin: "0 0",
            transform: `translate3d(${stageTx.toFixed(2)}px, ${stageTy.toFixed(2)}px, 0) scale(${stageScale.toFixed(5)})`,
            transition: "transform 1100ms cubic-bezier(0.22, 0.61, 0.36, 1)",
            boxShadow: "0 40px 160px rgba(0,0,0,0.65)",
            willChange: "transform",
          }}
        >
          {desktopCanvas}
        </div>
      </div>
    );
  }

  if (mode === "sandbox") {
    return (
      <div className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-black">
        {desktopCanvas}
      </div>
    );
  }

  if (mode === "embed") {
    return (
      <div
        ref={wrapperRef}
        className="relative mx-auto w-full overflow-hidden"
        style={{ height: Math.round(STAGE_H * targetScale) }}
      >
        <div
          ref={rigRef}
          className="absolute top-0 left-1/2 overflow-hidden rounded-[12px] border border-white/12 shadow-[0_30px_90px_rgba(0,0,0,0.6)]"
          style={{
            width: STAGE_W,
            height: STAGE_H,
            marginLeft: -STAGE_W / 2,
            transformOrigin: "50% 0%",
            transform: `scale(${targetScale})`,
            willChange: "transform",
          }}
        >
          {desktopCanvas}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="relative mx-auto w-full max-w-[960px]"
      style={{ height: Math.round(STAGE_H * targetScale) }}
    >
      <div
        ref={rigRef}
        className="absolute top-0 left-1/2"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          marginLeft: -STAGE_W / 2,
          transformOrigin: compact ? "50% 0%" : "50% 18%",
          willChange: "transform",
        }}
      >
        {/* Sleek Anodized Display Bezel */}
        <div className="h-full w-full rounded-[26px] border border-white/[0.14] bg-[#050507] p-[11px] shadow-[0_48px_140px_rgba(0,0,0,0.95)]">
          {desktopCanvas}
        </div>
      </div>
    </div>
  );
});
