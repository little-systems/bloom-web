// Shared pieces for the live Bloom components: the shell's icons, its
// compositor blur and its springs. Every size comes from the shell's own
// tokens (src/vendor/bloom-shell/common/tokens.js), never retyped.
import type { CSSProperties } from "react";
import { svg } from "../vendor/bloom-shell/common/icons.js";

const ICONS = svg as Record<string, string>;

/** One of the shell's icons, drawn from the same SVG the shell draws. */
export function Icon({
  name,
  size,
  color,
  style,
}: {
  name: string;
  size: number;
  color?: string;
  style?: CSSProperties;
}) {
  const markup = ICONS[name] ?? ICONS["file"];
  return (
    <span
      className="bloom-icon"
      aria-hidden="true"
      style={{ width: size, height: size, color, ...style }}
      // The markup is the shell's own vendored icon set, not user input.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

