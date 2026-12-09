import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  CheckCircle2,
  Download,
  Keyboard,
  Pause,
  Play,
  Settings,
  SkipBack,
  SkipForward,
  Terminal,
} from "lucide-react";
import {
  DEMO_TRACKS,
  LINUX_SHORTCUTS,
  LINUX_THEMES,
  type BarMode,
  type LinuxThemeMode,
  type LinuxThemeSpec,
  type SandboxAppId,
} from "../../data/linuxDemoData";
import release from "../../data/release.json";
import { keynoteAudio } from "../../lib/keynoteAudio";

/* ─── "the hell is bloom?!" ─── */

export function AboutAppContent({
  onOpenApp,
  onOpenInstall,
  onToggleFloatAll,
  floatingAll,
}: {
  onOpenApp: (id: SandboxAppId) => void;
  onOpenInstall: () => void;
  onToggleFloatAll: () => void;
  floatingAll: boolean;
}) {
  return (
    <div className="flex h-full flex-col justify-between p-4 text-left text-white">
      <div>
        <div className="flex items-center gap-3">
          <img src="/brand/bloom-128.png" alt="Bloom" className="h-11 w-11 object-contain" />
          <div>
            <div className="text-[16px] font-semibold tracking-[-0.02em]">
              Bloom for Linux{" "}
              <span className="font-mono-tech text-[11px] font-normal text-white/50">
                v{release.version}
              </span>
            </div>
            <div className="text-[11.5px] text-white/60">
              Arch Linux · Hyprland {release.minimumHyprland} · Quickshell {release.minimumQuickshell}
            </div>
          </div>
        </div>

        <p className="mt-3 text-[12px] leading-relaxed text-white/75">
          A whole desktop shell, not just a bar. Notch, Dock, Unified Search, Notifications,
          Lock Screen, Adaptive Matugen Theming, Kitty, Settings, and Hyprland Float All —
          one command to install, one command to roll back.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={onToggleFloatAll}
            className="cursor-pointer rounded-[9px] border border-white/10 bg-white/[0.06] px-2.5 py-2 text-left text-white/85 transition hover:bg-white/[0.12]"
          >
            <div className="font-semibold">
              {floatingAll ? "Tile All Windows" : "Float All Windows"}
            </div>
            <div className="font-mono-tech text-[9.5px] text-white/45">Super + Alt + Space</div>
          </button>
          <button
            type="button"
            onClick={() => onOpenApp("settings")}
            className="cursor-pointer rounded-[9px] border border-white/10 bg-white/[0.06] px-2.5 py-2 text-left text-white/85 transition hover:bg-white/[0.12]"
          >
            <div className="font-semibold">Bloom Settings</div>
            <div className="font-mono-tech text-[9.5px] text-white/45">Live themes &amp; modes</div>
          </button>
          <button
            type="button"
            onClick={() => onOpenApp("terminal")}
            className="cursor-pointer rounded-[9px] border border-white/10 bg-white/[0.06] px-2.5 py-2 text-left text-white/85 transition hover:bg-white/[0.12]"
          >
            <div className="font-semibold">Kitty Terminal</div>
            <div className="font-mono-tech text-[9.5px] text-white/45">Try bloom doctor</div>
          </button>
          <button
            type="button"
            onClick={() => onOpenApp("cheatsheet")}
            className="cursor-pointer rounded-[9px] border border-white/10 bg-white/[0.06] px-2.5 py-2 text-left text-white/85 transition hover:bg-white/[0.12]"
          >
            <div className="font-semibold">Shortcuts</div>
            <div className="font-mono-tech text-[9.5px] text-white/45">Super + /</div>
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-3">
        <span className="text-[10.5px] text-white/45">GPL-3.0 · Free &amp; Open Source</span>
        <button
          type="button"
          onClick={onOpenInstall}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-white px-3.5 py-1 text-[11.5px] font-semibold text-black transition hover:opacity-90"
        >
          <Download className="h-3 w-3" />
          Install on Arch
        </button>
      </div>
    </div>
  );
}

/* ─── "some crappy hacker window" (Authentic Kitty + fastfetch + Oh My Posh) ─── */

export function KittyTerminalContent({
  theme,
  onToggleFloatAll,
  onSetTheme,
}: {
  theme: LinuxThemeSpec;
  onToggleFloatAll: () => void;
  onSetTheme: (m: LinuxThemeMode) => void;
}) {
  const [lines, setLines] = useState<string[]>([
    "~/Projects/bloom-dots ❯ bloom doctor",
    "Bloom doctor: healthy",
    "",
    "[ok] session: Hyprland on Wayland",
    "[ok] service: bloom-shell.service active",
    "[ok] shell_ipc: quickshell answers",
    "[ok] dependencies: 15 commands present",
    "",
    "15 checks · no issues",
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lines]);

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    keynoteAudio.playTap(104, 0.1);
    const lower = cmd.toLowerCase();

    if (lower === "clear") {
      setLines([]);
      return;
    }

    let out: string[] = [];
    if (lower === "help") {
      out = [
        "Available commands:",
        "  bloom doctor            Check shell, Hyprland, PipeWire, SDDM, keyring",
        "  bloom install --dry-run Preview manifest-tracked Arch installation plan",
        "  bloom update            Check for updates with health-checked rollback",
        "  theme <dark|light|adaptive|custom>  Live-switch system theme",
        "  float                   Toggle Super+Alt+Space Float All",
        "  clear                   Clear output",
      ];
    } else if (lower === "bloom doctor" || lower === "doctor") {
      out = [
        "[ok] Arch Linux (x86_64 / aarch64 supported)",
        "[ok] Hyprland 0.57.2 (Lua config active)",
        "[ok] Quickshell 0.3.2 · bloom-shell.service active",
        "[ok] PipeWire + NetworkManager + BlueZ + UPower healthy",
        "[ok] SDDM Bloom theme synced via /var/lib/bloom/login",
        "0 issues found. Your desktop is healthy.",
      ];
    } else if (lower.startsWith("bloom install")) {
      out = [
        "Bloom Installer (dry-run — zero changes written):",
        "  + Build & install packaging/bloom-shell-deps",
        "  + Link shell, CLI (/usr/local/bin/bloom), user systemd units",
        "  + Enable SDDM via /etc/sddm.conf.d/zz-bloom.conf",
        "  + Write manifest -> /var/lib/bloom/system-manifest.json",
        "Run without --dry-run to apply; undo anytime with `bloom uninstall`.",
      ];
    } else if (lower.startsWith("bloom update")) {
      out = [
        `Current version: v${release.version} (up to date).`,
        "Tip: `bloom update --rollback` restores the previous healthy state.",
      ];
    } else if (lower === "float") {
      onToggleFloatAll();
      out = ["Toggled Hyprland Float All (Super + Alt + Space)."];
    } else if (lower.startsWith("theme ")) {
      const target = lower.split(/\s+/)[1] as LinuxThemeMode;
      if (target in LINUX_THEMES) {
        onSetTheme(target);
        out = [`Applied ${target} theme to GTK, Qt, Kitty, Hyprland, and SDDM.`];
      } else {
        out = ["Usage: theme dark | light | adaptive | custom"];
      }
    } else {
      out = [`bash: ${cmd}: command not found — try 'help' or 'bloom doctor'`];
    }

    setLines((prev) => [...prev, `~/Projects/bloom-dots ❯ ${cmd}`, ...out]);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput("");
  };

  return (
    <div
      className="flex h-full flex-col justify-between p-3.5 font-mono-tech text-[11px] text-white/90 select-text"
      style={{ background: theme.terminalBg }}
    >
      <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto">
        {/* Authentic Bloom fastfetch block (matches bloom-dots/docs/screenshots/terminal.png) */}
        <div className="flex items-center gap-4 pb-2.5">
          <img
            src="/brand/bloom-logo.png"
            alt="Bloom fastfetch logo"
            className="h-[74px] w-[74px] shrink-0 object-contain"
          />
          <div className="min-w-0 leading-[1.45]">
            <div className="font-semibold text-white">dhanush@arch-bloom</div>
            <div className="mb-1 text-[10px] text-white/55">Bloom for Linux v{release.version}</div>
            <div className="grid grid-cols-[62px_1fr] gap-x-1.5 text-[10px]">
              <span style={{ color: theme.accent === "#ffffff" ? "#60a5fa" : theme.accent }}>
                System
              </span>
              <span className="truncate text-white/85">Arch Linux</span>
              <span style={{ color: theme.accent === "#ffffff" ? "#60a5fa" : theme.accent }}>
                Desktop
              </span>
              <span className="truncate text-white/85">Hyprland with Bloom</span>
              <span style={{ color: theme.accent === "#ffffff" ? "#60a5fa" : theme.accent }}>
                Shell
              </span>
              <span className="truncate text-white/85">Quickshell 0.3 · Kitty</span>
              <span style={{ color: theme.accent === "#ffffff" ? "#60a5fa" : theme.accent }}>
                Theme
              </span>
              <span className="truncate capitalize text-emerald-400">{theme.id} (synced)</span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {["#3f3f46", "#f4f4f5", "#34d399", "#c084fc", "#60a5fa", "#fbbf24", "#4ade80", "#f87171"].map(
                (c) => (
                  <span key={c} className="h-2 w-2 rounded-full" style={{ backgroundColor: c }} />
                ),
              )}
            </div>
          </div>
        </div>

        {/* Interactive command output */}
        {lines.length > 0 && (
          <div className="mt-1 space-y-0.5 border-t border-white/8 pt-2 text-[10.5px] leading-relaxed">
            {lines.map((l, idx) => (
              <div
                key={idx}
                className={
                  l.startsWith("[ok]")
                    ? "text-emerald-400"
                    : l.startsWith("~/Projects")
                      ? "text-white"
                      : "text-white/70"
                }
              >
                {l}
              </div>
            ))}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Bloom Oh My Posh prompt + quick command chips */}
      <div className="mt-2 border-t border-white/8 pt-2">
        <div className="mb-1.5 flex flex-wrap gap-1">
          {["bloom doctor", "bloom install --dry-run", "theme adaptive", "help"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => runCommand(c)}
              className="cursor-pointer rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[9.5px] text-white/65 transition hover:bg-white/[0.12] hover:text-white"
            >
              {c}
            </button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="flex items-center gap-1.5">
          <span
            className="rounded-full px-2 py-0.5 text-[9.5px] font-semibold text-black"
            style={{ backgroundColor: theme.accent === "#ffffff" ? "#38bdf8" : theme.accent }}
          >
            ~/Projects/bloom-dots
          </span>
          <span className="text-[10px] text-white/50">❯</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="type 'bloom doctor' or 'help'..."
            className="w-full border-0 bg-transparent text-[11px] text-white placeholder-white/35 focus:outline-none"
          />
        </form>
      </div>
    </div>
  );
}

/* ─── "moooosic" (Frameless Spotify-style window with v1.2.0 top grab handle!) ─── */

export function MusicAppContent({
  isPlaying,
  trackIdx,
  onTogglePlay,
  onPrev,
  onNext,
}: {
  isPlaying: boolean;
  trackIdx: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const track = DEMO_TRACKS[trackIdx % DEMO_TRACKS.length];
  return (
    <div className="flex h-full flex-col justify-between bg-[#090a0d] p-4 text-white">
      <div className="flex items-center justify-between text-[10.5px] text-white/45">
        <span>PipeWire · MPRIS2 synced with Notch</span>
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9.5px] text-emerald-400">
          Frameless + Grab Handle
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div
          className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-[14px] border border-white/15"
          style={{
            background: `radial-gradient(circle at 30% 25%, ${track.accentFrom}, ${track.accentTo})`,
          }}
        >
          <img src="/brand/bloom-128.png" alt="" className="h-10 w-10 object-contain opacity-90" />
        </div>
        <div className="min-w-0 flex-1 text-left">
          <div className="truncate text-[16px] font-semibold">{track.title}</div>
          <div className="truncate text-[12px] text-white/60">{track.artist}</div>
          <div className="mt-1 truncate text-[10.5px] text-white/40">{track.album}</div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6 pb-1">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous track"
          className="cursor-pointer border-0 bg-transparent p-1.5 text-white/75 hover:text-white"
        >
          <SkipBack className="h-4 w-4 fill-current" />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white text-black transition hover:opacity-90"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Next track"
          className="cursor-pointer border-0 bg-transparent p-1.5 text-white/75 hover:text-white"
        >
          <SkipForward className="h-4 w-4 fill-current" />
        </button>
      </div>
    </div>
  );
}

/* ─── "bloom brain surgery" (Authentic Bloom Settings — Make it yours) ─── */

export function SettingsAppContent({
  themeMode,
  onSetTheme,
  notchMode,
  onSetNotchMode,
  dockMode,
  onSetDockMode,
  roundedCorners,
  onToggleCorners,
  edgeShine,
  onToggleEdgeShine,
}: {
  themeMode: LinuxThemeMode;
  onSetTheme: (m: LinuxThemeMode) => void;
  notchMode: BarMode;
  onSetNotchMode: (m: BarMode) => void;
  dockMode: BarMode;
  onSetDockMode: (m: BarMode) => void;
  roundedCorners: boolean;
  onToggleCorners: () => void;
  edgeShine: boolean;
  onToggleEdgeShine: () => void;
}) {
  return (
    <div className="grid h-full grid-cols-[132px_1fr] bg-[#08090c] text-left text-white">
      <div className="border-r border-white/8 p-3">
        <div className="text-[13px] font-semibold">Bloom</div>
        <div className="text-[10px] text-white/45">Make it yours</div>
        <div className="mt-3 space-y-1 text-[11px]">
          {["Appearance", "Display", "Sound", "Notch", "Dock", "Windows", "Integrations"].map(
            (item, idx) => (
              <div
                key={item}
                className={`rounded-[7px] px-2 py-1 ${
                  idx === 0 ? "bg-white/12 font-medium text-white" : "text-white/50"
                }`}
              >
                {item}
              </div>
            ),
          )}
        </div>
      </div>

      <div className="no-scrollbar space-y-3 overflow-y-auto p-3.5">
        <div>
          <div className="flex items-center gap-1.5 text-[14px] font-semibold">
            <Settings className="h-3.5 w-3.5 text-white/60" />
            Appearance &amp; Shell
          </div>
          <div className="text-[10.5px] text-white/50">
            Syncs GTK, Qt, Kitty, Hyprland borders, and SDDM live.
          </div>
        </div>

        <div className="rounded-[11px] border border-white/8 bg-white/[0.03] p-2.5">
          <div className="text-[11px] font-semibold">Theme Mode</div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {(["dark", "light", "adaptive", "custom"] as LinuxThemeMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  onSetTheme(m);
                  keynoteAudio.playTap(102, 0.12);
                }}
                className={`cursor-pointer rounded-[8px] border px-2 py-1.5 text-[10.5px] font-medium capitalize transition ${
                  themeMode === m
                    ? "border-white bg-white text-black"
                    : "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.1]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-[11px] border border-white/8 bg-white/[0.03] p-2.5">
            <div className="text-[11px] font-semibold">Notch Behavior</div>
            <div className="mt-1.5 flex gap-1">
              {(["fixed", "smart", "peek"] as BarMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSetNotchMode(m)}
                  className={`flex-1 cursor-pointer rounded-[6px] border-0 py-1 text-[10px] capitalize ${
                    notchMode === m ? "bg-white font-semibold text-black" : "bg-white/8 text-white/65"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[11px] border border-white/8 bg-white/[0.03] p-2.5">
            <div className="text-[11px] font-semibold">Dock Behavior</div>
            <div className="mt-1.5 flex gap-1">
              {(["fixed", "smart", "peek"] as BarMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSetDockMode(m)}
                  className={`flex-1 cursor-pointer rounded-[6px] border-0 py-1 text-[10px] capitalize ${
                    dockMode === m ? "bg-white font-semibold text-black" : "bg-white/8 text-white/65"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-[11px] border border-white/8 bg-white/[0.03] px-3 py-2">
          <div>
            <div className="text-[11px] font-semibold">Rounded Screen Corners</div>
            <div className="text-[9.5px] text-white/45">Kept active even while locked</div>
          </div>
          <button
            type="button"
            onClick={onToggleCorners}
            className={`h-5 w-9 cursor-pointer rounded-full border-0 p-0.5 transition ${
              roundedCorners ? "bg-white" : "bg-white/20"
            }`}
            aria-label="Toggle rounded screen corners"
          >
            <span
              className={`block h-4 w-4 rounded-full transition ${
                roundedCorners ? "translate-x-4 bg-black" : "translate-x-0 bg-white"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between rounded-[11px] border border-white/8 bg-white/[0.03] px-3 py-2">
          <div>
            <div className="text-[11px] font-semibold">Reflective Edge Shine</div>
            <div className="text-[9.5px] text-white/45">Subtle specular rim on surfaces</div>
          </div>
          <button
            type="button"
            onClick={onToggleEdgeShine}
            className={`h-5 w-9 cursor-pointer rounded-full border-0 p-0.5 transition ${
              edgeShine ? "bg-white" : "bg-white/20"
            }`}
            aria-label="Toggle edge shine"
          >
            <span
              className={`block h-4 w-4 rounded-full transition ${
                edgeShine ? "translate-x-4 bg-black" : "translate-x-0 bg-white"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── "cpu go brrr" (Mission Center on Ctrl+Shift+Esc) ─── */

export function MissionCenterContent() {
  const [cpu, setCpu] = useState(8);
  const [mem, setMem] = useState(34);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCpu((v) => Math.max(3, Math.min(24, Math.round(v + (Math.random() - 0.5) * 4))));
      setMem((v) => Math.max(30, Math.min(44, Math.round(v + (Math.random() - 0.5) * 2))));
    }, 1400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex h-full flex-col justify-between p-4 text-left text-white">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          Mission Center
        </span>
        <span className="font-mono-tech text-[10px] text-white/45">Ctrl + Shift + Esc</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[11px] border border-white/8 bg-white/[0.04] p-3">
          <div className="text-[10.5px] text-white/55">CPU (Quickshell + Hyprland)</div>
          <div className="mt-1 font-mono-tech text-[22px] font-semibold tabular-nums">{cpu}%</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-sky-400 transition-all duration-500" style={{ width: `${cpu * 3}%` }} />
          </div>
        </div>
        <div className="rounded-[11px] border border-white/8 bg-white/[0.04] p-3">
          <div className="text-[10.5px] text-white/55">Memory</div>
          <div className="mt-1 font-mono-tech text-[22px] font-semibold tabular-nums">{mem}%</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${mem}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-1 rounded-[10px] border border-white/8 bg-white/[0.03] p-2.5 font-mono-tech text-[10.5px] text-white/70">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
            bloom-shell.service
          </span>
          <span className="text-emerald-400">active</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Terminal className="h-3 w-3 text-sky-400" />
            PipeWire · NetworkManager · BlueZ
          </span>
          <span className="text-white/50">native</span>
        </div>
      </div>
    </div>
  );
}

/* ─── "what did we break" (Changelog from bloom-dots/CHANGELOG.md) ─── */

export function ChangelogAppContent() {
  return (
    <div className="no-scrollbar h-full space-y-3 overflow-y-auto p-4 text-left text-white">
      {release.releases.map((rel) => (
        <div key={rel.version} className="rounded-[11px] border border-white/8 bg-white/[0.03] p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-semibold">v{rel.version}</span>
            <span className="font-mono-tech text-[10px] text-white/45">{rel.date}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-white/65">{rel.summary}</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[10.5px] text-white/80">
            {rel.sections.flatMap((s) => s.items).slice(0, 4).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ─── "where's my shortcut" (Super+/ Cheatsheet from hypr/desktop.lua) ─── */

export function CheatsheetAppContent() {
  return (
    <div className="no-scrollbar h-full space-y-3 overflow-y-auto p-4 text-left text-white">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Keyboard className="h-3.5 w-3.5 text-white/70" />
          Keybinding Cheatsheet
        </span>
        <span className="font-mono-tech text-[10px] text-white/45">Super + /</span>
      </div>
      {LINUX_SHORTCUTS.map((group) => (
        <div key={group.category}>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
            {group.category}
          </div>
          <div className="space-y-1">
            {group.items.slice(0, 6).map((row) => (
              <div
                key={row.keys}
                className="flex items-center justify-between gap-2 rounded-[7px] bg-white/[0.04] px-2.5 py-1 text-[10.5px]"
              >
                <span className="text-white/80">{row.action}</span>
                <kbd className="shrink-0 rounded border border-white/15 bg-white/8 px-1.5 py-0.5 font-mono-tech text-[9.5px] text-white">
                  {row.keys}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
