import { useState } from "react";
import { Reorder } from "framer-motion";
import {
  Activity,
  Folder,
  Keyboard,
  Music,
  ScrollText,
  Search,
  Settings,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { SANDBOX_APPS, type BarMode, type SandboxAppId } from "../../data/linuxDemoData";
import { keynoteAudio } from "../../lib/keynoteAudio";

export interface LinuxDockProps {
  dockMode: BarMode;
  activeWorkspace: number;
  onSelectWorkspace: (ws: number) => void;
  openApps: SandboxAppId[];
  trayApps: SandboxAppId[];
  focusedApp: SandboxAppId | null;
  onOpenApp: (id: SandboxAppId) => void;
  onCloseApp: (id: SandboxAppId) => void;
  onToggleLauncher: () => void;
  previewAppOverride?: SandboxAppId | null;
  onInteract?: () => void;
}

const DEFAULT_ORDER: SandboxAppId[] = [
  "about",
  "terminal",
  "music",
  "settings",
  "monitor",
  "changelog",
  "cheatsheet",
];

function AppGlyph({ id, accent }: { id: SandboxAppId; accent: string }) {
  switch (id) {
    case "about":
      return <img src="/brand/bloom-128.png" alt="Bloom" className="h-[22px] w-[22px] object-contain" />;
    case "terminal":
      return <Terminal className="h-[18px] w-[18px]" style={{ color: accent }} />;
    case "music":
      return <Music className="h-[18px] w-[18px]" style={{ color: accent }} />;
    case "settings":
      return <Settings className="h-[18px] w-[18px]" style={{ color: accent }} />;
    case "monitor":
      return <Activity className="h-[18px] w-[18px]" style={{ color: accent }} />;
    case "changelog":
      return <ScrollText className="h-[18px] w-[18px]" style={{ color: accent }} />;
    case "cheatsheet":
      return <Keyboard className="h-[18px] w-[18px]" style={{ color: accent }} />;
  }
}

export function LinuxDock({
  dockMode,
  activeWorkspace,
  onSelectWorkspace,
  openApps,
  trayApps,
  focusedApp,
  onOpenApp,
  onCloseApp,
  onToggleLauncher,
  previewAppOverride,
  onInteract,
}: LinuxDockProps) {
  const [order, setOrder] = useState<SandboxAppId[]>(DEFAULT_ORDER);
  const [hoveredApp, setHoveredApp] = useState<SandboxAppId | null>(null);
  const [hoveringDock, setHoveringDock] = useState(false);

  const isPeekHidden = dockMode === "peek" && !hoveringDock && !previewAppOverride;
  const shownPreview = hoveredApp ?? previewAppOverride ?? null;

  return (
    <div
      onMouseEnter={() => setHoveringDock(true)}
      onMouseLeave={() => {
        setHoveringDock(false);
        setHoveredApp(null);
      }}
      className="pointer-events-auto relative z-40 flex flex-col items-center select-none"
      style={{
        transform: isPeekHidden ? "translateY(38px)" : "translateY(0px)",
        transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div
        className="relative flex items-center gap-2 px-3 py-2 text-white"
        style={{
          background: "rgba(5, 6, 8, 0.92)",
          backdropFilter: "blur(22px) saturate(1.4)",
          WebkitBackdropFilter: "blur(22px) saturate(1.4)",
          borderRadius: "18px 18px 0 0",
          border: "1px solid rgba(255, 255, 255, 0.10)",
          borderBottom: "none",
          boxShadow: "0 -10px 34px rgba(0, 0, 0, 0.55)",
        }}
      >
        {/* Concave bottom fillets joining screen edge (matches bloom-dots/docs/screenshots/dock.png) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 -left-[12px] h-[12px] w-[12px]"
          style={{
            background: "rgba(5, 6, 8, 0.92)",
            clipPath: "path('M 12 0 L 12 12 L 0 12 C 6.6 12, 12 6.6, 12 0 Z')",
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 -right-[12px] h-[12px] w-[12px]"
          style={{
            background: "rgba(5, 6, 8, 0.92)",
            clipPath: "path('M 0 0 L 0 12 L 12 12 C 5.4 12, 0 6.6, 0 0 Z')",
          }}
        />

        {/* Hyprland Workspace Segment */}
        <div className="flex items-center gap-1 pr-1" role="group" aria-label="Hyprland Workspaces">
          {[1, 2, 3].map((ws) => {
            const active = activeWorkspace === ws;
            return (
              <button
                key={ws}
                type="button"
                onClick={() => {
                  onInteract?.();
                  onSelectWorkspace(ws);
                  keynoteAudio.playTap(96, 0.11);
                }}
                aria-label={`Workspace ${ws}`}
                className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-[7px] border-0 font-mono-tech text-[11px] font-semibold transition ${
                  active
                    ? "bg-white/22 text-white"
                    : "bg-transparent text-white/45 hover:bg-white/10 hover:text-white/80"
                }`}
              >
                {ws}
              </button>
            );
          })}
        </div>

        <span className="h-5 w-px bg-white/12" aria-hidden="true" />

        {/* Dock Extras: Launcher, Files, Trash */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onInteract?.();
              onToggleLauncher();
              keynoteAudio.playTap(106, 0.12);
            }}
            title="Unified Search (Super+Space)"
            aria-label="Open Unified Search"
            className="flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.08] text-white/85 transition hover:-translate-y-0.5 hover:bg-white/[0.15]"
          >
            <Search className="h-4 w-4" />
          </button>
          <span
            title="Files · ~/Projects/bloom-dots"
            className="hidden h-[32px] w-[32px] items-center justify-center rounded-[10px] border border-white/8 bg-sky-500/18 text-sky-400 sm:flex"
          >
            <Folder className="h-4 w-4 fill-sky-400/25" />
          </span>
          <span
            title="Trash · Empty"
            className="hidden h-[32px] w-[32px] items-center justify-center rounded-[10px] border border-white/8 bg-white/[0.06] text-white/55 sm:flex"
          >
            <Trash2 className="h-4 w-4" />
          </span>
        </div>

        <span className="h-5 w-px bg-white/12" aria-hidden="true" />

        {/* Reorderable Pinned & Running Apps (Windows Dock Reorder + Linux Tray Pairing) */}
        <Reorder.Group
          axis="x"
          values={order}
          onReorder={setOrder}
          className="m-0 flex list-none items-center gap-1.5 p-0"
        >
          {order.map((id) => {
            const meta = SANDBOX_APPS.find((a) => a.id === id);
            if (!meta) return null;
            const isOpen = openApps.includes(id);
            const isTrayOnly = !isOpen && trayApps.includes(id);
            const isFocused = focusedApp === id;
            const showPreview = shownPreview === id && (isOpen || isTrayOnly || previewAppOverride === id);

            return (
              <Reorder.Item
                key={id}
                value={id}
                onMouseEnter={() => setHoveredApp(id)}
                className="relative flex flex-col items-center"
              >
                {/* Live Window Hover Preview Card (matches bloom-dots/docs/screenshots/dock.png) */}
                {showPreview && (
                  <div
                    className="absolute bottom-[46px] left-1/2 z-50 w-[166px] -translate-x-1/2 overflow-hidden rounded-[12px] border border-white/14 bg-[#0a0b0f]/95 p-2 text-left shadow-2xl backdrop-blur-xl"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenApp(id);
                    }}
                  >
                    <div className="flex h-[74px] flex-col justify-between rounded-[7px] border border-white/8 bg-[#050608] p-2">
                      {id === "terminal" ? (
                        <div className="flex items-center gap-2">
                          <img
                            src="/brand/bloom-128.png"
                            alt=""
                            className="h-7 w-7 shrink-0 object-contain"
                          />
                          <div className="font-mono-tech text-[7.5px] leading-tight text-white/75">
                            <div className="text-sky-400">Arch Linux</div>
                            <div>Hyprland · Bloom</div>
                            <div className="text-emerald-400">v1.2.0</div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex h-full items-center justify-center gap-2 text-white/75">
                          <AppGlyph id={id} accent={meta.accent} />
                          <span className="truncate text-[10px] font-medium">
                            {meta.dockLabel}
                          </span>
                        </div>
                      )}
                      <div className="h-[3px] w-12 rounded-full bg-white/15" />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                      <span className="truncate text-[10px] font-medium text-white/90">
                        {meta.windowTitle}
                      </span>
                      {isOpen && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCloseApp(id);
                          }}
                          aria-label={`Close ${meta.dockLabel}`}
                          className="flex h-4 w-4 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-white/50 hover:bg-white/10 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onInteract?.();
                    onOpenApp(id);
                    keynoteAudio.playTap(102, 0.12);
                  }}
                  title={`${meta.dockLabel} — ${meta.windowTitle}`}
                  aria-label={`Open ${meta.dockLabel}`}
                  className={`flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[10px] border transition hover:-translate-y-0.5 ${
                    isFocused
                      ? "border-white/30 bg-white/[0.16]"
                      : "border-white/10 bg-white/[0.07] hover:bg-white/[0.13]"
                  }`}
                >
                  <AppGlyph id={id} accent={meta.accent} />
                </button>

                {/* Active white dot OR tray-paired gray dot (bloom-dots v1.1.0+) */}
                {(isOpen || isTrayOnly) && (
                  <span
                    className={`mt-[3px] h-[3.5px] w-[3.5px] rounded-full ${
                      isOpen ? "bg-white" : "bg-white/40"
                    }`}
                  />
                )}
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      </div>
    </div>
  );
}
