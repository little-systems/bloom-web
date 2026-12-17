import { useEffect, useRef, type CSSProperties } from "react";

const letters = Array.from("BLOOM");

const REST_WEIGHT = 680;
const REST_WIDTH = 98;
const REST_AXES = `"wght" ${REST_WEIGHT}, "wdth" ${REST_WIDTH}, "ital" 0`;

function parseCssTimeMs(raw: string, fallbackMs: number): number {
  const trimmed = raw.trim();
  const value = Number.parseFloat(trimmed);
  if (!Number.isFinite(value) || value <= 0) return fallbackMs;
  if (trimmed.endsWith("ms")) return value;
  if (trimmed.endsWith("s")) return value * 1000;
  return value;
}

interface TextPressureProps {
  introReady?: boolean;
}

export function TextPressure({ introReady = true }: TextPressureProps) {
  const lineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const line = lineRef.current;
    if (!line) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const glyphs = Array.from(line.querySelectorAll<HTMLElement>(".bl-pressure-glyph"));
    const cursor = { x: 0, y: 0 };
    const springs = glyphs.map(() => ({ value: 0, velocity: 0 }));
    let frame = 0;
    let hasPointer = false;
    let lastFrame = 0;
    let introFinished = reducedMotion.matches;
    let introTimer = 0;

    if (!introFinished && introReady) {
      const durationMs = parseCssTimeMs(
        getComputedStyle(line).getPropertyValue("--hero-intro-duration"),
        900,
      );
      introTimer = window.setTimeout(() => {
        introFinished = true;
        wake();
      }, durationMs);
    }

    function animate(now: number) {
      frame = 0;
      if (!line || reducedMotion.matches) return;

      const elapsed = lastFrame ? Math.min((now - lastFrame) / 1000, 0.032) : 1 / 60;
      lastFrame = now;
      const { left, right, top, bottom, width } = line.getBoundingClientRect();
      const radius = width / 2;
      if (!radius) return;
      const edgeDistance = Math.hypot(
        Math.max(left - cursor.x, cursor.x - right, 0),
        Math.max(top - cursor.y, cursor.y - bottom, 0),
      );
      const engagement = Math.max(0, 1 - edgeDistance / 120);
      const targets = glyphs.map((glyph) => {
        const rect = glyph.getBoundingClientRect();
        const distance = Math.hypot(cursor.x - rect.x - rect.width / 2, cursor.y - (top + bottom) / 2);
        const pressure = Math.max(0, 1 - distance / radius);
        return (2 * pressure - 1) * engagement;
      });
      const steps = Math.max(1, Math.ceil(elapsed * 120));
      const dt = elapsed / steps;
      let moving = false;
      glyphs.forEach((glyph, index) => {
        const spring = springs[index];
        const target = targets[index];
        for (let step = 0; step < steps; step++) {
          spring.velocity += (230 * (target - spring.value) - 12 * spring.velocity) * dt;
          spring.value += spring.velocity * dt;
        }
        if (Math.abs(target - spring.value) < 0.002 && Math.abs(spring.velocity) < 0.015) {
          spring.value = target;
          spring.velocity = 0;
        } else moving = true;
        const width = Math.min(151, REST_WIDTH + 52 * spring.value).toFixed(2);
        const weight = Math.min(1000, Math.max(100, REST_WEIGHT - 440 * spring.value)).toFixed(2);
        glyph.style.setProperty("--pressure-axes", `"wght" ${weight}, "wdth" ${width}, "ital" 0`);
        glyph.style.setProperty("--pressure-lift", `${(-6 * Math.max(0, spring.value)).toFixed(2)}px`);
      });
      if (moving) wake();
      else lastFrame = 0;
    }

    function wake() {
      if (hasPointer && introFinished && !frame && !reducedMotion.matches) {
        frame = requestAnimationFrame(animate);
      }
    }

    function move(x: number, y: number) {
      hasPointer = true;
      cursor.x = x;
      cursor.y = y;
      wake();
    }

    function mouseMove(event: MouseEvent) {
      move(event.clientX, event.clientY);
    }

    function touchMove(event: TouchEvent) {
      const touch = event.touches[0];
      if (touch) move(touch.clientX, touch.clientY);
    }

    function motionChange() {
      if (reducedMotion.matches) {
        glyphs.forEach((glyph, index) => {
          glyph.style.removeProperty("--pressure-axes");
          glyph.style.removeProperty("--pressure-lift");
          springs[index].value = 0;
          springs[index].velocity = 0;
        });
        lastFrame = 0;
      } else wake();
    }

    window.addEventListener("mousemove", mouseMove);
    window.addEventListener("touchmove", touchMove, { passive: true });
    window.addEventListener("resize", wake);
    reducedMotion.addEventListener("change", motionChange);
    document.fonts.ready.then(() => {
      if (line.isConnected) wake();
    });
    wake();

    return () => {
      window.clearTimeout(introTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", mouseMove);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("resize", wake);
      reducedMotion.removeEventListener("change", motionChange);
    };
  }, [introReady]);

  return (
    <span className="bl-hero-name">
      <span className="sr-only">BLOOM</span>
      <span
        ref={lineRef}
        className="bl-pressure-line"
        style={{ "--pressure-rest-axes": REST_AXES } as CSSProperties}
        aria-hidden="true"
      >
        {letters.map((char, index) => (
          <span className="bl-pressure-glyph" key={index}>{char}</span>
        ))}
      </span>
    </span>
  );
}
