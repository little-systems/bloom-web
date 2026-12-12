import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Github, Play, Terminal } from "lucide-react";
import {
  HyprlandDesktop,
  type DesktopCommandId,
  type DesktopState,
} from "../components/linux/HyprlandDesktop";
import release from "../data/release.json";
import { SourceLab, SOURCE_FILES } from "./SourceLab";
import { Reveal, SiteBar, SiteFooter, TerminalBlock } from "./SiteChrome";

/* ------------------------------------------------------------------ util */

function useMinWidth(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

type Camera = { zoom: number; focusX: number; focusY: number; anchorX?: number; anchorY?: number };

interface Act {
  id: string;
  n: string;
  tab: string;
  title: string;
  body: string;
  facts: string[];
  file: string;
  camera: Camera;
  shot: string;
  shotAlt: string;
  setup: DesktopCommandId;
  controls: {
    label: string;
    kbd?: string;
    command: DesktopCommandId;
    stateKey?: keyof DesktopState;
    stateValue?: string | boolean;
  }[];
}

const ACTS: Act[] = [
  {
    id: "island",
    n: "01",
    tab: "island",
    title: "A notch that thinks.",
    body: "Music, system controls, agents and your calendar live one click apart at the top of the screen. Open a panel, then let the island settle back into the bar.",
    facts: ["Music with a Cava visualiser", "Command Center, agents, calendar", "Fixed, Smart or Peek"],
    file: "shell",
    camera: { zoom: 1.3, focusX: 0.5, focusY: 0.06, anchorX: 0.5, anchorY: 0.05 },
    shot: "/press/command-center.png",
    shotAlt: "Bloom's Command Center panel open at the top of the screen",
    setup: "island-music",
    controls: [
      { label: "Music", kbd: "Super M", command: "island-music" },
      { label: "Command Center", kbd: "Super N", command: "island-command" },
      { label: "Agents", command: "island-agents" },
      { label: "Calendar", command: "island-calendar" },
    ],
  },
  {
    id: "dock",
    n: "02",
    tab: "dock",
    title: "Apps and workspaces, together.",
    body: "Pin your favourites, drag to reorder, hover for window previews. The dock holds your workspaces without turning into a second taskbar.",
    facts: ["Fixed reserves room for windows", "Smart moves out of their way", "Peek waits at the screen edge"],
    file: "shell",
    camera: { zoom: 1.38, focusX: 0.5, focusY: 0.94, anchorX: 0.5, anchorY: 0.85 },
    shot: "/press/dock.png",
    shotAlt: "The Bloom dock with workspaces, pinned apps, tray icons and a window preview",
    setup: "windows",
    controls: [
      { label: "Fixed", command: "dock-fixed", stateKey: "dockMode", stateValue: "fixed" },
      { label: "Smart", command: "dock-smart", stateKey: "dockMode", stateValue: "smart" },
      { label: "Peek", command: "dock-peek", stateKey: "dockMode", stateValue: "peek" },
    ],
  },
  {
    id: "windows",
    n: "03",
    tab: "windows",
    title: "Tile it. Then float it all back.",
    body: "Hyprland tiles by default. Bloom adds the part tiling usually makes awkward: one press floats every window on every workspace, and the next tiles back only the ones it floated.",
    facts: ["Super + Alt + Space, everywhere", "Alt + Tab, most recent first", "1280 × 800, or where the app last was"],
    file: "float-all",
    camera: { zoom: 1.15, focusX: 0.5, focusY: 0.44, anchorX: 0.5, anchorY: 0.5 },
    shot: "/press/terminal.png",
    shotAlt: "A kitty terminal window on the Bloom desktop",
    setup: "windows",
    controls: [
      { label: "Float all", kbd: "Super Alt Space", command: "float-on", stateKey: "floating", stateValue: true },
      { label: "Tile back", command: "float-off", stateKey: "floating", stateValue: false },
      { label: "Alt + Tab", command: "alttab" },
      { label: "Cheatsheet", kbd: "Super /", command: "cheatsheet" },
    ],
  },
];

const HERO_CAMERA: Camera = { zoom: 1, focusX: 0.5, focusY: 0.5, anchorY: 0.5 };
const SCREENS = ACTS.length + 1;

/* ---------------------------------------------------------------- pieces */

function Kbd({ value }: { value?: string }) {
  if (!value) return null;
  return (
    <span className="bl-ctrl-kbd" aria-hidden="true">
      {value.split(" ").map((key, index) => (
        <span key={`${key}-${index}`} className={["Super", "Alt", "Shift", "Ctrl"].includes(key) ? "mod" : ""}>
          {key}
        </span>
      ))}
    </span>
  );
}

function Chip({ file, onOpen }: { file: string; onOpen: (id: string) => void }) {
  const target = SOURCE_FILES.find((entry) => entry.id === file) ?? SOURCE_FILES[0];
  return (
    <button type="button" className="bl-chip" onClick={() => onOpen(target.id)}>
      <span className="bl-chip-path">{target.path}</span>
      <span className="bl-chip-go" aria-hidden="true">→</span>
    </button>
  );
}

function PromptStrip({ onCopy }: { onCopy: () => void }) {
  return (
    <button type="button" className="bl-prompt" onClick={onCopy} aria-label="Copy the bloom doctor command">
      <span className="bl-ps1">bloom@arch</span>
      <span className="bl-prompt-tilde">~</span>
      <span className="bl-prompt-arrow">❯</span>
      <span className="bl-prompt-cmd">bloom doctor</span>
      <span className="bl-prompt-out">
        <span className="bl-ok">●</span> 15 probes · no issues
      </span>
      <span className="bl-prompt-copy">copy</span>
    </button>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero({
  onSandbox,
  onCopy,
}: {
  onSandbox: () => void;
  onCopy: () => void;
}) {
  return (
    <div className="bl-hero">
      <p className="bl-eyebrow">
        <span className="bl-dot-live" aria-hidden="true" />
        live session <span className="sep">/</span> arch linux <span className="sep">/</span> hyprland
      </p>

      <h1>
        Everything on this
        <br />
        screen is <em>a file.</em>
      </h1>

      <p className="bl-lede">
        Bloom is a whole Arch Linux desktop — an island, a dock, tiling windows, a palette that
        follows your wallpaper — and the dotfiles that make every pixel of it yours.
      </p>

      <div className="bl-actions">
        <a className="bl-btn bl-btn--primary" href="#install">
          Install on Arch <ArrowRight size={15} strokeWidth={2} />
        </a>
        <button type="button" className="bl-btn" onClick={onSandbox}>
          <Play size={12} strokeWidth={2.2} /> Take the session
        </button>
      </div>

      <PromptStrip onCopy={onCopy} />

      <p className="bl-meta">
        <span>v{release.version}</span>
        <span>{release.license}</span>
        <span>x86_64 · aarch64</span>
        <span>Hyprland {release.minimumHyprland}</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------- act */

function ActNote({
  act,
  state,
  onCommand,
  onOpenFile,
}: {
  act: Act;
  state: DesktopState | null;
  onCommand: (id: DesktopCommandId) => void;
  onOpenFile: (id: string) => void;
}) {
  return (
    <article className="bl-note" data-act={act.id}>
      <header className="bl-note-head">
        <span className="bl-note-index">{act.n}</span>
        <span className="bl-note-name">{act.tab}</span>
        <span className="bl-live">
          <i aria-hidden="true" /> live
        </span>
      </header>

      <h2>{act.title}</h2>
      <p className="bl-note-body">{act.body}</p>

      <ul className="bl-facts">
        {act.facts.map((fact) => (
          <li key={fact}>
            <span aria-hidden="true">▸</span>
            {fact}
          </li>
        ))}
      </ul>

      <div className="bl-controls" role="group" aria-label={`${act.tab} controls`}>
        <span className="bl-controls-label">Try it</span>
        {act.controls.map((control) => {
          const on =
            control.stateKey && state ? state[control.stateKey] === control.stateValue : false;
          return (
            <button
              key={control.label}
              type="button"
              className="bl-ctrl"
              data-on={on ? "true" : "false"}
              aria-pressed={control.stateKey ? on : undefined}
              onClick={() => onCommand(control.command)}
            >
              <span>{control.label}</span>
              <Kbd value={control.kbd} />
            </button>
          );
        })}
      </div>

      <footer className="bl-note-foot">
        <Chip file={act.file} onOpen={onOpenFile} />
        <span className="bl-note-hint">drives the session above</span>
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------ page */

export function LinuxHome() {
  const wide = useMinWidth("(min-width: 900px)");
  const [act, setAct] = useState(0);
  const [progress, setProgress] = useState(0);
  const [sandbox, setSandbox] = useState(false);
  const [stageCmd, setStageCmd] = useState<{ id: DesktopCommandId; n: number } | null>(null);
  const [labCmd, setLabCmd] = useState<{ id: DesktopCommandId; n: number } | null>(null);
  const [stageState, setStageState] = useState<DesktopState | null>(null);
  const [labState, setLabState] = useState<DesktopState | null>(null);
  const [labFile, setLabFile] = useState("desktop");
  const sessionRef = useRef<HTMLDivElement>(null);

  const stage = useCallback((id: DesktopCommandId) => {
    setStageCmd((prev) => ({ id, n: (prev?.n ?? 0) + 1 }));
  }, []);
  const lab = useCallback((id: DesktopCommandId) => {
    setLabCmd((prev) => ({ id, n: (prev?.n ?? 0) + 1 }));
  }, []);

  /* camera + copy follow scroll through the session */
  useEffect(() => {
    if (!wide) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const el = sessionRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const range = Math.max(1, el.offsetHeight - window.innerHeight);
        const p = Math.min(1, Math.max(0, -rect.top / range));
        setProgress(p);
        const next = Math.min(SCREENS - 1, Math.floor(p * SCREENS + 0.0001));
        setAct((current) => (current === next ? current : next));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [wide]);

  /* each screen sets the session up for what it is talking about */
  useEffect(() => {
    stage(act === 0 ? "idle" : ACTS[act - 1].setup);
  }, [act, stage]);

  /* the source lab preview follows the selected file */
  useEffect(() => {
    const file = SOURCE_FILES.find((entry) => entry.id === labFile);
    if (file) lab(file.command);
  }, [labFile, lab]);

  const sandboxRef = useRef<HTMLDialogElement>(null);
  const sandboxExitRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const dialog = sandboxRef.current;
    if (!sandbox || !dialog) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    sandboxExitRef.current?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [sandbox]);

  const scrollBehavior = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  const closeSandbox = () => {
    sandboxRef.current?.close();
    setSandbox(false);
  };

  const openInstall = () => {
    closeSandbox();
    const install = document.getElementById("install");
    install?.focus({ preventScroll: true });
    install?.scrollIntoView({ behavior: scrollBehavior() });
  };

  const openFile = (id: string) => {
    setLabFile(id);
    document.getElementById("source")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  const copyDoctor = () => {
    void navigator.clipboard?.writeText("bloom doctor");
  };

  const goToScreen = (index: number) => {
    const el = sessionRef.current;
    if (!el) return;
    const range = el.offsetHeight - window.innerHeight;
    const top = el.offsetTop + (index / SCREENS) * range + 4;
    window.scrollTo({ top, behavior: scrollBehavior() });
  };

  const camera = act === 0 ? HERO_CAMERA : ACTS[act - 1].camera;
  const activeAct = act === 0 ? null : ACTS[act - 1];

  return (
    <div className="bl-site" id="top">
      <a className="bl-skip" href="#main">
        Skip to content
      </a>
      <SiteBar />

      <main id="main">
        {/* ================================================= the session */}
        <section id="session" aria-label="The session" className="bl-session-wrap">
          {wide ? (
            <div className="bl-session" ref={sessionRef} style={{ height: `${SCREENS * 100}svh` }}>
              <div className="bl-screen">
                <div className="bl-screen-stage">
                  <div className="bl-screen-media" aria-hidden="true" data-act={activeAct?.id ?? "hero"}>
                    <HyprlandDesktop
                      mode="stage"
                      actId="desktop"
                      localT={0}
                      cameraScale={1}
                      cameraYPercent={0}
                      initialApps={[]}
                      dockPreview={activeAct?.id === "dock" ? "terminal" : null}
                      zoom={camera.zoom}
                      focusX={camera.focusX}
                      focusY={camera.focusY}
                      anchorX={camera.anchorX}
                      anchorY={camera.anchorY}
                      command={stageCmd}
                      onState={setStageState}
                    />
                  </div>

                  <div className="bl-screen-scrim" data-act={activeAct?.id ?? "hero"} aria-hidden="true" />

                  <div className="bl-screen-hero" data-hidden={act !== 0 ? "true" : "false"} aria-hidden={act !== 0 ? "true" : "false"} inert={act !== 0 ? true : undefined}>
                    <Hero onSandbox={() => setSandbox(true)} onCopy={copyDoctor} />
                  </div>

                  {ACTS.map((entry, index) => {
                    const on = act === index + 1;
                    return (
                    <div
                      key={entry.id}
                      className="bl-screen-act"
                      data-act={entry.id}
                      data-show={on ? "true" : "false"}
                      aria-hidden={on ? "false" : "true"}
                      inert={!on ? true : undefined}
                    >
                      <ActNote
                        act={entry}
                        state={stageState}
                        onCommand={stage}
                        onOpenFile={openFile}
                      />
                    </div>
                    );
                  })}
                </div>

                <div className="bl-deck">
                  <div className="bl-progress" aria-hidden="true">
                    <span style={{ transform: `scaleX(${Math.max(0.002, progress)})` }} />
                  </div>

                  <div className="bl-deck-status">
                    <span className="bl-deck-cue" data-on={act === 0 ? "true" : "false"}>
                      <ArrowDown size={12} strokeWidth={2} />
                      scroll to take it apart
                    </span>
                    <span className="bl-deck-hud" data-on={act === 0 ? "false" : "true"}>
                      <Terminal size={11} strokeWidth={2} />
                      the desktop behind this copy is running
                    </span>
                  </div>

                  <nav className="bl-rail" aria-label="Session chapters">
                    <button
                      type="button"
                      data-on={act === 0 ? "true" : "false"}
                      onClick={() => goToScreen(0)}
                      aria-label="The session"
                    >
                      <span className="dot" aria-hidden="true" />
                      <span className="n">00</span>
                      <span className="label">session</span>
                    </button>
                    {ACTS.map((entry, index) => (
                      <button
                        key={entry.id}
                        type="button"
                        data-on={act === index + 1 ? "true" : "false"}
                        onClick={() => goToScreen(index + 1)}
                        aria-label={`${entry.tab}: ${entry.title}`}
                      >
                        <span className="n">{entry.n}</span>
                        <span className="label">{entry.tab}</span>
                      </button>
                    ))}
                  </nav>
                </div>
              </div>
            </div>
          ) : (
            <div className="bl-mobile-session">
              <div className="bl-mobile-shot">
                <img
                  src="/press/desktop.png"
                  alt="A Bloom desktop: the island at the top, the dock at the bottom, on the Bloom wallpaper"
                />
              </div>
              <div className="bl-mobile-hero">
                <Hero onSandbox={() => setSandbox(true)} onCopy={copyDoctor} />
              </div>
            </div>
          )}
        </section>

        {/* ============================================== mobile chapters */}
        {!wide && (
          <section className="bl-mobile-acts" aria-label="Chapters">
            {ACTS.map((entry) => (
              <article className="bl-mact" key={entry.id}>
                <header className="bl-note-head">
                  <span className="bl-note-index">{entry.n}</span>
                  <span className="bl-note-name">{entry.tab}</span>
                </header>
                <h2>{entry.title}</h2>
                <p className="bl-note-body">{entry.body}</p>
                <figure className="bl-shot">
                  <img src={entry.shot} alt={entry.shotAlt} loading="lazy" />
                  <figcaption>
                    <b>{entry.tab}</b>
                    <span>{entry.facts[0]}</span>
                  </figcaption>
                </figure>
                <footer className="bl-mact-foot">
                  <Chip file={entry.file} onOpen={openFile} />
                  <button type="button" className="bl-btn bl-btn--sm" onClick={() => setSandbox(true)}>
                    open live <ArrowUpRight size={13} strokeWidth={2} />
                  </button>
                </footer>
              </article>
            ))}
          </section>
        )}

        {/* ===================================================== handoff */}
        <section className="bl-handoff" aria-label="From the session to the source">
          <div className="bl-wrap bl-handoff-inner">
            <p className="bl-label">after the session</p>
            <h2>That was the session. Here&apos;s the source.</h2>
            <p>
              The island, the dock, the tiling, the palette — every one of them is a file in a
              single checkout. Nothing on that screen is a setting you can&apos;t read.
            </p>
            <a className="bl-handoff-link" href="#source">
              Open the checkout <ArrowDown size={14} strokeWidth={2} />
            </a>
          </div>
        </section>

        {/* ====================================================== source */}
        <section id="source" className="bl-paper bl-source">
          <div className="bl-wrap">
            <header className="bl-paper-head">
              <p className="bl-label">// the source</p>
              <h2>Pick a file. Watch the desktop change.</h2>
              <p>
                Bloom isn&apos;t a binary you theme from a settings pane. It&apos;s a checkout you
                own: Lua for Hyprland, QML for the shell, kitty, systemd and one CLI. The preview is
                the same running session, driven by the file you&apos;re reading.
              </p>
            </header>

            <Reveal>
              <SourceLab
                activeId={labFile}
                onSelect={setLabFile}
                command={labCmd}
                onCommand={lab}
                state={labState}
                onState={setLabState}
              />
            </Reveal>

            <div className="bl-notes">
              <div className="bl-note-3">
                <span className="bl-note-n">01 / recorded</span>
                <h3>Every change has a receipt.</h3>
                <p>
                  The installer writes <code>~/.local/state/bloom/install-manifest.json</code> and
                  keeps backups. An interrupted run can be inspected with{" "}
                  <code>bloom recover</code>.
                </p>
              </div>
              <div className="bl-note-3">
                <span className="bl-note-n">02 / reversible</span>
                <h3>Update, roll back, uninstall.</h3>
                <p>
                  <code>bloom update</code> activates a revision;{" "}
                  <code>bloom update --rollback</code> returns to the previous one.{" "}
                  <code>bloom uninstall</code> restores the files it recorded.
                </p>
              </div>
              <div className="bl-note-3">
                <span className="bl-note-n">03 / yours</span>
                <h3>Your lines win.</h3>
                <p>
                  Custom Lua lives in <code>hypr/custom/</code>. Your kitty lines come after
                  Bloom&apos;s. Edited templates are kept, and an update lands beside them as{" "}
                  <code>.new</code>.
                </p>
              </div>
            </div>

            <div className="bl-evidence">
              <div className="bl-evidence-head">
                <p className="bl-label">// evidence</p>
                <h2>From the running session.</h2>
                <p>Four captures from the checkout&apos;s docs, not renders for this page.</p>
              </div>
              <div className="bl-evidence-grid">
                {[
                  ["calendar.png", "calendar", "month · focus · todos"],
                  ["command-center.png", "command center", "network · sound · power"],
                  ["dock.png", "dock", "workspaces · pinned · tray"],
                  ["cheatsheet.png", "cheatsheet", "every binding, one overlay"],
                ].map(([file, label, meta]) => (
                  <figure className="bl-shot" key={file}>
                    <img src={`/press/${file}`} alt={`Bloom's ${label}`} loading="lazy" />
                    <figcaption>
                      <b>{label}</b>
                      <span>{meta}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
              <p className="bl-evidence-path">
                docs/screenshots/ · bloom-dots v{release.version}
              </p>
            </div>
          </div>
        </section>

        {/* ===================================================== install */}
        <section id="install" className="bl-paper bl-install" tabIndex={-1}>
          <div className="bl-wrap">
            <header className="bl-paper-head">
              <p className="bl-label">// install</p>
              <h2>One checkout. One command.</h2>
              <p>
                Bloom targets Arch Linux and brings everything else itself: Hyprland, Quickshell,
                its dependency package, the SDDM login theme, and the system services its controls
                use. Only <code>git</code> has to be there to clone it.
              </p>
            </header>

            <div className="bl-install-grid">
              <ol className="bl-steps">
                <li>
                  <span className="n">01</span>
                  <div>
                    <b>Clone the checkout</b>
                    <p>
                      Clone it once into <code>~/.local/share/bloom</code>. On a fresh install, do the
                      same from <code>arch-chroot</code> so Bloom lands in your new user&apos;s home.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="n">02</span>
                  <div>
                    <b>Read the plan</b>
                    <p>
                      <code>--dry-run</code> prints every package, service and file it would touch,
                      and changes nothing.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="n">03</span>
                  <div>
                    <b>Install as your user</b>
                    <p>
                      The system part runs through <code>sudo</code> once, and only when something
                      still needs to change. Bloom never handles or saves your password.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="n">04</span>
                  <div>
                    <b>Log in</b>
                    <p>
                      Reboot to the Bloom login screen. The first login finishes setup; on a fresh
                      install, every surface and shortcut is on.
                    </p>
                  </div>
                </li>
              </ol>

              <div className="bl-install-side">
                <TerminalBlock
                  path="bash — as your user"
                  lines={[
                    { kind: "cmd", text: "git clone https://github.com/little-systems/bloom-dots ~/.local/share/bloom" },
                    { kind: "cmd", text: "~/.local/share/bloom/bin/bloom install --dry-run" },
                    { kind: "dim", text: "# every package, service and file, then nothing changed" },
                    { kind: "cmd", text: "~/.local/share/bloom/bin/bloom install" },
                    { kind: "dim", text: "# reboot to the Bloom login screen" },
                    { kind: "cmd", text: "bloom doctor" },
                    { kind: "ok", text: "[ok] 15 probes · no issues" },
                  ]}
                />

                <div className="bl-after">
                  <h3>After install</h3>
                  <dl>
                    <div>
                      <dt>Health</dt>
                      <dd>
                        <code>bloom doctor</code> — read-only, 15 probes, human or JSON.
                      </dd>
                    </div>
                    <div>
                      <dt>Update</dt>
                      <dd>
                        <code>bloom update</code>, or <code>--rollback</code> to the last healthy
                        revision.
                      </dd>
                    </div>
                    <div>
                      <dt>Undo</dt>
                      <dd>
                        <code>bloom uninstall</code> restores every recorded file and unit.
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="bl-cta-row">
                  <a className="bl-btn bl-btn--ink" href="/install/">
                    Full install guide <ArrowRight size={14} strokeWidth={2} />
                  </a>
                  <a
                    className="bl-btn bl-btn--ghost-paper"
                    href={release.repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <Github size={14} strokeWidth={1.8} /> little-systems/bloom-dots
                  </a>
                </div>

                <dl className="bl-reqs">
                  <div>
                    <dt>Platform</dt>
                    <dd>Arch Linux · x86_64 · aarch64</dd>
                  </div>
                  <div>
                    <dt>Hyprland</dt>
                    <dd>{release.minimumHyprland} or newer, with the Lua config</dd>
                  </div>
                  <div>
                    <dt>Quickshell</dt>
                    <dd>{release.minimumQuickshell} or newer</dd>
                  </div>
                  <div>
                    <dt>License</dt>
                    <dd>{release.license} · free and open source</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================== releases */}
        <section id="releases" className="bl-paper bl-releases">
          <div className="bl-wrap">
            <header className="bl-paper-head bl-paper-head--row">
              <div>
                <p className="bl-label">// releases</p>
                <h2>What changed.</h2>
              </div>
              <p>
                Released notes, straight from <code>CHANGELOG.md</code>. Updates and rollback use
                the same recorded install.
              </p>
            </header>

            <div className="bl-release-list">
              {release.releases.slice(0, 3).map((rel) => (
                <a
                  className="bl-release"
                  key={rel.version}
                  href={`${release.repoUrl}/releases/tag/v${rel.version}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <span className="ver">
                    <b>v{rel.version}</b>
                    <span>{rel.date}</span>
                  </span>
                  <p>{rel.summary}</p>
                  <span className="go">
                    notes <ArrowUpRight size={12} strokeWidth={2} />
                  </span>
                </a>
              ))}
            </div>

            <div className="bl-cta-row">
              <a className="bl-btn bl-btn--ink" href="/changelog/">
                Full changelog <ArrowRight size={14} strokeWidth={2} />
              </a>
              <span className="bl-after-note">
                Every release, every fix, with the install that produced it.
              </span>
            </div>
          </div>
        </section>

        {/* ======================================================== rest */}
        <section className="bl-paper bl-rest" aria-labelledby="rest-title">
          <div className="bl-wrap">
            <header className="bl-paper-head">
              <p className="bl-label">// the rest</p>
              <h2 id="rest-title">Read before you install.</h2>
            </header>
            <div className="bl-rest-grid">
              <a href="/shortcuts/" className="bl-rest-card">
                <span className="n">01</span>
                <h3>Shortcuts</h3>
                <p>Every Super binding, grouped the way the cheatsheet groups them.</p>
                <span className="go">
                  keyboard <ArrowRight size={13} strokeWidth={2} />
                </span>
              </a>
              <a href="/changelog/" className="bl-rest-card">
                <span className="n">02</span>
                <h3>Changelog</h3>
                <p>Release notes, the version you have, and how to roll back.</p>
                <span className="go">
                  releases <ArrowRight size={13} strokeWidth={2} />
                </span>
              </a>
              <a href="/faq/" className="bl-rest-card">
                <span className="n">03</span>
                <h3>FAQ</h3>
                <p>Existing setups, recovery, the tray, and what Bloom replaces.</p>
                <span className="go">
                  answers <ArrowRight size={13} strokeWidth={2} />
                </span>
              </a>
              <a href="/press/" className="bl-rest-card">
                <span className="n">04</span>
                <h3>Press &amp; brand</h3>
                <p>Logo, wordmark, wallpaper and screenshots, with usage notes.</p>
                <span className="go">
                  assets <ArrowRight size={13} strokeWidth={2} />
                </span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      {sandbox && (
        <dialog
          ref={sandboxRef}
          className="bl-sandbox"
          aria-label="Bloom live session"
          onCancel={(event) => {
            event.preventDefault();
            closeSandbox();
          }}
        >
          <HyprlandDesktop
            mode="sandbox"
            actId="desktop"
            localT={0}
            cameraScale={1}
            cameraYPercent={0}
            onExitSandbox={closeSandbox}
            onOpenInstall={openInstall}
          />
          <div className="bl-sandbox-note">
            <span>Live session</span>
            <button type="button" ref={sandboxExitRef} className="bl-sandbox-exit" onClick={closeSandbox}>
              Exit
            </button>
            <span className="bl-sandbox-hint">Esc</span>
          </div>
        </dialog>
      )}
    </div>
  );
}
