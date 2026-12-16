import { useEffect, useState } from "react";
import {
  Bluetooth,
  Check,
  Cpu,
  FolderOpen,
  GripHorizontal,
  Moon,
  Music2,
  Pause,
  Play,
  Search,
  Settings,
  SkipBack,
  SkipForward,
  Sun,
  Terminal,
  Timer,
  Trash2,
  Volume2,
  Wifi,
  Zap,
} from "lucide-react";
import {
  DEMO_AGENTS,
  DEMO_DEVICES,
  DEMO_TRACKS,
  LINUX_SHORTCUTS,
  type BarMode,
} from "../data/linuxDemoData";
import { SectionHandHeading } from "./SectionHandHeading";

const CAVA_BARS = [0.55, 0.92, 0.44, 0.85, 1, 0.52, 0.78, 0.4, 0.9, 0.64];

/* ==========================================================================
   MODEL 01: THE ACTUAL BLOOM ISLAND (STANDALONE INTERACTIVE UI MODEL)
   ========================================================================== */

type IslandTab = "controls" | "music" | "agents" | "calendar" | "devices";

export function StandaloneIslandModel() {
  const [tab, setTab] = useState<IslandTab>("controls");
  const [barMode, setBarMode] = useState<BarMode>("smart");

  // Controls
  const [wifi, setWifi] = useState(true);
  const [bt, setBt] = useState(true);
  const [dnd, setDnd] = useState(false);
  const [perf, setPerf] = useState<"Balanced" | "Performance">("Balanced");
  const [vol, setVol] = useState(74);
  const [bri, setBri] = useState(86);

  // Music
  const [playing, setPlaying] = useState(true);
  const [trackIdx, setTrackIdx] = useState(0);

  // Agents
  const [agentId, setAgentId] = useState(DEMO_AGENTS[0].id);

  // Calendar & Timer
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerOn, setTimerOn] = useState(false);
  const [todos, setTodos] = useState([
    { id: "t1", text: "Run bloom doctor", done: true },
    { id: "t2", text: "Try Super + Alt + Space", done: false },
  ]);

  // Devices
  const [deviceIdx, setDeviceIdx] = useState(0);

  useEffect(() => {
    if (!timerOn) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerOn]);

  const track = DEMO_TRACKS[trackIdx];
  const agent = DEMO_AGENTS.find((a) => a.id === agentId) ?? DEMO_AGENTS[0];
  const device = DEMO_DEVICES[deviceIdx] ?? DEMO_DEVICES[0];
  const mm = String(Math.floor(timerSec / 60)).padStart(2, "0");
  const ss = String(timerSec % 60).padStart(2, "0");

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-16 sm:px-10 md:py-10">
      {/* Minimal serene heading */}
      <div className="mx-auto max-w-[680px] text-center">
        <SectionHandHeading
          kicker="01 / The Living Island"
          lines={["One notch for", "everything live."]}
        />
        <p className="mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
          Controls, PipeWire audio with Cava, local coding agents, focus timer, and device alerts
          anchored cleanly to your top screen edge.
        </p>
      </div>

      {/* Standalone 1:1 Island UI Model floating in open negative space */}
      <div className="mt-16 flex flex-col items-center">
        {/* Subtle simulated top screen bezel bar */}
        <div className="h-[2px] w-full max-w-[540px] rounded-full bg-[var(--rule-strong)]" />

        {/* Actual Notch Body with concave fillets */}
        <div
          className="relative w-full max-w-[468px] border border-t-0 shadow-[0_32px_84px_-18px_rgba(12,23,41,0.34)] transition-transform duration-300"
          style={{
            backgroundColor: "var(--chrome-bg)",
            borderColor: "var(--chrome-border)",
            color: "var(--chrome-fg)",
            borderRadius: "0 0 26px 26px",
            transform: barMode === "peek" ? "translateY(-8px) scale(0.96)" : "translateY(0) scale(1)",
          }}
        >
          <span className="bl-notch-fillet-l" aria-hidden="true" />
          <span className="bl-notch-fillet-r" aria-hidden="true" />

          {/* Notch Top Strip */}
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3 font-mono-tech text-[11px] text-white/60">
            <span className="flex items-center gap-2 text-white">
              <img src="/brand/bloom-128.png" alt="" className="h-3.5 w-3.5 object-contain" />
              03:38 PM
            </span>
            <span className="text-[#5fd38d]">99%</span>
          </div>

          {/* Interactive Module Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 border-b border-white/[0.08] px-4 py-2.5 sm:justify-start">
            {(
              [
                ["controls", "Controls"],
                ["music", "Music"],
                ["agents", "Agents"],
                ["calendar", "Calendar"],
                ["devices", "Devices"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="shrink-0 cursor-pointer rounded-full border-0 px-3 py-1 text-[11.5px] font-medium transition-colors"
                style={{
                  backgroundColor: tab === id ? "var(--accent)" : "rgba(255,255,255,0.06)",
                  color: tab === id ? "var(--accent-fg)" : "rgba(255,255,255,0.68)",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Live Notch Panel */}
          <div className="p-5">
            {tab === "controls" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    {
                      label: "Wi-Fi",
                      sub: wifi ? "Bloom-5G" : "Off",
                      on: wifi,
                      fn: () => setWifi((v) => !v),
                      icon: <Wifi className="h-4 w-4" />,
                    },
                    {
                      label: "Bluetooth",
                      sub: bt ? "AirPods Pro" : "Off",
                      on: bt,
                      fn: () => setBt((v) => !v),
                      icon: <Bluetooth className="h-4 w-4" />,
                    },
                    {
                      label: "Focus / DND",
                      sub: dnd ? "On" : "Off",
                      on: dnd,
                      fn: () => setDnd((v) => !v),
                      icon: <Moon className="h-4 w-4" />,
                    },
                    {
                      label: "Power",
                      sub: perf,
                      on: perf === "Performance",
                      fn: () => setPerf((p) => (p === "Balanced" ? "Performance" : "Balanced")),
                      icon: <Zap className="h-4 w-4" />,
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.fn}
                      className="flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 text-left transition-colors"
                      style={{
                        backgroundColor: item.on ? "var(--accent)" : "rgba(255,255,255,0.06)",
                        borderColor: item.on ? "var(--accent)" : "rgba(255,255,255,0.08)",
                        color: item.on ? "var(--accent-fg)" : "#f0f6ff",
                      }}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-semibold">
                          {item.label}
                        </span>
                        <span className="block truncate text-[10.5px] opacity-75">{item.sub}</span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
                  <label className="flex items-center gap-3 text-[11.5px] text-white/75">
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-white" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={vol}
                      onChange={(e) => setVol(Number(e.target.value))}
                      aria-label="Volume"
                      className="bloom-slider flex-1"
                    />
                    <span className="w-8 text-right font-mono-tech tabular-nums">{vol}%</span>
                  </label>
                  <label className="flex items-center gap-3 text-[11.5px] text-white/75">
                    <Sun className="h-3.5 w-3.5 shrink-0 text-white" />
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={bri}
                      onChange={(e) => setBri(Number(e.target.value))}
                      aria-label="Brightness"
                      className="bloom-slider flex-1"
                    />
                    <span className="w-8 text-right font-mono-tech tabular-nums">{bri}%</span>
                  </label>
                </div>
              </div>
            )}

            {tab === "music" && (
              <div className="flex items-center gap-4 py-2">
                <div
                  className="flex h-18 w-18 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: track.accentFrom,
                  }}
                >
                  <Music2 className="h-7 w-7 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold text-white">{track.title}</div>
                  <div className="truncate text-[12px] text-white/55">
                    {track.artist} · {track.album}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setTrackIdx((i) => (i - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length)
                        }
                        aria-label="Previous track"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white hover:bg-white/20"
                      >
                        <SkipBack className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlaying((p) => !p)}
                        aria-label={playing ? "Pause" : "Play"}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-0"
                        style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                      >
                        {playing ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrackIdx((i) => (i + 1) % DEMO_TRACKS.length)}
                        aria-label="Next track"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-white/10 text-white hover:bg-white/20"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex h-6 items-end gap-[3px]" aria-hidden="true">
                      {CAVA_BARS.map((h, i) => (
                        <span
                          key={i}
                          className="w-[3px] rounded-full"
                          style={{
                            height: `${Math.round(h * 22)}px`,
                            backgroundColor: "var(--accent)",
                            transformOrigin: "bottom",
                            transform: playing ? undefined : "scaleY(0.25)",
                            animation: playing
                              ? `bloomVizBar ${0.55 + (i % 4) * 0.16}s ease-in-out ${i * 0.06}s infinite`
                              : "none",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "agents" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={agent.logo}
                      alt={agent.name}
                      className="h-9 w-9 shrink-0 rounded-xl bg-white/10 p-1.5"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-white">
                        {agent.name}
                      </div>
                      <div className="truncate font-mono-tech text-[11px] text-white/55">
                        {agent.project} · {agent.detail}
                      </div>
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-0.5 font-mono-tech text-[10.5px] font-semibold"
                    style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                  >
                    {agent.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {DEMO_AGENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setAgentId(a.id)}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11.5px] text-white transition-colors"
                      style={{
                        borderColor:
                          a.id === agentId ? "var(--accent)" : "rgba(255,255,255,0.1)",
                        backgroundColor:
                          a.id === agentId ? "rgba(0,122,255,0.16)" : "rgba(255,255,255,0.03)",
                      }}
                    >
                      <img src={a.logo} alt="" className="h-4 w-4 shrink-0" />
                      <span className="truncate">{a.name.split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
                <p className="font-mono-tech text-[10.5px] text-white/45">
                  Connected in 2 steps from Settings · 100% local, nothing leaves your machine.
                </p>
              </div>
            )}

            {tab === "calendar" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Timer className="h-5 w-5" style={{ color: "var(--accent)" }} />
                    <div>
                      <div className="font-mono-tech text-[24px] leading-none font-semibold text-white tabular-nums">
                        {mm}:{ss}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-white/50">m:ss Focus Timer</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTimerOn((v) => !v)}
                      className="cursor-pointer rounded-full border-0 px-3 py-1 text-[11px] font-semibold"
                      style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                    >
                      {timerOn ? "Pause" : "Start"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerOn(false);
                        setTimerSec(25 * 60);
                      }}
                      className="cursor-pointer rounded-full border border-white/15 bg-transparent px-2.5 py-1 text-[11px] text-white/75"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {todos.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setTodos((prev) =>
                          prev.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t)),
                        )
                      }
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-left text-[12.5px]"
                    >
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                        style={{
                          backgroundColor: item.done ? "var(--accent)" : "transparent",
                          borderColor: item.done ? "var(--accent)" : "rgba(255,255,255,0.28)",
                          color: "var(--accent-fg)",
                        }}
                      >
                        {item.done && <Check className="h-3 w-3" />}
                      </span>
                      <span className={item.done ? "text-white/40 line-through" : "text-white/90"}>
                        {item.text}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === "devices" && (
              <div className="space-y-3">
                <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                  <img
                    src={device.playAnim}
                    alt={device.name}
                    className="h-16 w-16 shrink-0 rounded-xl bg-white/[0.06] object-contain p-1.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold text-white">
                      {device.name}
                    </div>
                    <div className="truncate text-[11.5px] text-[#5fd38d]">{device.detail}</div>
                  </div>
                  <span className="font-mono-tech text-[20px] font-semibold text-white tabular-nums">
                    {device.battery}%
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {DEMO_DEVICES.slice(0, 4).map((d, idx) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDeviceIdx(idx)}
                      className="cursor-pointer rounded-xl border px-2 py-1.5 text-center text-[11px] text-white transition-colors"
                      style={{
                        borderColor:
                          idx === deviceIdx ? "var(--accent)" : "rgba(255,255,255,0.1)",
                        backgroundColor:
                          idx === deviceIdx ? "rgba(0,122,255,0.16)" : "rgba(255,255,255,0.03)",
                      }}
                    >
                      <div className="truncate font-medium">{d.name.split(" ")[0]}</div>
                      <div className="font-mono-tech text-[9.5px] text-white/50">{d.battery}%</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fixed / Smart / Peek behavior selector in open negative space */}
        <div className="mt-8 flex items-center gap-1.5">
          {(["fixed", "smart", "peek"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setBarMode(m)}
              className="cursor-pointer rounded-full border px-3.5 py-1 font-mono-tech text-[11px] uppercase transition-colors"
              style={{
                borderColor: barMode === m ? "var(--accent)" : "var(--rule-strong)",
                backgroundColor: barMode === m ? "var(--accent)" : "var(--surface)",
                color: barMode === m ? "var(--accent-fg)" : "var(--muted)",
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   MODEL 02: THE ACTUAL BLOOM DOCK (STANDALONE INTERACTIVE UI MODEL)
   ========================================================================== */

export function StandaloneDockModel() {
  const [ws, setWs] = useState(1);
  const [dockMode, setDockMode] = useState<BarMode>("smart");
  const [spotifyTray, setSpotifyTray] = useState(true);
  const [hovered, setHovered] = useState<"kitty" | "files" | "spotify" | "settings">("spotify");

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-16 sm:px-10 md:py-10">
        <div className="mx-auto max-w-[680px] text-center">
          <SectionHandHeading
            kicker="02 / The Workspace Dock"
            lines={["Workspaces, previews,", "and honest tray dots."]}
          />
          <p className="mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
            Tray icons stay paired with the app that owns them. Open windows get an active dot;
            apps closed to the tray show a gray dot — click Spotify below to toggle.
          </p>
        </div>

        <div className="mt-16 flex flex-col items-center">
          {/* Live Window Preview Card floating above Dock */}
          <div
            className="w-full max-w-[340px] rounded-2xl border p-4 shadow-[0_20px_54px_-16px_rgba(12,23,41,0.22)] transition-colors"
            style={{
              backgroundColor: "var(--chrome-bg)",
              borderColor: "var(--chrome-border)",
              color: "var(--chrome-fg)",
            }}
          >
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-white">
                {hovered === "kitty"
                  ? "kitty — bloom-dots"
                  : hovered === "files"
                    ? "Files — ~/Projects"
                    : hovered === "settings"
                      ? "Bloom Settings"
                      : spotifyTray
                        ? "Spotify · In system tray"
                        : "Spotify · Floating window"}
              </span>
              <span className="font-mono-tech text-[10.5px] text-white/45">WS {ws}</span>
            </div>
            <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-4 font-mono-tech text-[11.5px] text-white/65">
              {hovered === "kitty" && "❯ bloom doctor · 15 probes ok"}
              {hovered === "files" && "shell/  hypr/  terminal/  kitty/"}
              {hovered === "settings" && "Preloaded at login · instant tabs"}
              {hovered === "spotify" &&
                (spotifyTray
                  ? "Gray dot: hidden to tray. Click icon to restore."
                  : "Blue dot: active window on Workspace " + ws + ".")}
            </div>
          </div>

          {/* Standalone 1:1 Bloom Dock Model */}
          <div
            className="mt-6 flex items-center gap-2.5 rounded-[22px] border px-4 py-2.5 shadow-[0_24px_64px_-14px_rgba(12,23,41,0.34)] transition-transform duration-300"
            style={{
              backgroundColor: "var(--chrome-bg)",
              borderColor: "var(--chrome-border)",
              color: "var(--chrome-fg)",
              transform: dockMode === "peek" ? "translateY(8px) scale(0.95)" : "translateY(0) scale(1)",
            }}
          >
            <div className="flex items-center gap-1 border-r border-white/15 pr-3">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setWs(n)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-0 font-mono-tech text-[11.5px] font-semibold transition-colors"
                  style={{
                    backgroundColor: ws === n ? "var(--accent)" : "rgba(255,255,255,0.08)",
                    color: ws === n ? "var(--accent-fg)" : "rgba(255,255,255,0.68)",
                  }}
                >
                  {n}
                </button>
              ))}
            </div>

            <button
              type="button"
              onMouseEnter={() => setHovered("kitty")}
              onClick={() => setHovered("kitty")}
              aria-label="Kitty"
              className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-white/12 bg-white/10 text-white transition-transform hover:-translate-y-1"
            >
              <Terminal className="h-5 w-5" />
              <span
                className="absolute -bottom-1 h-1 w-3 rounded-full"
                style={{ backgroundColor: "var(--accent)" }}
              />
            </button>

            <button
              type="button"
              onMouseEnter={() => setHovered("files")}
              onClick={() => setHovered("files")}
              aria-label="Files"
              className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] text-white/85 transition-transform hover:-translate-y-1"
            >
              <FolderOpen className="h-5 w-5" />
              <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-white/75" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setHovered("spotify")}
              onClick={() => {
                setHovered("spotify");
                setSpotifyTray((t) => !t);
              }}
              aria-label="Toggle Spotify tray state"
              className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-white/12 bg-emerald-500/20 text-emerald-300 transition-transform hover:-translate-y-1"
            >
              <Music2 className="h-5 w-5" />
              <span
                className="absolute -bottom-1 h-1 rounded-full transition-all"
                style={{
                  width: spotifyTray ? "6px" : "12px",
                  backgroundColor: spotifyTray ? "#8e8e93" : "var(--accent)",
                }}
              />
            </button>

            <button
              type="button"
              onMouseEnter={() => setHovered("settings")}
              onClick={() => setHovered("settings")}
              aria-label="Bloom Settings"
              className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] text-white/85 transition-transform hover:-translate-y-1"
            >
              <Settings className="h-5 w-5" />
            </button>

            <span className="h-6 w-[1px] bg-white/15" aria-hidden="true" />

            <span
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.05] text-white/60"
              aria-hidden="true"
            >
              <Trash2 className="h-4 w-4" />
            </span>
          </div>

          <div className="mt-8 flex items-center gap-1.5">
            {(["fixed", "smart", "peek"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDockMode(m)}
                className="cursor-pointer rounded-full border px-3.5 py-1 font-mono-tech text-[11px] uppercase transition-colors"
                style={{
                  borderColor: dockMode === m ? "var(--accent)" : "var(--rule-strong)",
                  backgroundColor: dockMode === m ? "var(--accent)" : "var(--surface)",
                  color: dockMode === m ? "var(--accent-fg)" : "var(--muted)",
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
  );
}

/* ==========================================================================
   MODEL 03: HYPRLAND FLOAT ALL & ALT+TAB (STANDALONE INTERACTIVE UI MODEL)
   ========================================================================== */

export function StandaloneWindowsModel() {
  const [floating, setFloating] = useState(false);
  const [altTab, setAltTab] = useState(false);
  const [cmdView, setCmdView] = useState<"doctor" | "fastfetch">("doctor");

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-16 sm:px-10 md:py-10">
        <div className="mx-auto max-w-[700px] text-center">
          <SectionHandHeading
            kicker="03 / Hyprland Window Management · v1.2.0"
            lines={["Tile by default.", "Float everything at once."]}
          />
          <p className="mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
            One chord floats every window across workspaces to its remembered geometry, nudged apart
            with top-edge grab handles on frameless apps.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setAltTab(false);
                setFloating((f) => !f);
              }}
              className="bl-btn-primary !py-2.5 !px-5 !text-[12.5px]"
            >
              <span className="font-mono-tech text-[10.5px] opacity-90">SUPER + ALT + SPACE</span>
              <span>·</span>
              <span>{floating ? "Tile Back" : "Float All"}</span>
            </button>
            <button
              type="button"
              onClick={() => setAltTab((a) => !a)}
              className="bl-btn-ghost !py-2.5 !px-5 !text-[12.5px]"
            >
              <span className="font-mono-tech text-[10.5px]">ALT + TAB</span>
              <span>·</span>
              <span>{altTab ? "Close Switcher" : "Live Switcher"}</span>
            </button>
          </div>
        </div>

        {/* Clean floating Hyprland window models directly on Bloom-blue negative space */}
        <div className="relative mt-14 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Kitty Terminal Window */}
          <div
            className="bl-hypr-tile flex min-h-[290px] flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111216] p-5 text-[#e6e7eb] shadow-[0_28px_72px_-16px_rgba(12,23,41,0.34)] lg:col-span-7"
            style={{
              transform: floating
                ? "translate3d(10px, -10px, 0) scale(0.97) rotate(-0.4deg)"
                : "translate3d(0,0,0)",
            }}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="flex items-center gap-2 font-mono-tech text-[11.5px] text-white/80">
                <Terminal className="h-3.5 w-3.5 text-[#5aa9ff]" />
                kitty — bloom-dots
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCmdView("doctor")}
                  className="cursor-pointer rounded-md border-0 px-2.5 py-1 font-mono-tech text-[10.5px]"
                  style={{
                    backgroundColor: cmdView === "doctor" ? "var(--accent)" : "rgba(255,255,255,0.08)",
                    color: cmdView === "doctor" ? "var(--accent-fg)" : "rgba(255,255,255,0.68)",
                  }}
                >
                  bloom doctor
                </button>
                <button
                  type="button"
                  onClick={() => setCmdView("fastfetch")}
                  className="cursor-pointer rounded-md border-0 px-2.5 py-1 font-mono-tech text-[10.5px]"
                  style={{
                    backgroundColor:
                      cmdView === "fastfetch" ? "var(--accent)" : "rgba(255,255,255,0.08)",
                    color: cmdView === "fastfetch" ? "var(--accent-fg)" : "rgba(255,255,255,0.68)",
                  }}
                >
                  fastfetch
                </button>
              </div>
            </div>

            {cmdView === "doctor" ? (
              <div className="my-5 font-mono-tech text-[12px] leading-[1.85] text-[#e6e7eb]/80">
                <div className="text-[#5aa9ff]">bloom@arch ~ ❯ bloom doctor</div>
                <div className="mt-1.5">✓ Hyprland 0.56+ Lua compositor active</div>
                <div>✓ Quickshell 0.3+ notch, dock &amp; rounded corners</div>
                <div>✓ PipeWire + Cava + BlueZ + UPower online</div>
                <div className="mt-1 font-semibold text-[#5fd38d]">
                  15 checks passed · 0 issues
                </div>
              </div>
            ) : (
              <div className="my-5 flex items-center gap-5 font-mono-tech text-[12px] leading-[1.8] text-[#e6e7eb]/80">
                <img
                  src="/brand/bloom-128.png"
                  alt=""
                  className="hidden h-16 w-16 shrink-0 sm:block"
                />
                <div>
                  <div className="font-semibold text-white">bloom@arch</div>
                  <div>OS: Arch Linux (x86_64 &amp; aarch64)</div>
                  <div>WM: Hyprland 0.56+ · Quickshell 0.3+</div>
                  <div>Terminal: kitty · Bibata Modern Classic</div>
                </div>
              </div>
            )}

            <div className="flex justify-between border-t border-white/[0.08] pt-2.5 font-mono-tech text-[10.5px] text-[#8e8e93]">
              <span>kitty/bloom.conf</span>
              <span>{floating ? "1280 × 800 · FLOATING" : "TILED"}</span>
            </div>
          </div>

          {/* Right Column: Frameless Spotify (v1.2.0 Grab Handle) + Mission Center */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div
              className="bl-hypr-tile overflow-hidden rounded-2xl border border-white/[0.12] bg-[#111216] text-white shadow-[0_24px_64px_-14px_rgba(12,23,41,0.3)]"
              style={{
                transform: floating
                  ? "translate3d(-10px, 10px, 0) scale(1.02) rotate(0.5deg)"
                  : "translate3d(0,0,0)",
              }}
            >
              <div
                className="flex h-7 items-center justify-center transition-colors duration-300"
                style={{
                  backgroundColor: floating ? "var(--accent)" : "rgba(255,255,255,0.06)",
                  color: floating ? "var(--accent-fg)" : "rgba(255,255,255,0.65)",
                }}
              >
                <span className="flex items-center gap-1.5 font-mono-tech text-[10px] font-medium uppercase">
                  <GripHorizontal className="h-3.5 w-3.5" />
                  {floating ? "v1.2.0 frameless grab handle" : "Spotify · Frameless client"}
                </span>
              </div>
              <div className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#007aff]">
                  <Music2 className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">Hyprland Nocturne</div>
                  <div className="truncate text-[11.5px] text-white/55">
                    Remembers floating size &amp; place
                  </div>
                </div>
              </div>
            </div>

            <div
              className="bl-hypr-tile flex flex-1 flex-col justify-between rounded-2xl border border-white/[0.12] bg-[#111216] p-5 text-white shadow-[0_20px_54px_-14px_rgba(12,23,41,0.26)]"
              style={{
                transform: floating
                  ? "translate3d(8px, 14px, 0) scale(0.96) rotate(-0.3deg)"
                  : "translate3d(0,0,0)",
              }}
            >
              <div className="flex items-center justify-between font-mono-tech text-[11px] text-white/60">
                <span className="flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-[#5aa9ff]" /> Mission Center · Ctrl+Shift+Esc
                </span>
                <span className="text-[#5fd38d]">CPU 8%</span>
              </div>
              <div className="mt-4 flex h-12 items-end gap-1.5">
                {[28, 42, 32, 54, 44, 30, 38, 58, 36, 26, 32, 24].map((v, i) => (
                  <span
                    key={i}
                    className="flex-1 rounded-t-sm bg-[#5aa9ff]/55"
                    style={{ height: `${v}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Live Alt+Tab Overlay Preview */}
          {altTab && (
            <div
              className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#08101e]/72 p-4"
              onClick={() => setAltTab(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-wrap items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#0b1322] p-4 text-white shadow-2xl"
              >
                {[
                  { name: "kitty", sub: "bloom doctor" },
                  { name: "Spotify", sub: "Most recent · Active" },
                  { name: "Mission Center", sub: "CPU 8%" },
                ].map((item, i) => (
                  <div
                    key={item.name}
                    className="w-36 rounded-2xl border p-3 text-left"
                    style={{
                      borderColor: i === 1 ? "var(--accent)" : "rgba(255,255,255,0.1)",
                      backgroundColor:
                        i === 1 ? "rgba(0,122,255,0.18)" : "rgba(255,255,255,0.04)",
                    }}
                  >
                    <div className="mb-2 h-12 rounded-lg bg-white/[0.08]" />
                    <div className="truncate text-[12.5px] font-semibold">{item.name}</div>
                    <div className="truncate font-mono-tech text-[10px] text-white/55">
                      {item.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
  );
}

/* ==========================================================================
   MODEL 04 & 05: UNIFIED LAUNCHER + KEYBINDING CHEATSHEET (STANDALONE MODELS)
   ========================================================================== */

const LAUNCHER_PRESETS = [
  { prefix: "=", label: "Calc", sample: "= 2940 / 2" },
  { prefix: ";", label: "Apps", sample: "; kitty" },
  { prefix: ":", label: "Files", sample: ": hypr/desktop.lua" },
  { prefix: ">", label: "Clipboard", sample: "> bloom doctor" },
  { prefix: "@", label: "Web & AI", sample: "@ hyprland 0.56" },
] as const;

const LAUNCHER_ITEMS = [
  { prefix: ";", title: "Kitty Terminal", sub: "Bloom blurred palette · fastfetch" },
  { prefix: ";", title: "Mission Center", sub: "Default task manager · Ctrl+Shift+Esc" },
  { prefix: ";", title: "Bloom Settings", sub: "Ready from login · instant tabs" },
  { prefix: ":", title: "~/.config/hypr/desktop.lua", sub: "Hyprland Lua config & bindings" },
  { prefix: ":", title: "~/.local/share/bloom/shell/shell.qml", sub: "Quickshell entry point" },
  { prefix: ">", title: "bloom update --rollback", sub: "Clipboard history · 2m ago" },
  { prefix: ">", title: "bloom doctor", sub: "Clipboard history · 14m ago" },
  { prefix: "@", title: "Search Web / BYO-Key AI Chat", sub: "Your own key in local keyring" },
];

function evalSafeCalc(raw: string): string | null {
  const expr = raw.replace(/^=\s*/, "").trim();
  if (!expr || !/^[0-9+\-*/().\s]+$/.test(expr)) return null;
  try {
    const fn = new Function(`"use strict"; return (${expr});`);
    const out = fn();
    if (typeof out === "number" && Number.isFinite(out)) {
      return Number.isInteger(out) ? String(out) : out.toFixed(2).replace(/\.?0+$/, "");
    }
    return null;
  } catch {
    return null;
  }
}

export function StandaloneLauncherModel() {
  const [query, setQuery] = useState("= 2940 / 2");

  const calc = query.trim().startsWith("=") ? evalSafeCalc(query) : null;
  const activePrefix = LAUNCHER_PRESETS.find((p) => query.trim().startsWith(p.prefix))?.prefix;
  const term = query.trim().replace(/^[;:=@>]\s*/, "").toLowerCase();
  const matches = LAUNCHER_ITEMS.filter((e) => {
    if (activePrefix && activePrefix !== "=" && e.prefix !== activePrefix) return false;
    if (!term) return true;
    return e.title.toLowerCase().includes(term) || e.sub.toLowerCase().includes(term);
  }).slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-16 sm:px-10 md:py-10">
      <div className="mx-auto max-w-[680px] text-center">
        <SectionHandHeading
          kicker="04 / Unified Launcher · Super + Space"
          lines={["Search, calculate, and", "recall in one bar."]}
        />
        <p className="mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
          Apps, files, windows, clipboard history, emoji, live math, and BYO-key AI chat — try
          typing or clicking a prefix directly inside the launcher.
        </p>
      </div>

      {/* Standalone Floating Bloom Launcher Model */}
      <div
        className="mx-auto mt-12 max-w-[580px] overflow-hidden rounded-[24px] border p-5 shadow-[0_32px_84px_-18px_rgba(12,23,41,0.34)]"
        style={{
          backgroundColor: "var(--chrome-bg)",
          borderColor: "var(--chrome-border)",
          color: "var(--chrome-fg)",
        }}
      >
        <div className="flex items-center gap-3 border-b border-white/[0.1] pb-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#5aa9ff]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Try Bloom launcher"
            placeholder="Try = 1280 * 800 or ; kitty"
            className="w-full border-0 bg-transparent font-mono-tech text-[16px] text-white placeholder:text-white/35 focus:outline-none"
          />
          <span className="hidden shrink-0 rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono-tech text-[10px] text-white/70 sm:inline">
            Super Space
          </span>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {LAUNCHER_PRESETS.map((p) => {
            const active = activePrefix === p.prefix;
            return (
              <button
                key={p.prefix}
                type="button"
                onClick={() => setQuery(p.sample)}
                className="cursor-pointer rounded-full border-0 px-3 py-1 font-mono-tech text-[11px] transition-colors"
                style={{
                  backgroundColor: active ? "var(--accent)" : "rgba(255,255,255,0.07)",
                  color: active ? "var(--accent-fg)" : "rgba(255,255,255,0.7)",
                }}
              >
                {p.prefix} {p.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 min-h-[126px] space-y-2">
          {calc !== null ? (
            <div className="flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.05] px-5 py-5">
              <div>
                <div className="font-mono-tech text-[10.5px] text-white/45 uppercase">
                  Calculator
                </div>
                <div className="mt-1 font-mono-tech text-[32px] leading-none font-semibold text-white tabular-nums">
                  {calc}
                </div>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono-tech text-[10.5px] text-white/75">
                Enter to copy
              </span>
            </div>
          ) : matches.length > 0 ? (
            matches.map((m, idx) => (
              <div
                key={m.title}
                className="flex items-center justify-between rounded-xl border px-3.5 py-2.5"
                style={{
                  borderColor: idx === 0 ? "var(--accent)" : "rgba(255,255,255,0.08)",
                  backgroundColor:
                    idx === 0 ? "rgba(0,122,255,0.16)" : "rgba(255,255,255,0.03)",
                }}
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-white">{m.title}</div>
                  <div className="truncate text-[11px] text-white/55">{m.sub}</div>
                </div>
                <span className="ml-2 shrink-0 font-mono-tech text-[10.5px] text-white/45">
                  {m.prefix}
                </span>
              </div>
            ))
          ) : (
            <div className="flex h-[112px] items-center justify-center rounded-xl border border-dashed border-white/12 font-mono-tech text-[12px] text-white/45">
              Click a prefix chip or try = 16 * 9
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function StandaloneCheatsheetModel() {
  const [shortcutCat, setShortcutCat] = useState("All");

  const categories = ["All", ...LINUX_SHORTCUTS.map((g) => g.category)];
  const shortcuts =
    shortcutCat === "All"
      ? LINUX_SHORTCUTS.flatMap((g) => g.items)
      : (LINUX_SHORTCUTS.find((g) => g.category === shortcutCat)?.items ?? []);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-16 sm:px-10 md:py-10">
      <div className="mx-auto max-w-[680px] text-center">
        <SectionHandHeading
          kicker="05 / Keybinding Cheatsheet · Super + /"
          lines={["Every shortcut,", "one press away."]}
        />
      </div>

      <div
        className="mx-auto mt-10 max-w-[860px] rounded-[24px] border p-6 shadow-[0_28px_72px_-18px_rgba(12,23,41,0.3)] sm:p-8"
        style={{
          backgroundColor: "var(--chrome-bg)",
          borderColor: "var(--chrome-border)",
          color: "var(--chrome-fg)",
        }}
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.1] pb-4">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = shortcutCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setShortcutCat(cat)}
                  className="cursor-pointer rounded-full border-0 px-3 py-1 font-mono-tech text-[11px] transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent)" : "rgba(255,255,255,0.07)",
                    color: active ? "var(--accent-fg)" : "rgba(255,255,255,0.7)",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <a
            href="/shortcuts/"
            className="font-mono-tech text-[11px] text-[#5aa9ff] no-underline hover:underline"
          >
            Full list →
          </a>
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-2 sm:grid-cols-2">
          {shortcuts.slice(0, 12).map((sc) => (
            <div
              key={sc.keys + sc.action}
              className="flex items-center justify-between gap-3 border-b border-white/[0.08] py-2 text-[12.5px]"
            >
              <span className="truncate text-white/75">{sc.action}</span>
              <span className="shrink-0 rounded-md border border-white/15 bg-white/[0.07] px-2 py-0.5 font-mono-tech text-[10.5px] text-white">
                {sc.keys}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
