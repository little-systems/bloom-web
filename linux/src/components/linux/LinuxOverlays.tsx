import { useMemo, useState } from "react";
import {
  Bell,
  Lock,
  LogOut,
  Power,
  RotateCw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  LAUNCHER_PREFIXES,
  SANDBOX_APPS,
  type DemoNotification,
  type SandboxAppId,
} from "../../data/linuxDemoData";
import { keynoteAudio } from "../../lib/keynoteAudio";

/* ─── Unified Prefix Search Launcher (matches bloom-dots/docs/screenshots/launcher.png) ─── */

interface LauncherResult {
  id: string;
  title: string;
  sub: string;
  appId?: SandboxAppId;
}

export function LinuxLauncherOverlay({
  open,
  initialQuery = "",
  onClose,
  onLaunchApp,
}: {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
  onLaunchApp: (id: SandboxAppId) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [activeQueryOverride, setActiveQueryOverride] = useState(initialQuery);

  // Sync external choreographed initialQuery when it changes
  if (initialQuery !== activeQueryOverride) {
    setActiveQueryOverride(initialQuery);
    setQuery(initialQuery);
  }

  const trimmed = query.trim();

  const results = useMemo<LauncherResult[]>(() => {
    if (trimmed.startsWith("=")) {
      const expr = trimmed.slice(1).trim() || "2940 / 2";
      const safe = /^[\d\s+\-*/().]+$/.test(expr);
      let ans = "1470";
      if (safe) {
        try {
          const val = Function(`"use strict"; return (${expr});`)();
          if (typeof val === "number" && Number.isFinite(val)) ans = String(Number(val.toFixed(4)));
        } catch {
          ans = "…";
        }
      }
      return [{ id: "calc", title: `${expr} = ${ans}`, sub: "Calculator · Press Enter to copy" }];
    }
    if (trimmed.startsWith(";")) {
      return [
        { id: "c1", title: "git clone https://github.com/little-systems/bloom-dots", sub: "Clipboard · 2m ago" },
        { id: "c2", title: "~/.local/share/bloom/bin/bloom install --dry-run", sub: "Clipboard · 9m ago" },
        { id: "c3", title: "CI=true tests/run-all.sh", sub: "Clipboard · 18m ago" },
      ];
    }
    if (trimmed.startsWith(":")) {
      return [
        { id: "e1", title: "🌸  blossom / bloom", sub: "Twemoji · Vector color emoji" },
        { id: "e2", title: "🐧  penguin / arch", sub: "Twemoji · Vector color emoji" },
        { id: "e3", title: "⚡  zap / hyprland", sub: "Twemoji · Vector color emoji" },
      ];
    }
    if (trimmed.startsWith("@")) {
      return [
        {
          id: "ai1",
          title: "How does Float All preserve Spotify across Hyprland reloads?",
          sub: "AI Chat (BYO key in keyring) · hypr/float-all.lua tracks window class & tray state.",
        },
      ];
    }
    const q = trimmed.replace(/^>/, "").toLowerCase();
    return SANDBOX_APPS.filter(
      (a) =>
        !q ||
        a.dockLabel.toLowerCase().includes(q) ||
        a.windowTitle.toLowerCase().includes(q),
    ).map((a) => ({
      id: a.id,
      appId: a.id,
      title: a.dockLabel,
      sub: `${a.windowTitle} · Workspace ${a.workspace}`,
    }));
  }, [trimmed]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-[68px] backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] overflow-hidden rounded-[18px] border border-white/14 bg-[#07080b]/96 p-3 text-white shadow-[0_28px_80px_rgba(0,0,0,0.8)] animate-[bloomPanelEnter_180ms_cubic-bezier(0.22,1,0.36,1)]"
      >
        <div className="flex items-center gap-2.5 rounded-[11px] border border-white/10 bg-white/[0.06] px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-white/50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anything, or ; : = > ? ! @ for more"
            className="w-full border-0 bg-transparent text-[13px] text-white placeholder-white/40 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close launcher"
            className="cursor-pointer border-0 bg-transparent p-0 text-white/40 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Prefix Switch Chips */}
        <div className="mt-2 flex flex-wrap gap-1">
          {LAUNCHER_PREFIXES.map((p) => {
            const active =
              p.prefix === ""
                ? !/^[;:=@>]/.test(trimmed)
                : trimmed.startsWith(p.prefix);
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setQuery(p.prefix ? `${p.prefix} ` : "");
                  keynoteAudio.playTap(100, 0.1);
                }}
                className={`cursor-pointer rounded-full border-0 px-2.5 py-0.5 text-[10.5px] font-medium transition ${
                  active
                    ? "bg-white text-black"
                    : "bg-white/[0.06] text-white/60 hover:bg-white/[0.12] hover:text-white"
                }`}
              >
                {p.prefix ? `${p.prefix} ${p.label}` : p.label}
              </button>
            );
          })}
        </div>

        {/* Results */}
        <div className="mt-2.5 flex flex-col gap-1">
          {results.slice(0, 5).map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                if ("appId" in r && r.appId) {
                  onLaunchApp(r.appId);
                }
                keynoteAudio.playTap(106, 0.12);
                onClose();
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-[10px] border px-3 py-2 text-left transition ${
                i === 0
                  ? "border-sky-400/35 bg-sky-500/18 text-white"
                  : "border-transparent bg-transparent text-white/85 hover:bg-white/[0.06]"
              }`}
            >
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-medium">{r.title}</div>
                <div className="truncate text-[10.5px] text-white/50">{r.sub}</div>
              </div>
              {trimmed.startsWith("@") && <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-300" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Top-Right Notification Card Stack (bloom-dots/docs/ui-parity.md) ─── */

export function LinuxNotificationStack({
  items,
  expanded,
  onToggleExpand,
  onClearAll,
  onDismiss,
}: {
  items: DemoNotification[];
  expanded: boolean;
  onToggleExpand: () => void;
  onClearAll: () => void;
  onDismiss: (id: string) => void;
}) {
  if (items.length === 0) return null;
  const visible = expanded ? items.slice(0, 2) : items.slice(0, 1);

  return (
    <div className="pointer-events-auto absolute top-11 right-3.5 z-40 flex w-[274px] flex-col gap-2 text-left">
      {visible.map((n, idx) => (
        <div
          key={n.id}
          className="rounded-[14px] border border-white/12 bg-[#08090c]/92 p-2.5 text-white shadow-2xl backdrop-blur-xl animate-[bloomPanelEnter_200ms_ease-out]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span
                className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-black"
                style={{ backgroundColor: n.accent }}
              >
                <Bell className="h-2.5 w-2.5" />
              </span>
              <span className="text-[10.5px] font-semibold text-white/85">{n.app}</span>
              <span className="text-[10px] text-white/40">· {n.time}</span>
            </div>
            <div className="flex items-center gap-1">
              {idx === 0 && items.length > 1 && (
                <button
                  type="button"
                  onClick={onToggleExpand}
                  className="cursor-pointer rounded-full border-0 bg-white/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-white/80 hover:bg-white/20"
                >
                  {expanded ? "Collapse" : `+${items.length - 1}`}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDismiss(n.id)}
                aria-label="Dismiss notification"
                className="cursor-pointer border-0 bg-transparent p-0 text-white/40 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="mt-1 text-[11.5px] font-semibold leading-snug text-white">{n.title}</div>
          <div className="mt-0.5 text-[10.5px] leading-snug text-white/62">{n.body}</div>
        </div>
      ))}

      {expanded && items.length > 1 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClearAll}
            title="Clear all notifications"
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-[#08090c]/90 px-3 text-[10.5px] text-white/75 shadow-lg backdrop-blur-xl hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Edge-Aligned Volume / Brightness OSD Rail ─── */

export function LinuxEdgeOsd({
  kind,
  value,
}: {
  kind: "volume" | "brightness" | null;
  value: number;
}) {
  if (!kind) return null;
  const pct = Math.round(value * 100);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute top-1/2 left-3.5 z-40 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full border border-white/14 bg-[#07080b]/92 px-2.5 py-3 text-white shadow-2xl backdrop-blur-xl animate-[bloomPanelEnter_160ms_ease-out]"
    >
      {kind === "volume" ? (
        <Volume2 className="h-3.5 w-3.5 text-white/85" />
      ) : (
        <Sun className="h-3.5 w-3.5 text-white/85" />
      )}
      <div className="relative h-[88px] w-[5px] overflow-hidden rounded-full bg-white/16">
        <div
          className="absolute inset-x-0 bottom-0 rounded-full bg-white transition-all duration-150"
          style={{ height: `${pct}%` }}
        />
      </div>
      <span className="font-mono-tech text-[9.5px] font-semibold tabular-nums text-white/75">
        {pct}
      </span>
    </div>
  );
}

/* ─── Alt + Tab / 3-Finger Live Preview Switcher Card (v1.2.0 Flagship) ─── */

export function LinuxAltTabOverlay({
  open,
  selectedId,
  onSelect,
  onClose,
}: {
  open: boolean;
  selectedId: SandboxAppId;
  onSelect: (id: SandboxAppId) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  const cards = SANDBOX_APPS.slice(0, 4);

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center rounded-[20px] border border-white/14 bg-[#07080b]/94 p-3.5 text-white shadow-[0_28px_80px_rgba(0,0,0,0.8)] backdrop-blur-2xl animate-[bloomPanelEnter_180ms_cubic-bezier(0.22,1,0.36,1)]"
      >
        <div className="mb-2 flex w-full items-center justify-between px-1 text-[10.5px] text-white/55">
          <span>Alt + Tab · 3-Finger Swipe</span>
          <span className="font-mono-tech">MRU Live Previews</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {cards.map((app) => {
            const active = app.id === selectedId;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  onSelect(app.id);
                  keynoteAudio.playTap(104, 0.12);
                }}
                className={`flex w-[124px] cursor-pointer flex-col gap-1.5 rounded-[12px] border p-2 text-left transition ${
                  active
                    ? "border-white/55 bg-white/[0.14]"
                    : "border-white/10 bg-white/[0.04] hover:bg-white/[0.09]"
                }`}
              >
                <div className="flex h-[56px] w-full items-center justify-center rounded-[7px] border border-white/8 bg-[#050608] font-mono-tech text-[10px] text-white/65">
                  {app.id === "terminal" ? (
                    <span className="text-sky-300">fastfetch</span>
                  ) : (
                    <span>{app.dockLabel}</span>
                  )}
                </div>
                <div className="truncate text-[10.5px] font-semibold text-white">
                  {app.windowTitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─── Lock Screen & 2-Row Session Menu ─── */

export function LinuxLockOverlay({
  open,
  wallpaper,
  onUnlock,
}: {
  open: boolean;
  wallpaper: string;
  onUnlock: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="absolute inset-0 z-50 flex flex-col items-center justify-between bg-black/55 px-6 py-10 text-white backdrop-blur-xl animate-[bloomPanelEnter_240ms_ease-out]"
      style={{
        backgroundImage: `linear-gradient(rgba(0,0,0,0.48), rgba(0,0,0,0.62)), url(${wallpaper})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="text-center">
        <div className="text-[12px] font-medium text-white/70">Wednesday, December 9</div>
        <div className="mt-1 text-[58px] font-medium leading-none tracking-[-0.04em] tabular-nums">
          03:38
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60 backdrop-blur-md">
          <img src="/brand/bloom-128.png" alt="Bloom" className="h-7 w-7 object-contain" />
        </div>
        <div className="text-[13px] font-medium text-white/90">dhanush · Hyprland</div>
        <button
          type="button"
          onClick={() => {
            keynoteAudio.playTap(112, 0.14);
            onUnlock();
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white px-5 py-1.5 text-[12px] font-semibold text-black transition hover:opacity-90"
        >
          <Lock className="h-3.5 w-3.5" />
          Unlock Session
        </button>
      </div>

      <div className="text-[10.5px] text-white/50">
        Rounded screen corners stay active while locked · SDDM follows desktop theme
      </div>
    </div>
  );
}

export function LinuxSessionOverlay({
  open,
  onClose,
  onLock,
}: {
  open: boolean;
  onClose: () => void;
  onLock: () => void;
}) {
  if (!open) return null;
  const tiles = [
    { label: "Lock", note: "Keep apps running", icon: Lock, action: onLock },
    { label: "Log Out", note: "End Hyprland session", icon: LogOut, action: onClose },
    { label: "Reboot", note: "Restart Arch Linux", icon: RotateCw, action: onClose },
    { label: "Shut Down", note: "Power off machine", icon: Power, action: onClose },
  ];

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] rounded-[20px] border border-white/14 bg-[#07080b]/95 p-4 text-white shadow-2xl animate-[bloomPanelEnter_200ms_ease-out]"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[12.5px] font-semibold">Session &amp; Power</span>
          <span className="font-mono-tech text-[10px] text-white/45">Ctrl + Alt + Del</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {tiles.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => {
                keynoteAudio.playTap(98, 0.12);
                t.action();
              }}
              className="flex cursor-pointer items-center gap-3 rounded-[13px] border border-white/10 bg-white/[0.06] px-3.5 py-3 text-left text-white transition hover:bg-white/[0.12]"
            >
              <t.icon className="h-4 w-4 shrink-0 text-white/80" />
              <div>
                <div className="text-[12px] font-semibold leading-tight">{t.label}</div>
                <div className="mt-0.5 text-[10px] text-white/50">{t.note}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-3 border-t border-white/8 pt-2.5 text-center text-[10.5px] text-white/45">
          Reboot to Firmware Setup · Active pacman/download safety check built in
        </div>
      </div>
    </div>
  );
}
