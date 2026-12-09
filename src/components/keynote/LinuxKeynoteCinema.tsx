import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  Check,
  Copy,
  Download,
  Monitor,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react";
import release from "../../data/release.json";
import type { LinuxThemeMode, NotchPanelId } from "../../data/linuxDemoData";
import {
  computeStageBlends,
  interpolateCamera,
  KEYNOTE_ACTS,
  KEYNOTE_DURATION_MS,
  resolveAct,
} from "../../lib/keynote";
import { keynoteAudio } from "../../lib/keynoteAudio";
import { clamp01 } from "../../lib/motion";
import { HyprlandDesktop } from "../linux/HyprlandDesktop";
import { InstallDrawer } from "./InstallDrawer";
import { PixarMonochromeLogo } from "./PixarMonochromeLogo";
import { TimelineScrubber } from "./TimelineScrubber";

type SurfacePreviewId = "launcher" | "notifications" | "osd" | "lock" | "session";

const INSTALL_ONE_LINER =
  "git clone https://github.com/little-systems/bloom-dots.git && cd bloom-dots && ./bloom install --dry-run";

export function LinuxKeynoteCinema() {
  const [progress, setProgress] = useState(0);
  const [introSettled, setIntroSettled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const [copiedFinale, setCopiedFinale] = useState(false);

  // Per-act interactive overrides (cleared automatically when scrolling to a new act)
  const [themeOverride, setThemeOverride] = useState<LinuxThemeMode | null>(null);
  const [notchPanelOverride, setNotchPanelOverride] = useState<NotchPanelId | null | undefined>(
    undefined,
  );
  const [floatAllOverride, setFloatAllOverride] = useState<boolean | null>(null);
  const [altTabOverride, setAltTabOverride] = useState<boolean | null>(null);
  const [surfaceOverride, setSurfaceOverride] = useState<SurfacePreviewId | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const scrollAnimRef = useRef<number | null>(null);
  const autoPlayRef = useRef<number | null>(null);
  const lastActIdRef = useRef<string>("intro");

  const { act, localT } = resolveAct(progress);
  const camera = interpolateCamera(progress);
  const blends = computeStageBlends(progress);

  // Reset per-act overrides whenever the user moves into a different chapter
  useEffect(() => {
    if (lastActIdRef.current !== act.id) {
      lastActIdRef.current = act.id;
      setThemeOverride(null);
      setNotchPanelOverride(undefined);
      setFloatAllOverride(null);
      setAltTabOverride(null);
      setSurfaceOverride(null);
    }
  }, [act.id]);

  // If the user scrolls past the intro, settle Hero chrome immediately
  useEffect(() => {
    if (progress > 0.025 && !introSettled) {
      setIntroSettled(true);
    }
  }, [progress, introSettled]);

  // Lock page scroll while fullscreen sandbox or install drawer is open
  useEffect(() => {
    if (sandboxOpen || installOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [sandboxOpen, installOpen]);

  // Support deep links like /?sandbox=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("sandbox") === "1") {
      setIntroSettled(true);
      setSandboxOpen(true);
    }
  }, []);

  // Sync progress with vertical scroll along the 700vh track
  useEffect(() => {
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const next = clamp01(window.scrollY / maxScroll);
      setProgress(next);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const cancelScrollAnim = useCallback(() => {
    if (scrollAnimRef.current !== null) {
      window.cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }
  }, []);

  const scrollToProgress = useCallback(
    (targetProgress: number, durationMs = 680) => {
      const el = trackRef.current;
      if (!el) return;
      cancelScrollAnim();
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const targetY = clamp01(targetProgress) * maxScroll;
      const startY = window.scrollY;
      const delta = targetY - startY;
      if (Math.abs(delta) < 1) return;

      const start = performance.now();
      const step = (now: number) => {
        const t = clamp01((now - start) / durationMs);
        // Smooth quintic ease-in-out matching the Bloom keynote glide
        const eased = t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
        window.scrollTo(0, startY + delta * eased);
        if (t < 1) {
          scrollAnimRef.current = window.requestAnimationFrame(step);
        } else {
          scrollAnimRef.current = null;
        }
      };
      scrollAnimRef.current = window.requestAnimationFrame(step);
    },
    [cancelScrollAnim],
  );

  // Pause auto-play if the user manually wheels or touches
  useEffect(() => {
    const onManual = () => {
      cancelScrollAnim();
      setIsPlaying(false);
    };
    window.addEventListener("wheel", onManual, { passive: true });
    window.addEventListener("touchstart", onManual, { passive: true });
    return () => {
      window.removeEventListener("wheel", onManual);
      window.removeEventListener("touchstart", onManual);
    };
  }, [cancelScrollAnim]);

  // Auto-play tour runner
  useEffect(() => {
    if (!isPlaying || sandboxOpen) {
      if (autoPlayRef.current !== null) {
        window.cancelAnimationFrame(autoPlayRef.current);
        autoPlayRef.current = null;
      }
      return;
    }

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - last));
      last = now;
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const currentP = clamp01(window.scrollY / maxScroll);
      const nextP = currentP + dt / KEYNOTE_DURATION_MS;
      if (nextP >= 0.995) {
        window.scrollTo(0, maxScroll);
        setIsPlaying(false);
        return;
      }
      window.scrollTo(0, nextP * maxScroll);
      autoPlayRef.current = window.requestAnimationFrame(tick);
    };
    autoPlayRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (autoPlayRef.current !== null) {
        window.cancelAnimationFrame(autoPlayRef.current);
        autoPlayRef.current = null;
      }
    };
  }, [isPlaying, sandboxOpen]);

  const handleSelectAct = useCallback(
    (index: number) => {
      const target = KEYNOTE_ACTS[index];
      if (!target) return;
      setIsPlaying(false);
      keynoteAudio.playTap(96 + index * 4, 0.11);
      const dest =
        index === 0 ? 0 : index === KEYNOTE_ACTS.length - 1 ? 0.985 : (target.start + target.end) * 0.5;
      scrollToProgress(dest, 680);
    },
    [scrollToProgress],
  );

  const handleWatchTour = () => {
    setIntroSettled(true);
    keynoteAudio.playTap(112, 0.14);
    if (progress < 0.12) {
      scrollToProgress(0.15, 720);
      window.setTimeout(() => setIsPlaying(true), 740);
    } else {
      setIsPlaying(true);
    }
  };

  const handleTogglePlay = () => {
    setIntroSettled(true);
    keynoteAudio.playTap(106, 0.12);
    if (!isPlaying && progress >= 0.96) {
      window.scrollTo(0, 0);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleToggleSound = () => {
    const next = keynoteAudio.toggle();
    setSoundEnabled(next);
    if (next) keynoteAudio.playTap(118, 0.15);
  };

  const handleOpenSandbox = () => {
    setIsPlaying(false);
    setIntroSettled(true);
    keynoteAudio.playTap(118, 0.16);
    setSandboxOpen(true);
  };

  const handleReplay = () => {
    setIsPlaying(false);
    setIntroSettled(false);
    setPlayKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyFinale = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_ONE_LINER);
      setCopiedFinale(true);
      keynoteAudio.playTap(116, 0.14);
      window.setTimeout(() => setCopiedFinale(false), 1800);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  const chromeVisible = introSettled && !sandboxOpen;

  return (
    <div className="relative min-h-screen bg-black text-white selection:bg-white/20 selection:text-white">
      {/* FIXED MINIMAL TOP BAR */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-3.5 transition-all duration-700 sm:px-7"
        style={{
          opacity: chromeVisible ? 1 : 0,
          transform: chromeVisible ? "translate3d(0,0,0)" : "translate3d(0,-10px,0)",
        }}
      >
        <button
          type="button"
          onClick={() => handleSelectAct(0)}
          className="pointer-events-auto flex cursor-pointer items-center gap-2.5 rounded-full border border-white/[0.09] bg-black/65 py-1.5 pr-3.5 pl-2 text-left backdrop-blur-xl transition hover:border-white/20"
        >
          <img
            src="/brand/bloom-128.png"
            alt="Bloom for Linux"
            className="h-6 w-6 rounded-full object-contain"
          />
          <span className="text-[12.5px] font-semibold tracking-[-0.02em] text-white">
            Bloom <span className="font-normal text-white/50">for Linux</span>
          </span>
          <span className="hidden rounded-full bg-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-white/65 sm:inline">
            v{release.version}
          </span>
        </button>

        <nav className="pointer-events-auto flex items-center gap-1.5 sm:gap-2" aria-label="Primary">
          <a
            href="/install/"
            className="hidden rounded-full px-3 py-1.5 text-[12px] font-medium text-white/65 no-underline transition hover:bg-white/[0.06] hover:text-white md:inline-flex"
          >
            Install
          </a>
          <a
            href="/shortcuts/"
            className="hidden rounded-full px-3 py-1.5 text-[12px] font-medium text-white/65 no-underline transition hover:bg-white/[0.06] hover:text-white lg:inline-flex"
          >
            Shortcuts
          </a>
          <a
            href="/changelog/"
            className="hidden rounded-full px-3 py-1.5 text-[12px] font-medium text-white/65 no-underline transition hover:bg-white/[0.06] hover:text-white lg:inline-flex"
          >
            Changelog
          </a>
          <button
            type="button"
            onClick={handleOpenSandbox}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.09] px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-xl transition hover:bg-white/[0.18]"
          >
            <Monitor className="h-3.5 w-3.5" />
            Try Desktop
          </button>
          <button
            type="button"
            onClick={() => {
              keynoteAudio.playTap(110, 0.12);
              setInstallOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-black transition hover:bg-white/90"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
        </nav>
      </header>

      {/* 700VH PINNED KEYNOTE CINEMA TRACK */}
      <div ref={trackRef} className="relative h-[700vh] w-full">
        <div className="sticky top-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-black">
          {/* Subtle top ambient radial sheen (restrained so monochrome 3D mascot stays crisp) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 48% at 50% 34%, rgba(255,255,255,0.032), transparent 72%)",
            }}
          />

          {/* ACT 01: MONOCHROME 3D PIXAR HERO */}
          {blends.introOpacity > 0.005 && (
            <section
              aria-label="Bloom for Linux introduction"
              className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
              style={{
                opacity: blends.introOpacity,
                pointerEvents: blends.introOpacity > 0.35 ? "auto" : "none",
              }}
            >
              <div className="relative flex flex-col items-center">
                <PixarMonochromeLogo
                  size={112}
                  playKey={playKey}
                  forceSettled={progress > 0.03}
                  onComplete={() => setIntroSettled(true)}
                />

                {/* Hero Chrome — held until Pixar mascot finishes landing */}
                <div
                  className="mt-5 flex max-w-[660px] flex-col items-center transition-all duration-700"
                  style={{
                    opacity: introSettled ? 1 : 0,
                    transform: introSettled ? "translate3d(0,0,0)" : "translate3d(0,18px,0)",
                    pointerEvents: introSettled ? "auto" : "none",
                  }}
                >
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.11] bg-white/[0.04] px-3 py-1 text-[11px] font-medium tracking-[0.04em] text-white/70 uppercase">
                    <span>Arch Linux</span>
                    <span className="text-white/25">·</span>
                    <span>Hyprland</span>
                    <span className="text-white/25">·</span>
                    <span>Quickshell</span>
                  </div>

                  <h1 className="mt-4 text-[clamp(40px,6.5vw,72px)] leading-[1.03] font-semibold tracking-[-0.042em] text-white">
                    Bloom for Linux
                  </h1>

                  <p className="mt-3.5 max-w-[540px] text-[clamp(15px,1.9vw,19px)] leading-[1.48] font-normal tracking-[-0.015em] text-white/60">
                    The official Bloom desktop shell and dotfiles for Arch Linux and Hyprland. A
                    living notch, workspace-aware dock, float-all windows, and one unified theme.
                  </p>

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleWatchTour}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border-0 bg-white px-6 py-3 text-[14px] font-semibold text-black shadow-[0_10px_34px_rgba(255,255,255,0.14)] transition hover:scale-[1.02] hover:bg-white/92"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Watch Tour
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenSandbox}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/18 bg-white/[0.08] px-6 py-3 text-[14px] font-medium text-white backdrop-blur-xl transition hover:scale-[1.02] hover:bg-white/[0.15]"
                    >
                      <Monitor className="h-4 w-4" />
                      Try Desktop
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        keynoteAudio.playTap(110, 0.12);
                        setInstallOpen(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-transparent px-5 py-3 text-[14px] font-medium text-white/75 transition hover:border-white/25 hover:text-white"
                    >
                      <Terminal className="h-4 w-4" />
                      Install v{release.version}
                    </button>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-white/40">
                    <span>Free &amp; Open Source (GPL-3.0)</span>
                    <span>·</span>
                    <span>x86_64 &amp; ARM64</span>
                    <span>·</span>
                    <span>6 Languages</span>
                    <span>·</span>
                    <span>Standalone or beside illogical-impulse</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectAct(1)}
                    className="mt-8 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent text-[11.5px] font-medium text-white/40 transition hover:text-white/75"
                  >
                    <span>Scroll to explore</span>
                    <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ACTS 02–06: LIVE HYPRLAND CINEMA STAGE */}
          {blends.stageOpacity > 0.005 && (
            <div
              className="relative z-10 flex h-full w-full flex-col items-center px-3 pt-14 pb-24 sm:px-6"
              style={{
                opacity: blends.stageOpacity,
                pointerEvents: blends.stageOpacity > 0.25 ? "auto" : "none",
              }}
            >
              <div className="relative flex min-h-0 w-full max-w-[960px] flex-1 items-center justify-center overflow-hidden">
                <HyprlandDesktop
                  mode="cinema"
                  actId={act.id}
                  localT={localT}
                  cameraScale={camera.scale}
                  cameraYPercent={camera.yPercent}
                  themeOverride={themeOverride}
                  notchPanelOverride={notchPanelOverride}
                  floatAllOverride={floatAllOverride}
                  altTabOverride={altTabOverride}
                  surfacePreviewOverride={surfaceOverride}
                  onUserInteract={() => setIsPlaying(false)}
                  onOpenInstall={() => setInstallOpen(true)}
                />
              </div>

              {/* Per-act Interactive Controls + Editorial Caption */}
              {blends.captionOpacity > 0.01 && (
                <div
                  className="pointer-events-auto relative z-30 mt-3 flex w-full max-w-[760px] flex-col items-center px-4 text-center"
                  style={{ opacity: blends.captionOpacity }}
                >
                  {/* Quick interactive switches tailored to each act */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-center gap-1.5">
                    {act.id === "island" &&
                      (
                        [
                          ["command-center", "Command Center"],
                          ["music", "Music + Cava"],
                          ["agents", "Coding Agents"],
                          ["calendar", "Calendar & Timer"],
                          ["devices", "Devices"],
                          ["shelf", "Shelf"],
                        ] as const
                      ).map(([panel, label]) => {
                        const active =
                          (notchPanelOverride !== undefined ? notchPanelOverride : null) === panel;
                        return (
                          <button
                            key={panel}
                            type="button"
                            onClick={() => {
                              setIsPlaying(false);
                              setNotchPanelOverride(panel);
                              keynoteAudio.playTap(104, 0.11);
                            }}
                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                              active
                                ? "border-white/40 bg-white text-black"
                                : "border-white/12 bg-white/[0.05] text-white/70 hover:bg-white/[0.12] hover:text-white"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}

                    {act.id === "hyprland" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setAltTabOverride(false);
                            setFloatAllOverride(false);
                            keynoteAudio.playTap(98, 0.11);
                          }}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            floatAllOverride === false && !altTabOverride
                              ? "border-white/40 bg-white text-black"
                              : "border-white/12 bg-white/[0.05] text-white/70 hover:text-white"
                          }`}
                        >
                          Tiled Workspace
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setAltTabOverride(false);
                            setFloatAllOverride(true);
                            keynoteAudio.playTap(108, 0.12);
                          }}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            floatAllOverride === true && !altTabOverride
                              ? "border-white/40 bg-white text-black"
                              : "border-white/12 bg-white/[0.05] text-white/70 hover:text-white"
                          }`}
                        >
                          Super+Alt+Space · Float All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setFloatAllOverride(true);
                            setAltTabOverride(true);
                            keynoteAudio.playTap(114, 0.12);
                          }}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            altTabOverride === true
                              ? "border-white/40 bg-white text-black"
                              : "border-white/12 bg-white/[0.05] text-white/70 hover:text-white"
                          }`}
                        >
                          Alt+Tab Live Preview
                        </button>
                      </>
                    )}

                    {act.id === "surfaces" &&
                      (
                        [
                          ["launcher", "Prefix Launcher"],
                          ["notifications", "Notifications"],
                          ["osd", "Edge OSD"],
                          ["lock", "Lock Screen"],
                          ["session", "Session Menu"],
                        ] as const
                      ).map(([surface, label]) => (
                        <button
                          key={surface}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setSurfaceOverride(surface);
                            keynoteAudio.playTap(104, 0.11);
                          }}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            surfaceOverride === surface
                              ? "border-white/40 bg-white text-black"
                              : "border-white/12 bg-white/[0.05] text-white/70 hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      ))}

                    {act.id === "theming" &&
                      (["dark", "light", "adaptive", "custom"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setThemeOverride(t);
                            keynoteAudio.playTap(106, 0.11);
                          }}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                            themeOverride === t
                              ? "border-white/40 bg-white text-black"
                              : "border-white/12 bg-white/[0.05] text-white/70 hover:text-white"
                          }`}
                        >
                          {t === "adaptive" ? "Adaptive (Matugen)" : t}
                        </button>
                      ))}

                    {act.id === "desktop" && (
                      <button
                        type="button"
                        onClick={handleOpenSandbox}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.09] px-3 py-1 text-[11px] font-medium text-white transition hover:bg-white/[0.18]"
                      >
                        <Sparkles className="h-3 w-3" />
                        Open Fullscreen Interactive Desktop
                      </button>
                    )}
                  </div>

                  <h2 className="text-[clamp(22px,3vw,34px)] leading-[1.12] font-semibold tracking-[-0.03em] text-white">
                    {act.headline}
                  </h2>
                  <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-relaxed text-white/60 sm:text-[14.5px]">
                    {act.caption}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ACT 07: FINALE CURTAIN */}
          {blends.finaleOpacity > 0.005 && (
            <section
              aria-label="Install Bloom for Linux"
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/92 px-6 text-center backdrop-blur-xl"
              style={{
                opacity: blends.finaleOpacity,
                pointerEvents: blends.finaleOpacity > 0.35 ? "auto" : "none",
              }}
            >
              <img
                src="/brand/bloom-128.png"
                alt="Bloom logo"
                className="h-14 w-14 rounded-2xl bg-white/[0.06] p-2.5"
              />

              <h2 className="mt-5 text-[clamp(34px,5.2vw,58px)] leading-[1.05] font-semibold tracking-[-0.04em] text-white">
                One command on Arch.
              </h2>
              <p className="mt-3 max-w-[540px] text-[15px] leading-relaxed text-white/60 sm:text-[16.5px]">
                Install from an <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-white/90">archinstall</code> chroot
                or your existing desktop — with <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-white/90">--dry-run</code>,{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-white/90">bloom doctor</code>, and automatic rollback.
              </p>

              {/* Copyable one-liner */}
              <div className="mt-6 flex w-full max-w-[660px] items-center justify-between gap-2 rounded-2xl border border-white/[0.12] bg-[#090a0e] px-4 py-3 text-left">
                <code className="truncate font-mono text-[12px] text-emerald-200/95 sm:text-[12.5px]">
                  {INSTALL_ONE_LINER}
                </code>
                <button
                  type="button"
                  onClick={handleCopyFinale}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.07] px-2.5 py-1.5 text-[11.5px] font-medium text-white/85 transition hover:bg-white/[0.15] hover:text-white"
                >
                  {copiedFinale ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedFinale ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleOpenSandbox}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border-0 bg-white px-6 py-3 text-[14px] font-semibold text-black transition hover:bg-white/90"
                >
                  <Monitor className="h-4 w-4" />
                  Enter Live Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setInstallOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/18 bg-white/[0.08] px-6 py-3 text-[14px] font-medium text-white transition hover:bg-white/[0.16]"
                >
                  <Download className="h-4 w-4" />
                  Install Options
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-transparent px-5 py-3 text-[14px] font-medium text-white/70 transition hover:border-white/25 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay Tour
                </button>
              </div>

              {/* Companion pages footer */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] text-white/50">
                <a href="/install/" className="text-white/65 no-underline hover:text-white">
                  Install Guide
                </a>
                <a href="/shortcuts/" className="text-white/65 no-underline hover:text-white">
                  Shortcuts
                </a>
                <a href="/changelog/" className="text-white/65 no-underline hover:text-white">
                  Changelog (v{release.version})
                </a>
                <a href="/faq/" className="text-white/65 no-underline hover:text-white">
                  FAQ
                </a>
                <a href="/press/" className="text-white/65 no-underline hover:text-white">
                  Press Kit
                </a>
                <a
                  href={release.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/65 no-underline hover:text-white"
                >
                  GitHub
                </a>
              </div>

              <div className="mt-5 flex items-center gap-2 text-[11.5px] text-white/35">
                <img
                  src="/brand/little-systems.png"
                  alt="Little Systems"
                  className="h-4 w-4 object-contain opacity-75"
                />
                <span>little systems · Bloom for Windows, macOS &amp; Arch Linux · GPL-3.0</span>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* BOTTOM TIMELINE SCRUBBER */}
      <TimelineScrubber
        activeActId={act.id}
        progress={progress}
        isPlaying={isPlaying}
        soundEnabled={soundEnabled}
        visible={chromeVisible}
        onSelectAct={handleSelectAct}
        onTogglePlay={handleTogglePlay}
        onToggleSound={handleToggleSound}
      />

      {/* FULLSCREEN PLAYABLE BLOOM LINUX SANDBOX (WINDOWS DNA) */}
      {sandboxOpen && (
        <HyprlandDesktop
          mode="sandbox"
          actId={act.id}
          localT={localT}
          cameraScale={1}
          cameraYPercent={0}
          onOpenInstall={() => setInstallOpen(true)}
          onExitSandbox={() => {
            keynoteAudio.playTap(94, 0.12);
            setSandboxOpen(false);
          }}
        />
      )}

      {/* INSTALL & CLI DRAWER */}
      <InstallDrawer open={installOpen} onClose={() => setInstallOpen(false)} />
    </div>
  );
}
