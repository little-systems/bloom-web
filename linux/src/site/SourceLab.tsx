import { useMemo, type ReactNode } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { HyprlandDesktop, type DesktopCommandId, type DesktopState } from "../components/linux/HyprlandDesktop";
import type { LinuxThemeMode } from "../data/linuxDemoData";
import release from "../data/release.json";
import { CopyButton } from "./SiteChrome";
import { SOURCE_FILES, type SourceControl, type SourceFile } from "./sourceLabData";

export type { SourceFile, SourceControl } from "./sourceLabData";
export { SOURCE_FILES } from "./sourceLabData";

type Lang = "lua" | "qml" | "conf" | "service" | "sh";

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
                aria-pressed={control.key ? isOn(control) : undefined}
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
