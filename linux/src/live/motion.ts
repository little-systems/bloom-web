// Shared helpers for the live components: the compositor blur, the shell's
// springs in framer-motion terms, and Bloom's accent.
// Hyprland blurs what is behind each Bloom surface (hypr/desktop.lua: size 6,
// passes 2, contrast 0.89). COMPOSITOR_BLUR is the browser's nearest match.
import type { CSSProperties } from "react";

export const COMPOSITOR_BLUR: CSSProperties = {
  backdropFilter: "blur(12px) contrast(0.89)",
  WebkitBackdropFilter: "blur(12px) contrast(0.89)",
};

type ShellSpring = { stiffness: number; damping: number; mass?: number };

/** A shell spring (framer-motion parameters) as a motion transition. */
export function spring(s: ShellSpring) {
  return { type: "spring" as const, stiffness: s.stiffness, damping: s.damping, mass: s.mass ?? 1 };
}

/** rgba() of the accent at an alpha, as the shell's Qt.rgba(accent, a). */
export function accentAlpha(alpha: number) {
  return `rgba(0, 122, 255, ${alpha})`;
}
