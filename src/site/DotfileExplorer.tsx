import { useMemo, useState, type ReactNode } from "react";
import { CopyButton } from "./SiteChrome";

type Lang = "lua" | "qml" | "conf" | "service" | "sh";

interface DotFile {
  id: string;
  group: string;
  name: string;
  path: string;
  ext: string;
  lang: Lang;
  caption: ReactNode;
  code: string[];
}

const FILES: DotFile[] = [
  {
    id: "desktop",
    group: "hypr",
    name: "desktop.lua",
    path: "hypr/desktop.lua",
    ext: "lua",
    lang: "lua",
    caption: (
      <>
        Bloom&apos;s look, input and every shortcut. <b>hyprland.lua</b> loads it first, so your own
        keybinds win.
      </>
    ),
    code: [
      "-- Bloom's desktop: Hyprland settings and shortcuts for machines where Bloom is",
      "-- the whole desktop. Hyprland loads this first, so custom/bloom-keybinds.lua wins.",
      'local terminal = "kitty"',
      'local files = "dolphin --new-window"',
      'local browser = "firefox"',
      "",
      'hl.bind("SUPER + Space", ipc("launcher toggle"), { description = "Bloom: Launcher" })',
      'hl.bind("SUPER + Slash", ipc("cheatsheet toggle"), { description = "Bloom: Cheatsheet" })',
      'hl.bind("SUPER + Tab", ipc("overview toggle"), { description = "Bloom: Overview" })',
      'hl.bind("SUPER + N", ipc("notch openPanel command-center"), { description = "Bloom: Command Center" })',
      'hl.bind("SUPER + M", ipc("notch openMusic"), { description = "Bloom: Music" })',
      'hl.bind("SUPER + I", hl.dsp.exec_cmd(bloom .. " settings"), { description = "Bloom: Settings" })',
      "",
      'hl.bind("SUPER + ALT + Space", float_all.toggle, { description = "Windows: Float or tile all" })',
      'hl.bind("ALT + Tab", function() alt_tab.step(1) end, { description = "Windows: Switch" })',
      'hl.bind("SUPER + Q", hl.dsp.window.close(), { description = "Windows: Close" })',
    ],
  },
  {
    id: "float-all",
    group: "hypr",
    name: "float-all.lua",
    path: "hypr/float-all.lua",
    ext: "lua",
    lang: "lua",
    caption: (
      <>
        One press floats every window on every workspace; the next tiles back only the ones it
        floated. Floats survive a config reload.
      </>
    ),
    code: [
      "-- Float or tile every window. One press floats every window on every workspace,",
      "-- and windows that open while it's on float too; the next press tiles back the",
      "-- ones it floated. Dialogs and windows floated by hand stay as they were.",
      "",
      "-- Hyprland resets Lua state on reload, so `kept` holds the mode and the windows",
      "-- it floated through one. A window is taken back only if it is still floating",
      "-- and the same process, not by app name: some apps set that late.",
      "",
      "local M = {}",
      "",
      "local DEFAULT = { width = 1280, height = 800 }",
      "local MOST = 0.8",
      "local NUDGE = 32",
      "",
      "function M.new(hl, sizes, kept)",
      "\tsizes = sizes or memory()",
      "\tkept = kept or memory()",
    ],
  },
  {
    id: "kitty",
    group: "kitty",
    name: "bloom.conf",
    path: "kitty/bloom.conf",
    ext: "conf",
    lang: "conf",
    caption: (
      <>
        One blurred palette in every theme mode. The shell writes the cursor and selection accent;
        your own kitty lines come after and win.
      </>
    ),
    code: [
      "# Bloom's kitty settings. kitty.conf includes this first and Bloom's accent",
      "# (bloom-theme.conf) next, so anything you set there wins.",
      "",
      "font_family      JetBrainsMono Nerd Font",
      "font_size        11.0",
      "window_padding_width 8",
      "cursor_shape     beam",
      "cursor_trail     1",
      "enable_audio_bell no",
      "",
      "# Translucent so Hyprland's blur shows through.",
      "background_opacity 0.65",
      "dynamic_background_opacity yes",
      "foreground #e6e7eb",
      "background #111216",
      "",
      "map ctrl+c        copy_or_interrupt",
      "map ctrl+f        show_scrollback",
      "map ctrl+plus     change_font_size all +1",
    ],
  },
  {
    id: "shell",
    group: "shell",
    name: "shell.qml",
    path: "shell/shell.qml",
    ext: "qml",
    lang: "qml",
    caption: (
      <>
        The Quickshell root. Core services, the surfaces enabled in{" "}
        <b>bloom-enabled-modules</b>, and the IPC that <b>bloom ipc</b> and keybinds call.
      </>
    ),
    code: [
      "//@ pragma Env QS_NO_RELOAD_POPUP=1",
      "",
      "import QtQuick",
      "import Quickshell",
      "import Quickshell.Io",
      "import qs.services",
      "",
      "// Importing a module's directory is what makes Quickshell index its QML",
      "// types, so a window loaded by URL can use the files beside it.",
      'import "modules/notch"',
      'import "modules/dock"',
      'import "modules/osd"',
      'import "modules/launcher"',
      'import "modules/session"',
      'import "modules/overview"',
      'import "modules/lock"',
      'import "modules/cheatsheet"',
      "",
      "// Bloom shell root: loads the core services, the surfaces enabled in",
      "// bloom-enabled-modules, and the IPC interface used by `bloom ipc`.",
      "ShellRoot {",
      "\tid: shell",
    ],
  },
  {
    id: "service",
    group: "systemd",
    name: "bloom-shell.service",
    path: "systemd/bloom-shell.service",
    ext: "service",
    lang: "service",
    caption: (
      <>
        The shell is a user service. It runs only inside a live Hyprland session, and a skipped
        condition is not a crash.
      </>
    ),
    code: [
      "[Unit]",
      "Description=Bloom shell (Quickshell)",
      "Documentation=https://github.com/little-systems/bloom-dots",
      "PartOf=graphical-session.target",
      "After=graphical-session.target",
      "StartLimitIntervalSec=60",
      "StartLimitBurst=5",
      "OnFailure=bloom-shell-failed.service",
      "",
      "[Service]",
      "Type=simple",
      "# ExecCondition: a live Wayland display and the current Hyprland socket,",
      "# otherwise the unit waits for the next login instead of crash-looping.",
      "ExecStart=/usr/bin/qs --no-color -c bloom",
      "Restart=on-failure",
      "RestartSec=1",
      "",
      "[Install]",
      "WantedBy=graphical-session.target",
    ],
  },
  {
    id: "cli",
    group: "bin",
    name: "bloom",
    path: "bin/bloom",
    ext: "sh",
    lang: "sh",
    caption: (
      <>
        The CLI that installs, updates and diagnoses. Everything it changes is recorded; an
        interrupted run can be inspected with <b>bloom recover</b>.
      </>
    ),
    code: [
      "Usage: bloom <command> [args]",
      "",
      "  ipc <target> <function> [args...]  Call a shell IPC function",
      "  doctor [--json]                    Read-only health report",
      "  support [--output FILE]            Private, redacted support bundle",
      "  settings                           Open Bloom Settings",
      "  agents status|connect|disconnect   Agent live activities",
      "  install [--dry-run] [--yes]        Install Bloom",
      "  update [--rollback]                Update or restore the previous revision",
      "  uninstall [--remove-deps]          Restore files recorded by the installer",
      "  recover [--resume|--restore-originals]",
      "  dev install                        Link this checkout into ~/.config",
      "  dev soak <surface>                 Cycle a visual surface",
      "  version                            Print the Bloom version",
      "  help                               Show this help",
    ],
  },
];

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

export function DotfileExplorer() {
  const [activeId, setActiveId] = useState(FILES[0].id);
  const active = FILES.find((file) => file.id === activeId) ?? FILES[0];
  const groups = useMemo(() => {
    const map = new Map<string, DotFile[]>();
    FILES.forEach((file) => {
      const list = map.get(file.group) ?? [];
      list.push(file);
      map.set(file.group, list);
    });
    return [...map.entries()];
  }, []);

  return (
    <div className="bl-dots-grid">
      <div className="bl-tree">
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
                aria-current={file.id === activeId}
                onClick={() => setActiveId(file.id)}
              >
                {file.name}
                <span className="ext">{file.ext}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="bl-code">
        <div className="bl-code-bar">
          <span className="bl-code-path">
            bloom / <b>{active.path}</b>
          </span>
          <span className="bl-code-meta">{active.ext}</span>
          <CopyButton value={active.code.join("\n")} label="copy file" />
        </div>
        <pre aria-label={`${active.path} excerpt`} tabIndex={0}>
          {active.code.map((line, index) => (
            <span className="bl-code-line" key={index}>
              <span className="ln">{index + 1}</span>
              <span className="src">{line ? highlight(line, active.lang) : " "}</span>
            </span>
          ))}
        </pre>
        <div className="bl-code-caption">{active.caption}</div>
      </div>
    </div>
  );
}
