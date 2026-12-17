import { useEffect, useRef, useState, type ReactNode } from "react";

export interface TideScene {
  id: string;
  bg: string;
  /** Subtle flat foam whisper along the curving leading edge ONLY while actively washing in */
  foamColor: string;
  content: ReactNode;
}

const DIRECT_JUMP_MS = 1400;

function showJumpScrollbar(show: boolean) {
  const root = document.documentElement;
  if (show) {
    delete root.dataset.tideJump;
    root.style.removeProperty("--tide-scrollbar-width");
  } else {
    root.style.setProperty("--tide-scrollbar-width", `${window.innerWidth - root.clientWidth}px`);
    root.dataset.tideJump = "";
  }
}

export type JumpToScene = (id: string, behavior?: "smooth" | "direct") => void;

interface TideStageProps {
  scenes: TideScene[];
  /** Imperative ref so Hero buttons can glide smoothly to any scene id */
  jumpRef: React.MutableRefObject<JumpToScene | null>;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smootherstep = (t: number) => {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
};

/**
 * Generates an organic undulating sea-wave shoreline SVG path in normalized
 * objectBoundingBox coordinates (x: 0..1, y: 0..1) that rises from the bottom
 * edge (y = 1.12) across the viewport to the top edge (y = -0.14) as p goes 0 -> 1.
 * Wave amplitude swells naturally mid-wash and flattens calmly as the tide settles.
 */
function buildWaveEdge(p: number, timeSec: number, seed: number): {
  clipD: string;
  foamD: string;
} {
  const yBase = 1.12 - p * 1.28;
  // Bell envelope: curves organically while crossing the screen, flattens gently at both ends
  const env = Math.sin(p * Math.PI);
  const amp = env * 0.085;
  const dir = seed % 2 === 0 ? 1 : -1;
  const phase = p * 4.2 * dir + timeSec * 1.35 * dir + seed * 1.7;

  const yAt = (x: number) => {
    const primary = Math.sin(x * Math.PI * 2.1 + phase) * amp;
    const secondary = Math.cos(x * Math.PI * 3.7 - phase * 0.72 + seed) * amp * 0.42;
    // Slight central surge so the wave washes forward like water rolling up a shore
    const centerSurge = -Math.sin(x * Math.PI) * amp * 0.55;
    return yBase + primary + secondary + centerSurge;
  };

  // Sample 8 smooth points across x: 0 -> 1 and connect with Catmull-Rom-like quadratic/cubic fluidity
  const cols = 8;
  const pts: [number, number][] = [];
  for (let i = 0; i <= cols; i++) {
    const x = i / cols;
    pts.push([x, yAt(x)]);
  }

  let topCurve = `M ${pts[0][0].toFixed(4)} ${pts[0][1].toFixed(4)}`;
  for (let i = 0; i < cols; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(cols, i + 2)];

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    topCurve += ` C ${cp1x.toFixed(4)} ${cp1y.toFixed(4)}, ${cp2x.toFixed(4)} ${cp2y.toFixed(4)}, ${p2[0].toFixed(4)} ${p2[1].toFixed(4)}`;
  }

  const clipD = `${topCurve} L 1 1.25 L 0 1.25 Z`;

  // Thin organic foam crest hugging just above the leading edge while washing in
  const foamOffset = 0.018 * env;
  let foamD = `M ${pts[0][0].toFixed(4)} ${(pts[0][1] - foamOffset * 0.7).toFixed(4)}`;
  for (let i = 0; i < cols; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(cols, i + 2)];

    const off1 = foamOffset * (0.75 + 0.45 * Math.sin(p1[0] * Math.PI * 2 + phase));
    const off2 = foamOffset * (0.75 + 0.45 * Math.sin(p2[0] * Math.PI * 2 + phase));

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] - off1 + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - off2 - (p3[1] - p1[1]) / 6;

    foamD += ` C ${cp1x.toFixed(4)} ${cp1y.toFixed(4)}, ${cp2x.toFixed(4)} ${cp2y.toFixed(4)}, ${p2[0].toFixed(4)} ${(p2[1] - off2).toFixed(4)}`;
  }
  foamD += ` L 1 1.25 L 0 1.25 Z`;

  return { clipD, foamD };
}

/**
 * Pinned 100svh Sea-Wave Transition Stage:
 * Zero decorative separator bands and zero traditional vertical block scrolling on desktop.
 * Each section stays calmly pinned in place while the next section ITSELF washes over
 * the viewport behind an organic, live-rippling sea-wave clip shoreline driven smoothly
 * by damped scroll momentum. Falls back cleanly to natural flow on narrow mobile viewports
 * or when prefers-reduced-motion is enabled.
 */
export function TideStage({ scenes, jumpRef }: TideStageProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const directJump = useRef<{
    from: number;
    to: number;
    target: HTMLElement;
    startY: number;
    startedAt: number;
  } | null>(null);
  const wakeStage = useRef<(() => void) | null>(null);
  const mobileWrapRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const innerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const clipPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const foamPathRefs = useRef<(SVGPathElement | null)[]>([]);
  const foamWrapRefs = useRef<(SVGSVGElement | null)[]>([]);
  const scenesRef = useRef(scenes);
  scenesRef.current = scenes;
  const sceneCount = scenes.length;

  const [pinnedMode, setPinnedMode] = useState(() => {
    if (typeof window === "undefined") return true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return !reduced && window.innerWidth >= 768 && window.innerHeight >= 640;
  });

  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setPinnedMode(!reduced && window.innerWidth >= 768 && window.innerHeight >= 640);
    };
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, []);

  // Expose jump-to-scene navigation for the hero buttons.
  useEffect(() => {
    jumpRef.current = (id, behavior = "smooth") => {
      const idx = scenes.findIndex((s) => s.id === id);
      if (idx < 0) return;
      const target = document.getElementById(id);
      if (!target) return;
      const scrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
      if (!pinnedMode) {
        target.scrollIntoView({ behavior: scrollBehavior, block: "start" });
        if (behavior === "direct") target.focus({ preventScroll: true });
        return;
      }
      const stepPx = Math.round((window.innerHeight || 900) * 1.15);
      const from = Math.round(window.scrollY / stepPx);
      if (behavior === "direct" && from < idx) {
        directJump.current = { from, to: idx, target, startY: window.scrollY, startedAt: performance.now() };
        showJumpScrollbar(false);
        wakeStage.current?.();
        return;
      }
      directJump.current = null;
      showJumpScrollbar(true);
      window.scrollTo({ top: idx * stepPx, behavior: scrollBehavior });
    };
    return () => {
      jumpRef.current = null;
    };
  }, [scenes, pinnedMode, jumpRef]);

  // Mobile / reduced-motion fallback: mark sections entered as they enter viewport
  useEffect(() => {
    if (pinnedMode) return;
    const wrap = mobileWrapRef.current;
    if (!wrap) return;
    const els = Array.from(wrap.querySelectorAll<HTMLElement>("[data-tide-scene]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => {
        el.dataset.tideEntered = "true";
      });
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.tideEntered = "true";
          }
        }
      },
      { threshold: 0.22 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pinnedMode, sceneCount]);

  // Zero-rerender 60fps damped tide transition loop (auto-pauses at rest when no wave is active)
  useEffect(() => {
    if (!pinnedMode) return;

    const count = sceneCount;
    const maxIdx = count - 1;
    let smoothPos = 0;
    let rafId = 0;
    let lastTs = performance.now();
    const originTs = lastTs;
    let initialized = false;

    const getStepPx = () => Math.round((window.innerHeight || 900) * 1.15);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = (now - originTs) / 1000;

      const stepPx = getStepPx();
      const jump = directJump.current;
      // Follow one continuous tide at the normal scene scale, regardless of
      // how many scenes the hero skips. The shoreline already eases in/out.
      const jumpProgress = jump ? clamp01((now - jump.startedAt) / DIRECT_JUMP_MS) : 0;
      if (jump) {
        window.scrollTo({
          top: jump.startY + (jump.to * stepPx - jump.startY) * jumpProgress,
          behavior: "instant",
        });
      }
      const rawPos = clamp(window.scrollY / Math.max(1, stepPx), 0, maxIdx);

      if (!initialized || jump) {
        smoothPos = rawPos;
        initialized = true;
      } else {
        const alpha = 1 - Math.exp(-dt * 7.4);
        smoothPos += (rawPos - smoothPos) * alpha;
      }

      const delta = Math.abs(rawPos - smoothPos);
      const baseIdx = Math.min(maxIdx, Math.floor(smoothPos));
      const frac = smoothPos - baseIdx;
      const activeIdx = jump ? (jumpProgress < 0.5 ? jump.from : jump.to) : Math.round(smoothPos);

      let anyMidWave = false;

      for (let i = 0; i < count; i++) {
        const layer = layerRefs.current[i];
        const inner = innerRefs.current[i];
        const clipPathEl = clipPathRefs.current[i];
        const foamPathEl = foamPathRefs.current[i];
        const foamWrapEl = foamWrapRefs.current[i];
        if (!layer || !inner) continue;

        const isInteractive = i === activeIdx;
        layer.style.pointerEvents = isInteractive ? "auto" : "none";

        // During a direct jump, the destination wave replaces the current
        // scene while the document scrolls underneath. Skip the other layers.
        if (jump && i !== jump.from && i !== jump.to) {
          layer.style.visibility = "hidden";
          if (foamWrapEl) foamWrapEl.style.opacity = "0";
          continue;
        }
        const scenePos = jump
          ? (i === jump.from ? i + jumpProgress : i - 1 + jumpProgress)
          : smoothPos;

        if (i === 0) {
          // Base Hero scene stays calmly pinned beneath Scene 1's incoming wave
          const outP = smootherstep(clamp01((scenePos - 0.04) / 0.92));
          if (scenePos >= 0.995) {
            layer.style.visibility = "hidden";
          } else {
            layer.style.visibility = "visible";
            layer.style.clipPath = "none";
            const scale = 1 - 0.032 * outP;
            const ty = -14 * outP;
            inner.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
            inner.style.opacity = (1 - 0.35 * outP).toFixed(3);
          }
          continue;
        }

        // Incoming progress for scene i (washing over scene i - 1)
        const rawIn = clamp01(scenePos - (i - 1));
        const pIn = smootherstep((rawIn - 0.04) / 0.92);

        // Outgoing progress for scene i (when scene i + 1 begins washing over it)
        const rawOut = i < maxIdx ? clamp01(scenePos - i) : 0;
        const pOut = smootherstep((rawOut - 0.04) / 0.92);

        if (pIn <= 0.001 || pOut >= 0.999) {
          layer.style.visibility = "hidden";
          if (foamWrapEl) foamWrapEl.style.opacity = "0";
          // Reset heading draw when scrolled completely back above this scene so re-entry replays cleanly
          if (pIn <= 0.001 && layer.dataset.tideEntered === "true") {
            layer.dataset.tideEntered = "false";
          }
          continue;
        }

        layer.style.visibility = "visible";

        // Trigger handwriting text reveal right as the incoming wave lifts past the heading area
        if (pIn >= 0.34 && layer.dataset.tideEntered !== "true") {
          layer.dataset.tideEntered = "true";
        }

        if (pIn >= 0.999) {
          // Fully arrived on shore: unclipped native layer, calmly receding only as next wave arrives
          layer.style.clipPath = "none";
          if (foamWrapEl) foamWrapEl.style.opacity = "0";
          const scale = 1 - 0.028 * pOut;
          const ty = -12 * pOut;
          inner.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          inner.style.opacity = (1 - 0.32 * pOut).toFixed(3);
        } else {
          // Actively washing onto shore behind a live undulating sea-wave shoreline!
          anyMidWave = true;
          const { clipD, foamD } = buildWaveEdge(pIn, timeSec, i);
          if (clipPathEl) clipPathEl.setAttribute("d", clipD);
          if (foamPathEl) foamPathEl.setAttribute("d", foamD);
          layer.style.clipPath = `url(#bl-tide-clip-${i})`;

          if (foamWrapEl) {
            const foamAlpha = Math.sin(pIn * Math.PI) * 0.85;
            foamWrapEl.style.opacity = foamAlpha.toFixed(3);
          }

          // Inner content buoys softly at full contrast inside the incoming tide (zero gray washout)
          const lift = (1 - pIn) * 26;
          const scale = 0.98 + 0.02 * pIn;
          inner.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
          inner.style.opacity = "1";
        }
      }

      if (jump && jumpProgress >= 1) {
        cancelJump();
        jump.target.focus({ preventScroll: true });
      }

      // Keep smooth browser chrome / overscroll tint synced to current settled base scene
      const activeScene = scenesRef.current[activeIdx];
      if (activeScene) {
        document.documentElement.style.backgroundColor = activeScene.bg;
        document.body.style.backgroundColor = activeScene.bg;
      }

      // Keep animating while damping or while a wave crest is actively visible on screen
      const midTransition = frac > 0.02 && frac < 0.98;
      if (directJump.current || delta > 0.0006 || anyMidWave || midTransition) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeStage.current = wake;
    const cancelJump = () => {
      directJump.current = null;
      showJumpScrollbar(true);
    };
    window.addEventListener("wheel", cancelJump, { passive: true });
    window.addEventListener("touchstart", cancelJump, { passive: true });
    tick(performance.now());
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake, { passive: true });

    return () => {
      window.removeEventListener("wheel", cancelJump);
      window.removeEventListener("touchstart", cancelJump);
      cancelJump();
      wakeStage.current = null;
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pinnedMode, sceneCount]);

  if (!pinnedMode) {
    // Graceful natural mobile / reduced-motion flow (zero decorative dividers, zero clipping)
    return (
      <div ref={mobileWrapRef}>
        {scenes.map((scene, i) => (
          <section
            key={scene.id}
            id={scene.id}
            tabIndex={-1}
            data-tide-scene={i}
            data-tide-entered={i === 0 ? "true" : "false"}
            style={{ backgroundColor: scene.bg }}
            className="min-h-[100svh] w-full"
          >
            {scene.content}
          </section>
        ))}
      </div>
    );
  }

  // Runway height = 100svh viewport + 1.15svh per transition
  const totalRunwayVh = 100 + (scenes.length - 1) * 115;

  return (
    <div
      ref={runwayRef}
      data-tide-runway
      className="relative w-full"
      style={{ height: `${totalRunwayVh}svh` }}
    >
      {/* Hidden SVG normalized objectBoundingBox sea-wave clipPaths (one per incoming scene) */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
      >
        <defs>
          {scenes.map((scene, i) =>
            i === 0 ? null : (
              <clipPath
                key={scene.id}
                id={`bl-tide-clip-${i}`}
                clipPathUnits="objectBoundingBox"
              >
                <path
                  ref={(el) => {
                    clipPathRefs.current[i] = el;
                  }}
                  d="M 0 1 L 1 1 L 1 1 L 0 1 Z"
                />
              </clipPath>
            ),
          )}
        </defs>
      </svg>

      {/* Single Pinned 100svh Full-Screen Stage — scenes wash over each other like sea waves */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {scenes.map((scene, i) => (
          <div key={scene.id} className="contents">
            {/* Transient flat foam swell hugging ONLY the moving leading wave rim while washing */}
            {i > 0 && (
              <svg
                ref={(el) => {
                  foamWrapRefs.current[i] = el;
                }}
                viewBox="0 0 1 1"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
                style={{ zIndex: i * 2 }}
              >
                <path
                  ref={(el) => {
                    foamPathRefs.current[i] = el;
                  }}
                  d="M 0 1 L 1 1 L 1 1 L 0 1 Z"
                  fill={scene.foamColor}
                />
              </svg>
            )}

            {/* Actual Full-Viewport Scene Layer */}
            <section
              id={scene.id}
              tabIndex={-1}
              ref={(el) => {
                layerRefs.current[i] = el as HTMLDivElement | null;
              }}
              data-tide-scene={i}
              className="absolute inset-0 flex h-full w-full items-center justify-center overflow-hidden"
              style={{
                backgroundColor: scene.bg,
                zIndex: i * 2 + 1,
                visibility: i === 0 ? "visible" : "hidden",
              }}
            >
              <div
                ref={(el) => {
                  innerRefs.current[i] = el;
                }}
                className="flex h-full w-full items-center justify-center will-change-transform"
              >
                {scene.content}
              </div>
            </section>
          </div>
        ))}
      </div>
    </div>
  );
}
