import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check, Copy, Terminal } from "lucide-react";
import release from "../data/release.json";
import { HeroLogoLoop } from "./HeroLogoLoop";
import { loadFlatLogoCanvases } from "./heroLogoAssets";
import { HeroTitleCard } from "./HeroTitleCard";
import { SectionHeading } from "./SectionHeading";
import { TideStage, type JumpToScene, type TideScene } from "./TideStage";
import {
  StandaloneCheatsheetModel,
  StandaloneDockModel,
  StandaloneIslandModel,
  StandaloneLauncherModel,
  StandaloneWindowsModel,
} from "./UiModelsShowcase";
import { LiveTerminal } from "../live/Terminal";

type InstallMode = "existing" | "chroot" | "cli";

const INSTALL_COMMANDS: Record<
  InstallMode,
  { label: string; caption: string; code: string }
> = {
  existing: {
    label: "Existing Arch",
    caption: "Run as your desktop user. --dry-run prints the exact plan before touching disk.",
    code: `git clone https://github.com/little-systems/bloom-dots ~/.local/share/bloom
~/.local/share/bloom/bin/bloom install --dry-run
~/.local/share/bloom/bin/bloom install`,
  },
  chroot: {
    label: "Fresh archinstall",
    caption: "Run inside arch-chroot /mnt right after archinstall finishes, before first reboot.",
    code: `pacman -S --needed git
git clone https://github.com/little-systems/bloom-dots /tmp/bloom
/tmp/bloom/bin/bloom install
exit && reboot`,
  },
  cli: {
    label: "Day-2 CLI",
    caption: "Health checks, verified updates with automatic rollback, and manifest-backed uninstall.",
    code: `bloom doctor             # 15 health probes
bloom update             # verified update
bloom update --rollback  # restore snapshot
bloom uninstall          # full restore`,
  },
};

const QUICK_SPECS = [
  { label: "Compositor", value: `Hyprland ${release.minimumHyprland}` },
  { label: "Shell", value: `Quickshell ${release.minimumQuickshell}` },
  { label: "Architectures", value: "x86_64 & ARM64" },
  { label: "Locales", value: "EN · ES · FR · DE · JA · ZH" },
  { label: "Coexistence", value: "Standalone or illogical-impulse" },
  { label: "License", value: `${release.license} · Free` },
];

export function LinuxHome() {
  const jumpRef = useRef<JumpToScene | null>(null);
  const [installMode, setInstallMode] = useState<InstallMode>("existing");
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [heroReady, setHeroReady] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  // Gate the 900ms hero intro until Roboto Flex, Bricolage Grotesque, and the mascot
  // silhouette are ready (with a 1.4s safety timeout) so cold loads never FOUT-snap or pop in.
  useEffect(() => {
    if (heroReady) return;
    let cancelled = false;
    let rafId = 0;

    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      window.clearTimeout(timer);
      rafId = window.requestAnimationFrame(() => setHeroReady(true));
    };

    const timer = window.setTimeout(finish, 1400);

    const fontsReady =
      typeof document !== "undefined" && document.fonts
        ? Promise.allSettled([
            document.fonts.load('680 120px "Roboto Flex"', "BLOOM"),
            document.fonts.load('600 46px "Bricolage Grotesque"', "Little Systems · Arch Linux For Linux"),
            document.fonts.load('500 16px "Geist"', "Install on Arch Explore UI Shortcuts"),
          ])
        : Promise.resolve();

    const mascotReady = loadFlatLogoCanvases().catch(() => null);

    Promise.all([fontsReady, mascotReady]).then(finish);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [heroReady]);

  const jumpWorkspace = useCallback<JumpToScene>((id, behavior) => {
    jumpRef.current?.(id, behavior);
  }, []);

  const currentInstall = INSTALL_COMMANDS[installMode];

  const handleCopyInstall = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(currentInstall.code);
      setCopiedInstall(true);
      window.setTimeout(() => setCopiedInstall(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }, [currentInstall.code]);

  const scenes: TideScene[] = useMemo(
    () => [
      {
        id: "ws-1",
        bg: "#05070d",
        foamColor: "#05070d",
        content: (
          <div
            data-hero-ready={heroReady ? "true" : "false"}
            className="bl-hero-intro mx-auto flex min-h-[100svh] w-full max-w-[1280px] flex-col justify-center px-6 py-16 text-[#f4f8ff] sm:px-10 sm:py-20"
          >
            {/* Keep the title and mascot side by side when the hero pins. */}
            <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-12 md:gap-6 lg:gap-10">
              <div className="md:col-span-7">
                <HeroTitleCard introReady={heroReady} />

                <p className="bl-cinema-copy mt-8 max-w-[430px] text-[16px] leading-[1.65] text-[#e6effb]/66">
                  The official Bloom desktop shell and dotfiles for Arch Linux and Hyprland.
                </p>

                <div className="bl-cinema-copy mt-9 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpWorkspace("ws-5", "direct")}
                    className="bl-btn-primary"
                  >
                    <Terminal className="h-4 w-4" />
                    Install on Arch
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpWorkspace("ws-2")}
                    className="bl-btn-dark-ghost"
                  >
                    Explore UI
                    <ArrowDownRight className="h-4 w-4" />
                  </button>
                  <a href="/shortcuts/" className="bl-btn-dark-ghost">
                    Shortcuts
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>

              {/* Right Column: Continuously Looping Animated Bloom Logo */}
              <div className="flex items-center justify-center md:col-span-5">
                <HeroLogoLoop introReady={heroReady} />
              </div>
            </div>
          </div>
        ),
      },
      {
        id: "ws-2",
        bg: "#e6effb",
        foamColor: "#5aa9ff",
        content: <StandaloneIslandModel />,
      },
      {
        id: "ws-dock",
        bg: "#dce8f9",
        foamColor: "#f4f8ff",
        content: <StandaloneDockModel />,
      },
      {
        id: "ws-3",
        bg: "#ebf2fc",
        foamColor: "#cde0f9",
        content: <StandaloneWindowsModel />,
      },
      {
        id: "ws-4",
        bg: "#dfeafa",
        foamColor: "#f4f8ff",
        content: <StandaloneLauncherModel />,
      },
      {
        id: "ws-keys",
        bg: "#e6effb",
        foamColor: "#cde0f9",
        content: <StandaloneCheatsheetModel />,
      },
      {
        id: "ws-5",
        bg: "#d6e4f7",
        foamColor: "#f4f8ff",
        content: (
          <div className="mx-auto w-full max-w-[1280px] px-6 py-16 text-[var(--ink)] sm:px-10 md:py-10">
            {/* Compact Spec Strip */}
            <div className="mb-10 grid grid-cols-2 gap-x-8 gap-y-5 border-b border-[var(--rule)] pb-8 sm:grid-cols-3 lg:grid-cols-6">
              {QUICK_SPECS.map((spec) => (
                <div key={spec.label}>
                  <div className="font-mono-tech text-[10.5px] tracking-[0.12em] text-[var(--faint)] uppercase">
                    {spec.label}
                  </div>
                  <div className="mt-1 text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <SectionHeading
                  kicker="WS 05 / Install on Arch Linux"
                  lines={["One command", "on Arch."]}
                  align="left"
                />
                <p className="mt-4 max-w-[420px] text-[15px] leading-[1.65] text-[var(--muted)]">
                  Run from an <code className="font-mono-tech text-[var(--ink)]">archinstall</code>{" "}
                  chroot or an existing desktop.{" "}
                  <code className="font-mono-tech text-[var(--ink)]">--dry-run</code> prints the
                  plan first, every touched file is backed up, and{" "}
                  <code className="font-mono-tech text-[var(--ink)]">bloom uninstall</code> puts
                  back what was there before.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a href="/install/" className="bl-btn-primary">
                    Full Install Guide
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={release.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bl-btn-ghost"
                  >
                    GitHub Repository
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Bloom's real kitty, then the commands to copy */}
              <div className="lg:col-span-7">
                <div
                  className="flex items-center justify-center overflow-hidden rounded-[24px] bg-[#05070d] bg-cover bg-center p-4 shadow-[0_24px_64px_-16px_rgba(12,23,41,0.28)] sm:p-6"
                  style={{ backgroundImage: "url(/wallpapers/wallpaper-dark.jpg)" }}
                >
                  <LiveTerminal command={currentInstall.code} />
                </div>

                <div className="mt-5 mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["existing", "chroot", "cli"] as const).map((id) => {
                      const active = installMode === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setInstallMode(id);
                            setCopiedInstall(false);
                          }}
                          className="cursor-pointer rounded-full border px-3.5 py-1.5 font-mono-tech text-[11px] font-medium transition-colors"
                          style={{
                            borderColor: active ? "var(--accent)" : "var(--rule-strong)",
                            backgroundColor: active ? "var(--accent)" : "var(--surface)",
                            color: active ? "var(--accent-fg)" : "var(--muted)",
                          }}
                        >
                          {INSTALL_COMMANDS[id].label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyInstall}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 py-1.5 font-mono-tech text-[11px] font-medium text-[var(--ink)] transition hover:border-[var(--accent)]"
                  >
                    {copiedInstall ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedInstall ? "Copied" : "Copy"}
                  </button>
                </div>

                <p className="mt-1 text-[12.5px] text-[var(--muted)]">{currentInstall.caption}</p>
              </div>
            </div>

            {/* Minimal Architectural Footer */}
            <footer className="mt-12 flex flex-col justify-between gap-4 border-t border-[var(--rule)] pt-6 md:flex-row md:items-center">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0b1322] p-1.5">
                  <img
                    src="/brand/little-systems.png"
                    alt="Little Systems"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="font-mono-tech text-[11.5px] text-[var(--ink)]">
                  LITTLE SYSTEMS · BLOOM FOR LINUX v{release.version} · {release.license}
                </span>
              </div>

              <nav
                aria-label="Footer"
                className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-tech text-[11.5px] text-[var(--muted)]"
              >
                <a href="/install/" className="text-inherit no-underline hover:text-[var(--ink)]">
                  Install
                </a>
                <a href="/shortcuts/" className="text-inherit no-underline hover:text-[var(--ink)]">
                  Shortcuts
                </a>
                <a href="/changelog/" className="text-inherit no-underline hover:text-[var(--ink)]">
                  Changelog
                </a>
                <a href="/faq/" className="text-inherit no-underline hover:text-[var(--ink)]">
                  FAQ
                </a>
                <a href="/press/" className="text-inherit no-underline hover:text-[var(--ink)]">
                  Press
                </a>
                <span className="opacity-30">|</span>
                <a
                  href="https://bloom.sehaz.space"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-inherit no-underline hover:text-[var(--ink)]"
                >
                  Windows
                </a>
                <a
                  href="https://bloom-for-mac.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-inherit no-underline hover:text-[var(--ink)]"
                >
                  macOS
                </a>
              </nav>
            </footer>
          </div>
        ),
      },
    ],
    [copiedInstall, currentInstall, handleCopyInstall, heroReady, installMode, jumpWorkspace],
  );

  return (
    <div className="bl-shell">
      {/* Chalk texture for the hero underline */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
      >
        <defs>
          <filter
            id="bl-chalk-stroke"
            filterUnits="userSpaceOnUse"
            x="-6"
            y="-4"
            width="552"
            height="56"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.09 0.42"
              numOctaves="3"
              seed="14"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3.4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <main>
        <TideStage scenes={scenes} jumpRef={jumpRef} />
      </main>
    </div>
  );
}
