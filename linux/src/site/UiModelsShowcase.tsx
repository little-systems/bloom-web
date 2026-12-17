import { useEffect, useState } from "react";
import { SectionHeading } from "./SectionHeading";
import { LiveCheatsheet } from "../live/Cheatsheet";
import { LiveDesktop } from "../live/Desktop";
import { LiveDock } from "../live/Dock";
import { Fit } from "../live/Fit";
import { LiveIsland, type IslandView } from "../live/Island";
import { LiveLauncher } from "../live/Launcher";
import { LiveSwitcher } from "../live/Switcher";

/* ==========================================================================
   Bloom for Linux UI, live.

   Each section is a React port of the bloom-dots shell's own QML, built from
   its own JS (vendored in src/vendor/bloom-shell), tokens, strings and the
   render's demo data. The two full-desktop renders only supply the window
   contents behind the live Island, dock and switcher.
   ========================================================================== */

/** Bloom's surfaces are translucent, so they sit on Bloom's own dark wallpaper. */
function DarkPlate({
  children,
  minHeight,
  maxHeight,
  align = "center",
  hug = false,
}: {
  children: React.ReactNode;
  /** Height below the pinned layout (phones, short windows). */
  minHeight?: number;
  /** Cap on the height it takes in the pinned layout. */
  maxHeight?: number;
  align?: "top" | "center" | "bottom";
  /** Size to the content rather than fill the section's height. */
  hug?: boolean;
}) {
  const place = { top: "items-start pt-0", center: "items-center py-6 sm:py-8", bottom: "items-end pb-0" }[align];
  return (
    <div
      className={`${hug ? "showcase-plate-hug" : "showcase-plate"} flex w-full justify-center overflow-hidden rounded-[28px] bg-[#05070d] bg-cover bg-center px-4 shadow-[0_32px_84px_-18px_rgba(12,23,41,0.34)] sm:px-10 ${place}`}
      style={
        {
          backgroundImage: "url(/wallpapers/wallpaper-dark.jpg)",
          "--plate-min": minHeight ? `${minHeight}px` : undefined,
          "--plate-max": maxHeight ? `${maxHeight}px` : undefined,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="m-0 text-center font-mono-tech text-[11px] text-[var(--muted)]">{children}</p>;
}

function RenderTabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
}: {
  tabs: readonly { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap items-center justify-center gap-1.5">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className="cursor-pointer rounded-full border px-3.5 py-1 font-mono-tech text-[11px] transition-colors"
            style={{
              borderColor: on ? "var(--accent)" : "var(--rule-strong)",
              backgroundColor: on ? "var(--accent)" : "var(--surface)",
              color: on ? "var(--accent-fg)" : "var(--muted)",
            }}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`showcase-section mx-auto w-full max-w-[1160px] px-6 py-16 sm:px-10 md:py-10 ${className}`}>{children}</div>;
}

/* ==========================================================================
   01: THE LIVING ISLAND
   ========================================================================== */

const ISLAND_TABS: readonly { id: IslandView; label: string }[] = [
  { id: "music-live", label: "Live music" },
  { id: "agents", label: "Live agents" },
  { id: "music", label: "Music" },
  { id: "command-center", label: "Command Center" },
  { id: "calendar", label: "Calendar" },
  { id: "devices", label: "Devices" },
  { id: "wifi", label: "Wi-Fi" },
  { id: "bluetooth", label: "Bluetooth" },
];

export function StandaloneIslandModel() {
  const [view, setView] = useState<IslandView>("music-live");

  return (
    <Section>
      <div className="mx-auto w-full max-w-[680px] text-center">
        <SectionHeading kicker="01 / The Living Island" lines={["One notch for", "everything live."]} />
        <p className="showcase-intro mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
          Music, coding agents, controls, your calendar and focus timer, and device batteries,
          anchored to the top edge of your screen.
        </p>
      </div>

      <div className="showcase-stage mt-8 flex flex-col items-center gap-5">
        <RenderTabs tabs={ISLAND_TABS} active={view} onChange={setView} label="Island views" />
        {/* The Island hangs from the top edge of the plate, as it does from the screen's. */}
        <DarkPlate minHeight={400} maxHeight={420} align="top">
          <Fit fill reference={330}>
            <LiveIsland view={view} onView={setView} />
          </Fit>
        </DarkPlate>
        <Hint>It&apos;s live: press play, drag the sliders, step the panels with the arrows, start the timer.</Hint>
      </div>
    </Section>
  );
}

/* ==========================================================================
   02: THE WORKSPACE DOCK
   ========================================================================== */

export function StandaloneDockModel() {
  return (
    <Section>
      <div className="mx-auto w-full max-w-[680px] text-center">
        <SectionHeading kicker="02 / The Workspace Dock" lines={["Workspaces and apps,", "one honest row."]} />
        <p className="showcase-intro mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
          Your workspaces sit beside your apps, and a dot under each icon marks the apps that are
          running.
        </p>
      </div>

      <div className="showcase-stage mt-8 flex flex-col items-center gap-5">
        <DarkPlate minHeight={240} maxHeight={300} align="bottom">
          <Fit origin="bottom">
            <LiveDock />
          </Fit>
        </DarkPlate>
        <Hint>Hover the icons, or switch workspaces.</Hint>
      </div>
    </Section>
  );
}

/* ==========================================================================
   03: HYPRLAND WINDOW MANAGEMENT
   ========================================================================== */

type WindowView = "tiled" | "floating" | "alt-tab";

const WINDOW_TABS: readonly { id: WindowView; label: string }[] = [
  { id: "tiled", label: "Tiled" },
  { id: "floating", label: "Super + Alt + Space · Float all" },
  { id: "alt-tab", label: "Alt + Tab" },
];

export function StandaloneWindowsModel() {
  const [view, setView] = useState<WindowView>("tiled");
  const [touched, setTouched] = useState(false);

  // Until someone picks a tab, float-all toggles on its own.
  useEffect(() => {
    if (touched) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setView((v) => (v === "tiled" ? "floating" : "tiled")), 3200);
    return () => window.clearInterval(id);
  }, [touched]);

  return (
    <Section className="showcase-windows">
      <div className="mx-auto w-full max-w-[1080px] text-center">
        <SectionHeading
          kicker="03 / Hyprland Window Management · v1.2.0"
          lines={["Tile by default.", "Float everything at once."]}
        />
        <p className="showcase-intro mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
          One chord floats every window across workspaces to its remembered geometry, nudged apart
          with top-edge grab handles on frameless apps.
        </p>
      </div>

      <div className="showcase-stage mt-8 flex flex-col items-center gap-5">
        <div className="showcase-windows-controls">
          <RenderTabs
            tabs={WINDOW_TABS}
            active={view}
            onChange={(v) => {
              setTouched(true);
              setView(v);
            }}
            label="Window views"
          />
          <Hint>
            {view === "alt-tab"
              ? "Select a window with a click or the arrow keys."
              : "Float or tile windows with Super + Alt + Space."}
          </Hint>
        </div>
        <Fit fill>
          <LiveDesktop floating={view !== "tiled"} overlay={view === "alt-tab" ? <LiveSwitcher /> : undefined} />
        </Fit>
      </div>
    </Section>
  );
}

/* ==========================================================================
   04: LAUNCHER
   ========================================================================== */

/** The launcher's real prefixes, from bloom-dots, with a query to try each. */
const LAUNCHER_PRESETS = [
  ["", "Apps"],
  ["kit", "Search"],
  ["=2940 / 2", "= Calc"],
  [";", "; Clipboard"],
  [":flower", ": Emoji"],
  [">", "> Command"],
  ["?hyprland lua config", "? Web"],
] as const;

export function StandaloneLauncherModel() {
  const [query, setQuery] = useState("");

  return (
    <Section>
      <div className="mx-auto w-full max-w-[680px] text-center">
        <SectionHeading
          kicker="04 / Unified Launcher · Super + Space"
          lines={["Search, calculate, and", "recall in one bar."]}
        />
        <p className="showcase-intro mt-4 text-[15.5px] leading-[1.65] text-[var(--muted)]">
          Type to find an app, or start with a prefix for clipboard history, emoji, live math,
          commands, web search, actions or AI.
        </p>
      </div>

      <div className="showcase-stage mt-8 flex flex-col items-center gap-5">
        <div role="group" aria-label="Try a query" className="flex flex-wrap items-center justify-center gap-1.5">
          {LAUNCHER_PRESETS.map(([q, label]) => {
            const on = q === query;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => setQuery(q)}
                className="cursor-pointer rounded-full border px-3.5 py-1 font-mono-tech text-[11px] transition-colors"
                style={{
                  borderColor: on ? "var(--accent)" : "var(--rule-strong)",
                  backgroundColor: on ? "var(--accent)" : "var(--surface)",
                  color: on ? "var(--accent-fg)" : "var(--muted)",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
        <DarkPlate minHeight={560} maxHeight={560} align="top">
          <div className="flex w-full self-stretch pt-8 pb-6">
            {/* Scaled against the full eight-row list, so typing never rescales it. */}
            <Fit fill reference={454}>
              <LiveLauncher query={query} onQuery={setQuery} />
            </Fit>
          </div>
        </DarkPlate>
        <Hint>Type in it: the arrow keys move the selection, Enter copies a result.</Hint>
      </div>
    </Section>
  );
}

/* ==========================================================================
   05: KEYBINDING CHEATSHEET
   ========================================================================== */

export function StandaloneCheatsheetModel() {
  return (
    <Section>
      <div className="mx-auto w-full max-w-[680px] text-center">
        <SectionHeading
          kicker="05 / Keybinding Cheatsheet · Super + /"
          lines={["Every shortcut,", "one press away."]}
        />
        <a
          href="/shortcuts/"
          className="mt-4 inline-block font-mono-tech text-[12px] text-[var(--accent)] no-underline hover:underline"
        >
          Full list →
        </a>
      </div>

      <div className="showcase-stage mt-8 flex flex-col items-center">
        <DarkPlate hug>
          {/* Reflows to the width rather than scaling, so the binds keep their real text size. */}
          <Fit fill hug width={1080} reflow>
            <LiveCheatsheet />
          </Fit>
        </DarkPlate>
      </div>
    </Section>
  );
}
