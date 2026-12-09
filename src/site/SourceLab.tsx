import { useMemo, type ReactNode } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { HyprlandDesktop, type DesktopCommandId, type DesktopState } from "../components/linux/HyprlandDesktop";
import type { LinuxThemeMode, SandboxAppId } from "../data/linuxDemoData";
import release from "../data/release.json";
import { CopyButton } from "./SiteChrome";

type Lang = "lua" | "qml" | "conf" | "service" | "sh";

export interface SourceControl {
  label: string;
  command: DesktopCommandId;
  key?: "theme" | "dockMode" | "notchMode" | "floating";
  value?: string | boolean;
}

export interface SourceFile {
  id: string;
  group: string;
  name: string;
  path: string;
  lang: Lang;
  from: number;
  lines: string[];
  hl: number[];
  caption: ReactNode;
  changes: string;
  command: DesktopCommandId;
  camera: { zoom: number; focusX: number; focusY: number; anchorX?: number; anchorY?: number };
  controls: SourceControl[];
  apps: SandboxAppId[];
}

/* Excerpts are copied from the checkout, with their real line numbers. */

export const SOURCE_FILES: SourceFile[] = [
  {
    id: "desktop",
    group: "hypr",
    name: "desktop.lua",
    path: "hypr/desktop.lua",
    lang: "lua",
    from: 164,
    hl: [166, 168, 171, 172, 207, 214],
    command: "windows",
    camera: { zoom: 1.02, focusX: 0.5, focusY: 0.46 },
    apps: ["terminal", "music"],
    changes: "Keybinds, monitors, cursor and start-up. Hyprland loads it first; custom keybinds win.",
    caption: (
      <>
        The whole desktop in one file: input, monitors, start-up commands and every Super binding.
        The cheatsheet is generated from these descriptions.
      </>
    ),
    lines: [
      '-- Shell',
      '-- The cheatsheet shows one row per description, from the first bind with it.',
      'hl.bind("SUPER + Space", ipc("launcher toggle"), { description = "Bloom: Launcher (or tap Super)" })',
      'hl.bind("SUPER + SUPER_L", ipc("launcher toggle"), { release = true, description = "Bloom: Launcher (or tap Super)" })',
      'hl.bind("SUPER + Slash", ipc("cheatsheet toggle"), { description = "Bloom: Cheatsheet" })',
      'hl.bind("SUPER + Tab", ipc("overview toggle"), { description = "Bloom: Overview" })',
      'hl.bind("SUPER + N", ipc("notch openPanel command-center"), { description = "Bloom: Command Center" })',
      'hl.bind("SUPER + M", ipc("notch openMusic"), { description = "Bloom: Music" })',
      'hl.bind("SUPER + V", ipc("launcher mode \';\'"), { description = "Bloom: Clipboard history" })',
      'hl.bind("SUPER + Period", ipc("launcher mode \':\'"), { description = "Bloom: Emoji" })',
      'hl.bind("SUPER + W", ipc("wallpaper toggle"), { description = "Bloom: Wallpaper picker" })',
      'hl.bind("SUPER + I", hl.dsp.exec_cmd(bloom .. " settings"), { description = "Bloom: Settings" })',
      'hl.bind("SUPER + K", ipc("osk toggle"), { description = "Bloom: On-screen keyboard" })',
      'hl.bind("SUPER + G", ipc("overlay toggle"), { description = "Bloom: Widget overlay" })',
      'hl.bind("SUPER + L", ipc("lock lock"), { description = "Bloom: Lock" })',
      'hl.bind("CTRL + ALT + Delete", ipc("session toggle"), { description = "Bloom: Session menu" })',
      'hl.bind("CTRL + SHIFT + Escape", ipc("taskmanager open"), { description = "Bloom: Task manager" })',
      '',
      '-- Windows',
      'hl.bind("SUPER + Q", hl.dsp.window.close(), { description = "Windows: Close" })',
      'hl.bind("SUPER + F", hl.dsp.window.fullscreen({ mode = "fullscreen", action = "toggle" }), { description = "Windows: Fullscreen" })',
    ],
    controls: [
      { label: "Tile", command: "windows", key: "floating", value: false },
      { label: "Float all", command: "float-on", key: "floating", value: true },
    ],
  },
  {
    id: "float-all",
    group: "hypr",
    name: "float-all.lua",
    path: "hypr/float-all.lua",
    lang: "lua",
    from: 101,
    hl: [105, 106, 108, 111, 114],
    command: "float-on",
    camera: { zoom: 1.06, focusX: 0.5, focusY: 0.42 },
    apps: ["terminal", "music", "about"],
    changes: "Super + Alt + Space. Floats every window on every workspace, or tiles back the ones it floated.",
    caption: (
      <>
        A floated window opens where its app last was, or at 1280 × 800 in the middle. Windows that
        land on the same spot are nudged apart. The mode survives a Hyprland reload.
      </>
    ),
    lines: [
      '    -- Floats the window. `nudges` counts the windows already put on each spot',
      '    -- of its workspace, so one landing on a taken spot is nudged off it.',
      '    local function float(window, nudges)',
      '        hl.dispatch(hl.dsp.window.float({ action = "enable", window = window }))',
      '        floated[window.address] = tostring(window.pid)',
      '        local name = class(window)',
      '        local saved = name and sizes.get(name) or DEFAULT',
      '        local width, height = fit(saved, window.monitor)',
      '        hl.dispatch(hl.dsp.window.resize({ x = width, y = height, relative = false, window = window }))',
      '        local spot = "centre"',
      '        if inside(saved.x, saved.y, width, height, window.monitor) then',
      '            spot = saved.x .. "," .. saved.y',
      '            hl.dispatch(hl.dsp.window.move({ x = saved.x, y = saved.y, relative = false, window = window }))',
      '        else',
      '            hl.dispatch(hl.dsp.window.center({ window = window }))',
      '        end',
      '        local nudge = nudges and nudges[spot] or 0',
      '        if nudges then nudges[spot] = nudge + 1 end',
      '        if nudge > 0 then',
      '            hl.dispatch(hl.dsp.window.move({ x = nudge * NUDGE, y = nudge * NUDGE, relative = true, window = window }))',
      '        end',
      '    end',
    ],
    controls: [
      { label: "Float all", command: "float-on", key: "floating", value: true },
      { label: "Tile back", command: "float-off", key: "floating", value: false },
    ],
  },
  {
    id: "shell",
    group: "shell",
    name: "shell.qml",
    path: "shell/shell.qml",
    lang: "qml",
    from: 7,
    hl: [9, 10, 19, 30, 31],
    command: "island-music",
    camera: { zoom: 2.5, focusX: 0.5, focusY: 0.05 },
    apps: [],
    changes: "The Quickshell root. Every surface is a module; the island, dock and overlays load here.",
    caption: (
      <>
        One Quickshell process draws the island, the dock, the launcher, the lock screen and the
        cheatsheet. Importing a module&apos;s directory is what lets a window use the files beside it.
      </>
    ),
    lines: [
      "// Importing a module's directory is what makes Quickshell index its QML",
      '// types, so a window loaded by URL can use the files beside it.',
      'import "modules/notch"',
      'import "modules/dock"',
      'import "modules/osd"',
      'import "modules/launcher"',
      'import "modules/session"',
      'import "modules/overview"',
      'import "modules/switcher"',
      'import "modules/grab"',
      'import "modules/polkit"',
      'import "modules/lock"',
      'import "modules/cheatsheet"',
      'import "modules/wallpaper"',
      'import "modules/osk"',
      'import "modules/overlay"',
      'import "modules/onboarding"',
      'import "common/render"',
      'import "common/i18n"',
      "import \"common/motion.js\" as Motion",
      "",
      "// Bloom shell root: loads the core services, the surfaces enabled in",
      "// bloom-enabled-modules, and the IPC interface used by `bloom ipc` and keybinds.",
      "ShellRoot {",
      "\tid: shell",
    ],
    controls: [
      { label: "Fixed", command: "notch-fixed", key: "notchMode", value: "fixed" },
      { label: "Smart", command: "notch-smart", key: "notchMode", value: "smart" },
      { label: "Peek", command: "notch-peek", key: "notchMode", value: "peek" },
    ],
  },
  {
    id: "kitty",
    group: "kitty",
    name: "bloom.conf",
    path: "kitty/bloom.conf",
    lang: "conf",
    from: 1,
    hl: [13, 14, 15, 16],
    command: "theme-dark",
    camera: { zoom: 1.02, focusX: 0.5, focusY: 0.48 },
    apps: ["terminal"],
    changes: "The terminal palette in every theme mode. Your own kitty lines come after and win.",
    caption: (
      <>
        One blurred palette, translucent so Hyprland&apos;s blur shows through. The shell writes only
        the cursor and selection accent; these colours are the ones this site uses too.
      </>
    ),
    lines: [
      "# Bloom's kitty settings. kitty.conf includes this first and Bloom's accent",
      "# (bloom-theme.conf) next, so anything you set there wins. Updated by bloom update.",
      "",
      "font_family      JetBrainsMono Nerd Font",
      "font_size        11.0",
      "window_padding_width 8",
      "cursor_shape     beam",
      "cursor_trail     1",
      "confirm_os_window_close 0",
      "enable_audio_bell no",
      "# Translucent so Hyprland's blur shows through; the same palette in every",
      "# Bloom theme mode. Bloom's theme sets only the cursor and selection (its accent).",
      "background_opacity 0.65",
      "dynamic_background_opacity yes",
      "foreground #e6e7eb",
      "background #111216",
      "color0  #1c1d22",
      "color8  #5c5f6a",
      "color1  #ff6b6b",
      "color9  #ff8787",
      "color2  #5fd38d",
      "color10 #7ee2a8",
      "color3  #f7c35f",
      "color11 #ffd682",
      "color4  #5aa9ff",
      "color12 #80bdff",
    ],
    controls: [
      { label: "Dark", command: "theme-dark", key: "theme", value: "dark" },
      { label: "Light", command: "theme-light", key: "theme", value: "light" },
      { label: "Adaptive", command: "theme-adaptive", key: "theme", value: "adaptive" },
    ],
  },
  {
    id: "service",
    group: "systemd",
    name: "bloom-shell.service",
    path: "systemd/bloom-shell.service",
    lang: "service",
    from: 1,
    hl: [6, 18, 19, 20],
    command: "idle",
    camera: { zoom: 2.1, focusX: 0.5, focusY: 0.08 },
    apps: [],
    changes: "The shell is a user service. It runs only inside a live Hyprland session.",
    caption: (
      <>
        A skipped condition is not a crash. The unit waits for the next login instead of
        restart-looping, and a real failure still gets its retries.
      </>
    ),
    lines: [
      "[Unit]",
      "Description=Bloom shell (Quickshell)",
      "Documentation=https://github.com/little-systems/bloom-dots",
      "# Stops with the session where graphical-session.target is used (e.g. uwsm).",
      "# On a plain Hyprland session the shell is started by Hyprland (phase 8).",
      "PartOf=graphical-session.target",
      "After=graphical-session.target",
      "StartLimitIntervalSec=60",
      "StartLimitBurst=5",
      "OnFailure=bloom-shell-failed.service",
      "",
      "[Service]",
      "Type=simple",
      "# Bloom runs only in a live Hyprland session: not under another desktop that",
      "# also uses graphical-session.target, and not with a dead Hyprland's leftover",
      "# environment. A skipped condition is not a crash: preserve retries for real",
      "# failures and wait for the next login.",
      'ExecCondition=/bin/sh -c \'case "$$WAYLAND_DISPLAY" in "") exit 1;; /*) test -S "$$WAYLAND_DISPLAY";; *) test -S "%t/$$WAYLAND_DISPLAY";; esac || exit 1; case "$$HYPRLAND_INSTANCE_SIGNATURE" in "" | */* | .*) exit 1;; esac; test -S "%t/hypr/$$HYPRLAND_INSTANCE_SIGNATURE/.socket.sock"\'',
      "ExecStart=/usr/bin/qs --no-color -c bloom",
      "Restart=on-failure",
      "RestartSec=1",
      "",
      "[Install]",
      "WantedBy=graphical-session.target",
    ],
    controls: [],
  },
  {
    id: "cli",
    group: "bin",
    name: "bloom",
    path: "bin/bloom",
    lang: "sh",
    from: 16,
    hl: [21, 26, 27, 28, 29],
    command: "terminal",
    camera: { zoom: 1.02, focusX: 0.5, focusY: 0.5 },
    apps: ["terminal"],
    changes: "The CLI that installs, updates, diagnoses and records. One binary, no daemon.",
    caption: (
      <>
        Install, update, roll back, inspect an interrupted run. Every path goes through the same
        recorded operation, so <b>bloom uninstall</b> can put the machine back.
      </>
    ),
    lines: [
      "Usage: bloom <command> [args]",
      "",
      "  ipc <target> <function> [args...]  Call a shell IPC function; fails if the shell isn't running",
      "  doctor [--json]                    Read-only health report (exit 0 healthy, 1 degraded, 2 failed)",
      "  support [--preview] [--output FILE] Write a private, redacted support bundle (never uploaded)",
      "  settings                           Open Bloom Settings",
      "  agents status|connect|disconnect [claude|codex|opencode]  Agent live activities in the Island (JSON)",
      "  agent-hook <agent>                 Run by connected agents for each event (always prints {})",
      "  install [--dry-run] [--yes] [--user NAME] [--no-deps] [--restart]  Install Bloom (as root inside arch-chroot too)",
      "  update [--rollback] [--no-deps]      Update a clean checkout or restore the previous revision",
      "  uninstall [--remove-deps]           Restore files recorded by the installer",
      "  recover [--resume|--restore-originals] Inspect or recover an interrupted lifecycle operation",
      "  dev install                        Link this checkout into ~/.config (shell config + systemd units)",
    ],
    controls: [
      { label: "bloom doctor", command: "terminal" },
      { label: "Island", command: "island-command" },
    ],
  },
];

/* --------------------------------------------------------------- syntax */

const KEYWORDS: Record<Lang, string[]> = {
  lua: ["local", "function", "end", "if", "then", "else", "return", "for", "in", "do", "nil", "true", "false"],
  qml: ["import", "property", "id", "function", "ShellRoot", "Connections", "Binding", "pragma", "Env"],
  conf: [],
  service: [],
  sh: ["Usage", "case", "esac", "if", "then", "fi", "for", "do", "done", "local", "exit"],
};

function highlight(line: string, lang: Lang): ReactNode {
  const commentPrefix = lang === "lua" ? "--" : lang === "qml" ? "//" : "#";
  const trimmed = line.trimStart();
  if (trimmed.startsWith(commentPrefix)) {
    return <span className="tok-com">{line}</span>;
  }
  if (lang === "service" && /^\s*\[.+\]\s*$/.test(line)) {
    return <span className="tok-key">{line}</span>;
  }
  if (lang === "conf") {
    return (
      <>
        <span className="tok-prop">{line.split(/\s+/)[0]}</span>
        {line.slice(line.split(/\s+/)[0].length)}
      </>
    );
  }

  let code = line;
  let comment = "";
  if (lang === "lua") {
    const at = line.indexOf(" -- ");
    if (at >= 0) {
      code = line.slice(0, at);
      comment = line.slice(at);
    }
  }

  const words = KEYWORDS[lang];
  const pattern = new RegExp(
    `("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'${words.length ? `|\\b(?:${words.join("|")})\\b` : ""})`,
    "g",
  );
  const parts = code.split(pattern).filter((part) => part !== undefined && part !== "");
  const nodes = parts.map((part, index) => {
    if (/^["']/.test(part)) {
      return (
        <span className="tok-str" key={index}>
          {part}
        </span>
      );
    }
    if (words.includes(part)) {
      return (
        <span className="tok-key" key={index}>
          {part}
        </span>
      );
    }
    if (/^\d+$/.test(part)) {
      return (
        <span className="tok-num" key={index}>
          {part}
        </span>
      );
    }
    return <span key={index}>{part}</span>;
  });

  if (!comment) return nodes;
  return (
    <>
      {nodes}
      <span className="tok-com">{comment}</span>
    </>
  );
}

/* ------------------------------------------------------------------ lab */

export function SourceLab({
  activeId,
  onSelect,
  command,
  onCommand,
  state,
  onState,
}: {
  activeId: string;
  onSelect: (id: string) => void;
  command: { id: DesktopCommandId; n: number } | null;
  onCommand: (id: DesktopCommandId) => void;
  state: DesktopState | null;
  onState: (state: DesktopState) => void;
}) {
  const active = SOURCE_FILES.find((file) => file.id === activeId) ?? SOURCE_FILES[0];
  const groups = useMemo(() => {
    const map = new Map<string, SourceFile[]>();
    SOURCE_FILES.forEach((file) => {
      const list = map.get(file.group) ?? [];
      list.push(file);
      map.set(file.group, list);
    });
    return [...map.entries()];
  }, []);

  const isOn = (control: SourceControl) => {
    if (!state || !control.key) return false;
    if (control.key === "floating") return state.floating === control.value;
    if (control.key === "theme") return state.theme === (control.value as LinuxThemeMode);
    if (control.key === "dockMode") return state.dockMode === control.value;
    if (control.key === "notchMode") return state.notchMode === control.value;
    return false;
  };

  return (
    <div className="bl-lab">
      <aside className="bl-tree" aria-label="Bloom dotfiles">
        <div className="bl-tree-head">
          <span>~/.local/share/bloom</span>
          <span className="dot" aria-hidden="true" />
        </div>
        {groups.map(([group, files]) => (
          <div className="bl-tree-group" key={group}>
            <div className="bl-tree-dir">
              <span className="glyph">▾</span>
              {group}/
            </div>
            {files.map((file) => (
              <button
                key={file.id}
                type="button"
                className="bl-tree-file"
                aria-current={file.id === active.id ? "true" : "false"}
                onClick={() => onSelect(file.id)}
              >
                <span>{file.name}</span>
                <span className="ext">{file.lang}</span>
              </button>
            ))}
          </div>
        ))}
        <div className="bl-tree-foot">
          <span>read-only preview</span>
          <span>{SOURCE_FILES.length} files</span>
        </div>
      </aside>

      <div className="bl-code">
        <div className="bl-code-bar">
          <span className="bl-code-path">
            <span className="dim">bloom /</span> <b>{active.path}</b>
          </span>
          <span className="bl-code-lines">
            {active.from}–{active.from + active.lines.length - 1}
          </span>
          <CopyButton value={active.lines.join("\n")} label="copy" />
        </div>
        <pre aria-label={`${active.path} excerpt`} tabIndex={0}>
          {active.lines.map((line, index) => {
            const number = active.from + index;
            const marked = active.hl.includes(number);
            return (
              <span className="bl-code-line" key={index} data-hl={marked ? "true" : "false"}>
                <span className="ln">{number}</span>
                <span className="src">{line ? highlight(line, active.lang) : " "}</span>
              </span>
            );
          })}
        </pre>
        <div className="bl-code-foot">
          <p>{active.caption}</p>
          <a
            className="bl-code-open"
            href={`${release.repoUrl}/blob/main/${active.path}`}
            target="_blank"
            rel="noreferrer noopener"
          >
            open on github <ArrowUpRight size={12} strokeWidth={2} />
          </a>
        </div>
      </div>

      <div className="bl-lab-side">
        <div className="bl-preview">
          <div className="bl-preview-bar">
            <span>
              <i aria-hidden="true" /> live preview
            </span>
            <span className="bl-preview-tag">stage</span>
          </div>
          <div className="bl-preview-stage">
            <HyprlandDesktop
              mode="stage"
              actId="intro"
              localT={0}
              cameraScale={1}
              cameraYPercent={0}
              initialApps={["terminal"]}
              zoom={active.camera.zoom}
              focusX={active.camera.focusX}
              focusY={active.camera.focusY}
              anchorX={active.camera.anchorX}
              anchorY={active.camera.anchorY}
              command={command}
              onState={onState}
            />
          </div>
          <div className="bl-preview-foot">
            <span>{active.changes}</span>
          </div>
        </div>

        <div className="bl-lab-controls">
          <span className="bl-lab-controls-label">Try it</span>
          <div className="bl-seg">
            {active.controls.length === 0 && <span className="bl-lab-static">no controls — it runs</span>}
            {active.controls.map((control) => (
              <button
                key={control.command}
                type="button"
                data-on={isOn(control) ? "true" : "false"}
                onClick={() => onCommand(control.command)}
              >
                {isOn(control) && <Check size={11} strokeWidth={2.4} />}
                {control.label}
              </button>
            ))}
          </div>
          <p className="bl-lab-hint">
            The preview is the running session, not a video. Every control is the same command the
            keybind sends.
          </p>
        </div>
      </div>
    </div>
  );
}
