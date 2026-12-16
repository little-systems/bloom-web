import { useId } from "react";

interface SectionHandHeadingProps {
  kicker: string;
  lines: [string, string];
  align?: "center" | "left";
}

/**
 * Reusable handwriting section heading matching the Hero's COD MW4 field-note aesthetic:
 * - Kicker in `Nothing You Could Do` drawn smoothly by a nimble ballpoint stroke mask
 * - 2-line main heading in `Permanent Marker` drawn line-by-line with separate zero-bleed
 *   SVG stroke masks (`pathLength={100}`), triggered cleanly by `[data-tide-entered="true"]`
 *   right as the incoming sea wave washes the section into view.
 */
export function SectionHandHeading({
  kicker,
  lines,
  align = "center",
}: SectionHandHeadingProps) {
  const uid = useId().replace(/:/g, "");
  const isLeft = align === "left";

  const kMaskId = `bl-sec-k-${uid}`;
  const l1MaskId = `bl-sec-l1-${uid}`;
  const l2MaskId = `bl-sec-l2-${uid}`;

  // Generous viewBox widths so even the longest 25-char line never clips on any screen
  const titleW = isLeft ? 460 : 740;
  const titleH = isLeft ? 126 : 116;
  const titleFontSize = isLeft ? 50 : 42;
  const line1Y = isLeft ? 50 : 46;
  const line2Y = isLeft ? 110 : 100;
  const titleX = isLeft ? 6 : titleW / 2;
  const anchor = isLeft ? "start" : "middle";

  const kickerW = isLeft ? 440 : 560;
  const kickerX = isLeft ? 4 : kickerW / 2;

  return (
    <div className={isLeft ? "text-left" : "text-center"}>
      {/* 1. Handwritten ballpoint kicker */}
      <div className={`origin-center -rotate-[0.8deg] ${isLeft ? "origin-left" : ""}`}>
        <svg
          viewBox={`0 0 ${kickerW} 38`}
          fill="none"
          aria-hidden="true"
          className={`block h-auto w-full overflow-visible ${
            isLeft ? "max-w-[360px]" : "mx-auto max-w-[460px]"
          }`}
        >
          <defs>
            <mask id={kMaskId} maskUnits="userSpaceOnUse">
              <rect width={kickerW} height="38" fill="black" />
              <path
                d={`M -12 22 C ${Math.round(kickerW * 0.2)} 8, ${Math.round(kickerW * 0.4)} 30, ${Math.round(kickerW * 0.6)} 18 C ${Math.round(kickerW * 0.8)} 8, ${Math.round(kickerW * 0.92)} 28, ${kickerW + 12} 18`}
                stroke="white"
                strokeWidth="48"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-sec-kicker-draw"
              />
            </mask>
          </defs>
          <g mask={`url(#${kMaskId})`}>
            <text
              x={kickerX}
              y="28"
              textAnchor={anchor}
              fill="var(--faint)"
              stroke="var(--faint)"
              strokeWidth="0.4"
              fontFamily="var(--font-script)"
              fontSize="24"
              letterSpacing="0.35"
            >
              {kicker}
            </text>
          </g>
        </svg>
      </div>

      {/* 2. Main 2-line Permanent Marker heading drawn stroke-by-stroke */}
      <h2
        aria-label={`${lines[0]} ${lines[1]}`}
        className={`mt-2 block ${isLeft ? "origin-left" : "mx-auto origin-center"}`}
        style={{ transform: "rotate(-0.6deg) skewX(-3deg) scaleY(0.94)" }}
      >
        <svg
          viewBox={`0 0 ${titleW} ${titleH}`}
          fill="none"
          aria-hidden="true"
          className={`block h-auto w-full overflow-visible ${
            isLeft ? "max-w-[440px]" : "mx-auto max-w-[680px]"
          }`}
        >
          <defs>
            <mask id={l1MaskId} maskUnits="userSpaceOnUse">
              <rect width={titleW} height={titleH} fill="black" />
              <path
                d={`M -16 ${line1Y - 14} C ${Math.round(titleW * 0.25)} ${line1Y - 18}, ${Math.round(titleW * 0.55)} ${line1Y - 10}, ${Math.round(titleW * 0.8)} ${line1Y - 16} S ${titleW - 20} ${line1Y - 12}, ${titleW + 16} ${line1Y - 14}`}
                stroke="white"
                strokeWidth="70"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-sec-line1-draw"
              />
            </mask>
            <mask id={l2MaskId} maskUnits="userSpaceOnUse">
              <rect width={titleW} height={titleH} fill="black" />
              <path
                d={`M -16 ${line2Y - 14} C ${Math.round(titleW * 0.25)} ${line2Y - 18}, ${Math.round(titleW * 0.55)} ${line2Y - 10}, ${Math.round(titleW * 0.8)} ${line2Y - 16} S ${titleW - 20} ${line2Y - 12}, ${titleW + 16} ${line2Y - 14}`}
                stroke="white"
                strokeWidth="70"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                className="bl-sec-line2-draw"
              />
            </mask>
          </defs>

          <g mask={`url(#${l1MaskId})`}>
            <text
              x={titleX}
              y={line1Y}
              textAnchor={anchor}
              fill="var(--ink)"
              fontFamily="var(--font-marker)"
              fontSize={titleFontSize}
              letterSpacing="0.6"
            >
              {lines[0].toUpperCase()}
            </text>
          </g>

          <g mask={`url(#${l2MaskId})`}>
            <text
              x={titleX}
              y={line2Y}
              textAnchor={anchor}
              fill="var(--ink)"
              fontFamily="var(--font-marker)"
              fontSize={titleFontSize}
              letterSpacing="0.6"
            >
              {lines[1].toUpperCase()}
            </text>
          </g>
        </svg>
      </h2>
    </div>
  );
}
