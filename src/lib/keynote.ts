import { clamp01, lerp, smoothRange, smoothstep } from "./motion";

export type KeynoteActId =
  | "intro"
  | "desktop"
  | "island"
  | "hyprland"
  | "surfaces"
  | "theming"
  | "finale";

export interface KeynoteAct {
  index: number;
  id: KeynoteActId;
  shortLabel: string;
  headline: string;
  caption: string;
  start: number;
  end: number;
  camera: {
    scale: number;
    yPercent: number;
  };
}

export const KEYNOTE_DURATION_MS = 48_000;

export const KEYNOTE_ACTS: readonly KeynoteAct[] = [
  {
    index: 0,
    id: "intro",
    shortLabel: "01 Intro",
    headline: "Bloom for Linux",
    caption: "The official Bloom desktop shell and dotfiles for Arch Linux and Hyprland.",
    start: 0.0,
    end: 0.12,
    camera: { scale: 0.96, yPercent: 0 },
  },
  {
    index: 1,
    id: "desktop",
    shortLabel: "02 Desktop",
    headline: "One cohesive Linux desktop.",
    caption:
      "A living notch at the top, a workspace-aware dock below, and rounded screen corners on Quickshell.",
    start: 0.12,
    end: 0.26,
    camera: { scale: 1.02, yPercent: 0 },
  },
  {
    index: 2,
    id: "island",
    shortLabel: "03 The Island",
    headline: "Everything within reach of the notch.",
    caption:
      "Command Center, PipeWire music with Cava, Claude/Codex/OpenCode agents, calendar, timer, and Shelf.",
    start: 0.26,
    end: 0.42,
    camera: { scale: 1.46, yPercent: 12 },
  },
  {
    index: 3,
    id: "hyprland",
    shortLabel: "04 Windows",
    headline: "Float all. Switch with Alt+Tab.",
    caption:
      "Toggle every window between tiled and remembered floating geometry, drag with grab handles, or 3-finger swipe.",
    start: 0.42,
    end: 0.58,
    camera: { scale: 1.12, yPercent: 1 },
  },
  {
    index: 4,
    id: "surfaces",
    shortLabel: "05 Surfaces",
    headline: "Search, notifications, and system surfaces.",
    caption:
      "Prefix launcher with AI chat & clipboard, corner notification stack, edge OSDs, lock screen, and Super+/ cheatsheet.",
    start: 0.58,
    end: 0.74,
    camera: { scale: 1.14, yPercent: 2 },
  },
  {
    index: 5,
    id: "theming",
    shortLabel: "06 Theming",
    headline: "One theme across every app.",
    caption:
      "Dark, Light, Custom, and Matugen Adaptive palettes sync GTK, Qt, Kitty fastfetch, Hyprland borders, and SDDM.",
    start: 0.74,
    end: 0.89,
    camera: { scale: 1.06, yPercent: 0 },
  },
  {
    index: 6,
    id: "finale",
    shortLabel: "07 Install",
    headline: "One command on Arch.",
    caption:
      "Install from archinstall chroot or an existing system — with --dry-run, bloom doctor, and automatic rollback.",
    start: 0.89,
    end: 1.0,
    camera: { scale: 0.98, yPercent: 0 },
  },
] as const;

export const ACT_FOCUS_WIDTH: Record<KeynoteActId, number> = {
  intro: 960,
  desktop: 860,
  island: 500,
  hyprland: 820,
  surfaces: 760,
  theming: 840,
  finale: 960,
};

export const ACT_FOCUS_HEIGHT: Record<KeynoteActId, number> = {
  intro: 540,
  desktop: 520,
  island: 320,
  hyprland: 480,
  surfaces: 460,
  theming: 500,
  finale: 540,
};

export function resolveAct(progress: number): { act: KeynoteAct; localT: number } {
  const p = clamp01(progress);
  for (let i = KEYNOTE_ACTS.length - 1; i >= 0; i--) {
    const a = KEYNOTE_ACTS[i];
    if (p >= a.start) {
      const span = Math.max(0.0001, a.end - a.start);
      return { act: a, localT: clamp01((p - a.start) / span) };
    }
  }
  return { act: KEYNOTE_ACTS[0], localT: 0 };
}

export function interpolateCamera(progress: number): { scale: number; yPercent: number } {
  const p = clamp01(progress);
  const centers = KEYNOTE_ACTS.map((a) => ({
    t: (a.start + a.end) / 2,
    scale: a.camera.scale,
    yPercent: a.camera.yPercent,
  }));

  if (p <= centers[0].t) return { scale: centers[0].scale, yPercent: centers[0].yPercent };
  const last = centers[centers.length - 1];
  if (p >= last.t) return { scale: last.scale, yPercent: last.yPercent };

  for (let i = 0; i < centers.length - 1; i++) {
    const a = centers[i];
    const b = centers[i + 1];
    if (p >= a.t && p <= b.t) {
      const u = smoothstep((p - a.t) / (b.t - a.t));
      return {
        scale: lerp(a.scale, b.scale, u),
        yPercent: lerp(a.yPercent, b.yPercent, u),
      };
    }
  }
  return { scale: 1, yPercent: 0 };
}

export function computeStageBlends(progress: number) {
  const p = clamp01(progress);
  const introOpacity = 1 - smoothRange(p, 0.085, 0.13);
  const finaleOpacity = smoothRange(p, 0.925, 0.965);
  const stageIn = smoothRange(p, 0.1, 0.145);
  const stageOut = 1 - smoothRange(p, 0.91, 0.955);
  const stageOpacity = stageIn * stageOut;
  const captionIn = smoothRange(p, 0.115, 0.155);
  const captionOut = 1 - smoothRange(p, 0.905, 0.945);
  const captionOpacity = captionIn * captionOut;

  return {
    introOpacity,
    stageOpacity,
    captionOpacity,
    finaleOpacity,
  };
}
