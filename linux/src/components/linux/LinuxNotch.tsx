import { useEffect, useState } from "react";
import {
  Activity,
  BatteryCharging,
  Bluetooth,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Cpu,
  Dock as DockIcon,
  FolderPlus,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipBack,
  SkipForward,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from "lucide-react";
import {
  DEMO_AGENTS,
  DEMO_DEVICES,
  DEMO_TRACKS,
  type BarMode,
  type DemoDevice,
  type DemoShelfItem,
  type LinuxThemeSpec,
  type NotchPanelId,
} from "../../data/linuxDemoData";
import { keynoteAudio } from "../../lib/keynoteAudio";

const PANEL_ORDER: NotchPanelId[] = [
  "command-center",
  "music",
  "agents",
  "calendar",
  "devices",
  "shelf",
];

function CavaVisualizer({ playing, accent }: { playing: boolean; accent: string }) {
  const [bands, setBands] = useState([0.32, 0.68, 0.52, 0.84, 0.44]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = (now: number) => {
      setBands(keynoteAudio.sampleBands(true, now / 1000));
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className="flex h-[18px] items-center gap-[2.5px]" aria-hidden="true">
      {(playing ? bands : [0.16, 0.16, 0.16, 0.16, 0.16]).map((b, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full transition-opacity duration-200"
          style={{
            height: `${Math.max(3, Math.round(b * 18))}px`,
            backgroundColor: accent,
            opacity: playing ? 0.92 : 0.42,
          }}
        />
      ))}
    </div>
  );
}

export interface LinuxNotchProps {
  theme: LinuxThemeSpec;
  notchMode: BarMode;
  dockMode: BarMode;
  onCycleNotchMode: () => void;
  onCycleDockMode: () => void;
  openPanel: NotchPanelId | null;
  onOpenPanel: (panel: NotchPanelId | null) => void;
  isPlaying: boolean;
  trackIdx: number;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  volume: number;
  brightness: number;
  onVolumeChange: (v: number) => void;
  onBrightnessChange: (v: number) => void;
  shelfItems: DemoShelfItem[];
  onAddShelfItem: () => void;
  onRemoveShelfItem: (id: string) => void;
  onOpenSettings?: () => void;
  onOpenMissionCenter?: () => void;
  onTriggerDeviceCue?: (dev: DemoDevice) => void;
  activeDeviceCue?: DemoDevice | null;
  activeAgentIdx?: number;
  onInteract?: () => void;
}

export function LinuxNotch({
  theme,
  notchMode,
  dockMode,
  onCycleNotchMode,
  onCycleDockMode,
  openPanel,
  onOpenPanel,
  isPlaying,
  trackIdx,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  volume,
  brightness,
  onVolumeChange,
  onBrightnessChange,
  shelfItems,
  onAddShelfItem,
  onRemoveShelfItem,
  onOpenSettings,
  onOpenMissionCenter,
  onTriggerDeviceCue,
  activeDeviceCue,
  activeAgentIdx = 0,
  onInteract,
}: LinuxNotchProps) {
  const [wifiOn, setWifiOn] = useState(true);
  const [btOn, setBtOn] = useState(true);
  const [dndOn, setDndOn] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [todos, setTodos] = useState([
    { id: "t1", label: "Run bloom doctor", done: true },
    { id: "t2", label: "Test Super+Alt+Space Float All", done: false },
  ]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const track = DEMO_TRACKS[trackIdx % DEMO_TRACKS.length];
  const agent = DEMO_AGENTS[activeAgentIdx % DEMO_AGENTS.length];
  const isOpen = openPanel !== null;
  const isPeekHidden = notchMode === "peek" && !isOpen && !hovering && !activeDeviceCue;

  const panelWidth =
    openPanel === "command-center"
      ? 430
      : openPanel === "calendar"
        ? 426
        : openPanel === "music"
          ? 352
          : openPanel === "shelf"
            ? 392
            : openPanel === "devices"
              ? 370
              : openPanel === "agents"
                ? 378
                : activeDeviceCue
                  ? 308
                  : hovering
                    ? 248
                    : 158;

  const stepPanel = (dir: 1 | -1) => {
    onInteract?.();
    keynoteAudio.playTap(98, 0.12);
    if (!openPanel) {
      onOpenPanel("command-center");
      return;
    }
    const idx = PANEL_ORDER.indexOf(openPanel);
    const next = PANEL_ORDER[(idx + dir + PANEL_ORDER.length) % PANEL_ORDER.length];
    onOpenPanel(next);
  };

  const formatClock = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className="pointer-events-auto relative z-40 flex flex-col items-center select-none"
      style={{
        transform: isPeekHidden ? "translateY(-24px)" : "translateY(0px)",
        transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div
        className="relative flex flex-col items-center text-white"
        style={{
          width: panelWidth,
          background: "rgba(5, 6, 8, 0.94)",
          backdropFilter: "blur(24px) saturate(1.4)",
          WebkitBackdropFilter: "blur(24px) saturate(1.4)",
          borderRadius: isOpen ? "0 0 22px 22px" : "0 0 14px 14px",
          border: "1px solid rgba(255, 255, 255, 0.09)",
          borderTop: "none",
          boxShadow: "0 18px 48px rgba(0, 0, 0, 0.65)",
          transition:
            "width 320ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 240ms ease",
        }}
      >
        {/* Concave top fillets joining the screen bezel */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -left-[12px] h-[12px] w-[12px]"
          style={{
            background: "rgba(5, 6, 8, 0.94)",
            clipPath: "path('M 12 0 L 12 12 C 12 5.4, 6.6 0, 0 0 Z')",
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -right-[12px] h-[12px] w-[12px]"
          style={{
            background: "rgba(5, 6, 8, 0.94)",
            clipPath: "path('M 0 0 L 0 12 C 0 5.4, 5.4 0, 12 0 Z')",
          }}
        />

        {/* Top 34px Notch Strip (matches bloom-dots/docs/screenshots/command-center.png) */}
        <div className="flex h-[34px] w-full items-center justify-between px-3.5 text-[11.5px] font-medium">
          {isOpen ? (
            <>
              <div className="flex items-center gap-1.5 text-white/85">
                <Cloud className="h-3.5 w-3.5 text-white/75" />
                <span className="tabular-nums">24°C</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepPanel(-1)}
                  aria-label="Previous panel"
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onInteract?.();
                    onOpenPanel(null);
                    keynoteAudio.playTap(90, 0.11);
                  }}
                  className="flex cursor-pointer flex-col items-center border-0 bg-transparent p-0 text-white"
                  title="Close notch"
                >
                  <span className="text-[12px] font-semibold tracking-[0.02em] tabular-nums leading-none">
                    03:38 PM
                  </span>
                  <span className="mt-[2px] h-[3.5px] w-[3.5px] rounded-full bg-emerald-400" />
                </button>
                <button
                  type="button"
                  onClick={() => stepPanel(1)}
                  aria-label="Next panel"
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-white/85">
                <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                <span className="tabular-nums">99%</span>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                onInteract?.();
                onOpenPanel("command-center");
                keynoteAudio.playTap(104, 0.14);
              }}
              className="flex h-full w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0 text-white focus:outline-none"
              aria-label="Open Bloom Island"
            >
              {hovering ? (
                <>
                  <CavaVisualizer playing={isPlaying} accent={theme.accent} />
                  <div className="flex flex-col items-center">
                    <span className="text-[12px] font-semibold tracking-[0.02em] tabular-nums leading-none">
                      03:38 PM
                    </span>
                    <span className="mt-[2px] h-[3.5px] w-[3.5px] rounded-full bg-emerald-400" />
                  </div>
                  <img
                    src={agent.logo}
                    alt={agent.name}
                    className="h-4 w-4 object-contain"
                  />
                </>
              ) : (
                <div className="flex w-full items-center justify-center gap-2.5">
                  {isPlaying && <CavaVisualizer playing={isPlaying} accent={theme.accent} />}
                  <div className="flex flex-col items-center">
                    <span className="text-[12px] font-semibold tracking-[0.02em] tabular-nums leading-none">
                      03:38 PM
                    </span>
                    <span className="mt-[2px] h-[3.5px] w-[3.5px] rounded-full bg-emerald-400" />
                  </div>
                </div>
              )}
            </button>
          )}
        </div>

        {/* Transient Device Connect Cue */}
        {!isOpen && activeDeviceCue && (
          <div className="flex w-full items-center gap-3 px-4 pb-3 pt-1 animate-[bloomPanelEnter_200ms_ease-out]">
            <img
              src={activeDeviceCue.playAnim}
              alt={activeDeviceCue.name}
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div className="min-w-0 flex-1 text-left">
              <div className="truncate text-[12.5px] font-semibold text-white">
                {activeDeviceCue.name}
              </div>
              <div className="text-[10.5px] text-emerald-400">{activeDeviceCue.detail}</div>
            </div>
            <span className="font-mono-tech text-[12px] font-semibold tabular-nums text-white/85">
              {activeDeviceCue.battery}%
            </span>
          </div>
        )}

        {/* Expanded Notch Panels */}
        {isOpen && (
          <div
            key={openPanel}
            className="w-full px-4 pb-4 pt-1.5 animate-[bloomPanelEnter_220ms_cubic-bezier(0.22,1,0.36,1)]"
          >
            {/* Quick Panel Pills */}
            <div className="mb-3 flex items-center justify-center gap-1">
              {(
                [
                  { id: "command-center", label: "Controls" },
                  { id: "music", label: "Music" },
                  { id: "agents", label: "Agents" },
                  { id: "calendar", label: "Calendar" },
                  { id: "devices", label: "Devices" },
                  { id: "shelf", label: "Shelf" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onInteract?.();
                    onOpenPanel(tab.id);
                    keynoteAudio.playTap(96, 0.1);
                  }}
                  className={`cursor-pointer rounded-full border-0 px-2.5 py-0.5 text-[10.5px] font-medium transition ${
                    openPanel === tab.id
                      ? "bg-white text-black"
                      : "bg-white/[0.06] text-white/60 hover:bg-white/[0.12] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {openPanel === "command-center" && (
              <div className="flex flex-col gap-3">
                {/* 2x2 Monochrome Control Tiles matching bloom-dots/docs/screenshots/command-center.png */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      setWifiOn((v) => !v);
                      keynoteAudio.playTap(102, 0.12);
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-full border px-3.5 py-2.5 text-left transition ${
                      wifiOn
                        ? "border-transparent bg-white text-black"
                        : "border-white/10 bg-white/[0.06] text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Wifi className="h-4 w-4 shrink-0" />
                      <div>
                        <div className="text-[11.5px] font-semibold leading-tight">Wi-Fi</div>
                        <div className={`text-[10px] ${wifiOn ? "text-black/65" : "text-white/50"}`}>
                          {wifiOn ? "Arch-5G" : "Off"}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onCycleDockMode();
                      keynoteAudio.playTap(102, 0.12);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-left text-white transition hover:bg-white/[0.11]"
                  >
                    <div className="flex items-center gap-2.5">
                      <DockIcon className="h-4 w-4 shrink-0 text-white/80" />
                      <div>
                        <div className="text-[11.5px] font-semibold leading-tight">Dock Mode</div>
                        <div className="text-[10px] capitalize text-white/55">{dockMode}</div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      setBtOn((v) => !v);
                      keynoteAudio.playTap(102, 0.12);
                    }}
                    className={`flex cursor-pointer items-center justify-between rounded-full border px-3.5 py-2.5 text-left transition ${
                      btOn
                        ? "border-transparent bg-white text-black"
                        : "border-white/10 bg-white/[0.06] text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Bluetooth className="h-4 w-4 shrink-0" />
                      <div>
                        <div className="text-[11.5px] font-semibold leading-tight">Bluetooth</div>
                        <div className={`text-[10px] ${btOn ? "text-black/65" : "text-white/50"}`}>
                          {btOn ? "On · BlueZ" : "Off"}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onCycleNotchMode();
                      keynoteAudio.playTap(102, 0.12);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-left text-white transition hover:bg-white/[0.11]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Cpu className="h-4 w-4 shrink-0 text-white/80" />
                      <div>
                        <div className="text-[11.5px] font-semibold leading-tight">Notch Mode</div>
                        <div className="text-[10px] capitalize text-white/55">{notchMode}</div>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Circular Action Row */}
                <div className="flex items-center justify-between px-2">
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      setDndOn((v) => !v);
                      keynoteAudio.playTap(94, 0.1);
                    }}
                    title="Do Not Disturb"
                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition ${
                      dndOn
                        ? "border-transparent bg-white text-black"
                        : "border-white/10 bg-white/[0.06] text-white/80 hover:bg-white/[0.12]"
                    }`}
                  >
                    <Moon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onOpenPanel("devices");
                    }}
                    title="Connected Devices"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
                  >
                    <BatteryCharging className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onOpenMissionCenter?.();
                    }}
                    title="Mission Center (Ctrl+Shift+Esc)"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
                  >
                    <Activity className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onOpenSettings?.();
                    }}
                    title="Bloom Settings (Super+I)"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onOpenPanel("calendar");
                    }}
                    title="Calendar & Focus Timer"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/80 transition hover:bg-white/[0.12]"
                  >
                    <Calendar className="h-4 w-4" />
                  </button>
                </div>

                {/* PipeWire Volume & Brightness Sliders (click icon to mute/dim!) */}
                <div className="flex flex-col gap-2 pt-0.5">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onVolumeChange(volume > 0 ? 0 : 0.72)}
                      className="flex h-5 w-5 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-white/70 hover:text-white"
                      aria-label="Toggle mute"
                    >
                      {volume <= 0.01 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    </button>
                    <span className="w-[62px] text-[11px] text-white/70">Volume</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(volume * 100)}
                      onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                      aria-label="Volume"
                      className="bloom-slider flex-1"
                    />
                    <span className="w-8 text-right font-mono-tech text-[11px] tabular-nums text-white/75">
                      {Math.round(volume * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onBrightnessChange(brightness > 0.25 ? 0.2 : 0.88)}
                      className="flex h-5 w-5 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-white/70 hover:text-white"
                      aria-label="Dim display"
                    >
                      <Sun className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-[62px] text-[11px] text-white/70">Brightness</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round(brightness * 100)}
                      onChange={(e) => onBrightnessChange(Number(e.target.value) / 100)}
                      aria-label="Brightness"
                      className="bloom-slider flex-1"
                    />
                    <span className="w-8 text-right font-mono-tech text-[11px] tabular-nums text-white/75">
                      {Math.round(brightness * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {openPanel === "music" && (
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-[12px] border border-white/15"
                  style={{
                    background: `radial-gradient(circle at 30% 25%, ${track.accentFrom}, ${track.accentTo})`,
                  }}
                >
                  <img
                    src="/brand/bloom-128.png"
                    alt=""
                    className="h-9 w-9 object-contain opacity-90"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-white">
                        {track.title}
                      </div>
                      <div className="truncate text-[11.5px] text-white/60">
                        {track.artist} · PipeWire
                      </div>
                    </div>
                    <CavaVisualizer playing={isPlaying} accent={theme.accent} />
                  </div>
                  <div className="flex items-center justify-center gap-5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onInteract?.();
                        onPrevTrack();
                      }}
                      aria-label="Previous track"
                      className="cursor-pointer border-0 bg-transparent p-1 text-white/80 hover:text-white"
                    >
                      <SkipBack className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onInteract?.();
                        onTogglePlay();
                      }}
                      aria-label={isPlaying ? "Pause" : "Play"}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0 bg-white text-black transition hover:opacity-90"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onInteract?.();
                        onNextTrack();
                      }}
                      aria-label="Next track"
                      className="cursor-pointer border-0 bg-transparent p-1 text-white/80 hover:text-white"
                    >
                      <SkipForward className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {openPanel === "agents" && (
              <div className="flex flex-col gap-2">
                {DEMO_AGENTS.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2.5 rounded-[11px] bg-white/[0.06] px-3 py-2 text-left"
                  >
                    <img src={a.logo} alt={a.name} className="h-5 w-5 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12px] font-semibold text-white">
                          {a.name} <span className="font-normal text-white/45">· {a.project}</span>
                        </span>
                        <span
                          className={`text-[10.5px] font-semibold ${
                            a.kind === "attention"
                              ? "text-amber-300"
                              : a.kind === "ready"
                                ? "text-emerald-400"
                                : "text-sky-300"
                          }`}
                        >
                          {a.status}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate font-mono-tech text-[10.5px] text-white/60">
                        {a.detail}
                      </div>
                    </div>
                  </div>
                ))}
                <div className="text-center text-[10px] text-white/45">
                  Local UNIX hooks via <code>bloom agents</code> — nothing leaves your machine.
                </div>
              </div>
            )}

            {openPanel === "calendar" && (
              <div className="grid grid-cols-[1.08fr_1fr] gap-3.5 text-left">
                <div className="border-r border-white/10 pr-3">
                  <div className="text-[11.5px] font-semibold text-white">December 2026</div>
                  <div className="mt-1.5 grid grid-cols-7 text-center text-[9px] font-semibold text-white/40">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </div>
                  <div className="mt-1 grid grid-cols-7 gap-y-0.5 text-center text-[10px] tabular-nums">
                    {Array.from({ length: 21 }, (_, i) => i + 1).map((day) => (
                      <span
                        key={day}
                        className={`mx-auto flex h-[18px] w-[18px] items-center justify-center rounded-[4px] ${
                          day === 9 ? "bg-white font-bold text-black" : "text-white/75"
                        }`}
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2">
                  <div className="flex flex-col items-center rounded-[10px] bg-white/[0.06] px-2.5 py-2">
                    <span className="text-[9.5px] text-white/50">Focus Timer (m:ss)</span>
                    <span className="mt-0.5 font-mono-tech text-[22px] font-semibold tabular-nums leading-none">
                      {formatClock(timerSec)}
                    </span>
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="cursor-pointer rounded-full border-0 bg-white px-3 py-0.5 text-[10.5px] font-semibold text-black"
                      >
                        {timerRunning ? "Pause" : "Start"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerRunning(false);
                          setTimerSec(25 * 60);
                        }}
                        aria-label="Reset timer"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white/75"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    {todos.map((todo) => (
                      <button
                        key={todo.id}
                        type="button"
                        onClick={() =>
                          setTodos((prev) =>
                            prev.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t)),
                          )
                        }
                        className="flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-left text-[10.5px] text-white/80"
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full border ${
                            todo.done ? "border-emerald-400 bg-emerald-400" : "border-white/40"
                          }`}
                        />
                        <span className={todo.done ? "line-through opacity-50" : ""}>
                          {todo.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {openPanel === "devices" && (
              <div className="flex flex-col gap-1.5">
                {DEMO_DEVICES.slice(0, 4).map((dev) => (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onTriggerDeviceCue?.(dev);
                      onOpenPanel(null);
                      keynoteAudio.playChime(true);
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-white/[0.06] px-2.5 py-1.5 text-left text-white transition hover:bg-white/[0.12]"
                  >
                    <img src={dev.still} alt={dev.name} className="h-7 w-7 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11.5px] font-semibold">{dev.name}</div>
                      <div className="truncate text-[10px] text-white/50">{dev.detail}</div>
                    </div>
                    <span className="font-mono-tech text-[11px] font-semibold tabular-nums text-emerald-400">
                      {dev.battery}%
                    </span>
                  </button>
                ))}
              </div>
            )}

            {openPanel === "shelf" && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold text-white">
                    Shelf <span className="text-white/45">({shelfItems.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onInteract?.();
                      onAddShelfItem();
                      keynoteAudio.playTap(106, 0.12);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border-0 bg-white/10 px-2.5 py-0.5 text-[10.5px] text-white/85 hover:bg-white/18"
                  >
                    <FolderPlus className="h-3 w-3" />
                    Drop sample
                  </button>
                </div>
                <div className="no-scrollbar flex gap-2 overflow-x-auto">
                  {shelfItems.length === 0 ? (
                    <div className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-white/20 py-4 text-[11px] text-white/50">
                      <Upload className="h-3.5 w-3.5" />
                      Drop files or selected text here
                    </div>
                  ) : (
                    shelfItems.map((item) => (
                      <div
                        key={item.id}
                        className="group relative flex h-[68px] w-[112px] shrink-0 flex-col justify-between rounded-[10px] bg-white/[0.08] p-2 text-left"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold text-white">
                            {item.ext}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveShelfItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="cursor-pointer border-0 bg-transparent p-0 text-white/40 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div>
                          <div className="truncate text-[10.5px] font-medium text-white">
                            {item.name}
                          </div>
                          <div className="text-[9.5px] text-white/45">{item.size}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
