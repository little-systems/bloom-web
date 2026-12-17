import { useEffect, useRef, useState } from "react";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

/**
 * Flood-fills exterior transparent pixels from the canvas border so we get
 * an exact 1:1 solid silhouette of /brand/bloom-logo.png with interior eye
 * cutouts filled cleanly — letting us animate the real eyes live in 2D.
 */
function buildFlatLogoCanvases(img: HTMLImageElement) {
  const size = 512;
  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = size;
  srcCanvas.height = size;
  const sctx = srcCanvas.getContext("2d")!;
  sctx.drawImage(img, 0, 0, size, size);
  const src = sctx.getImageData(0, 0, size, size).data;

  // Exterior flood-fill
  const outside = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;
  const push = (x: number, y: number) => {
    const idx = y * size + x;
    if (outside[idx] || src[idx * 4 + 3] >= 128) return;
    outside[idx] = 1;
    queue[tail++] = idx;
  };
  for (let x = 0; x < size; x++) {
    push(x, 0);
    push(x, size - 1);
  }
  for (let y = 0; y < size; y++) {
    push(0, y);
    push(size - 1, y);
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx / size) | 0;
    if (x > 0) push(x - 1, y);
    if (x + 1 < size) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y + 1 < size) push(x, y + 1);
  }

  // 1) Crisp flat chalk-white solid body (#f4f8ff) with soft anti-aliased edge
  const bodyCanvas = document.createElement("canvas");
  bodyCanvas.width = size;
  bodyCanvas.height = size;
  const bctx = bodyCanvas.getContext("2d")!;
  const bodyImg = bctx.createImageData(size, size);
  const bd = bodyImg.data;

  // 2) Crisp flat Bloom System Blue (#007aff) offset ink-print backing
  const blueCanvas = document.createElement("canvas");
  blueCanvas.width = size;
  blueCanvas.height = size;
  const blctx = blueCanvas.getContext("2d")!;
  const blueImg = blctx.createImageData(size, size);
  const bld = blueImg.data;

  for (let i = 0; i < size * size; i++) {
    const idx = i * 4;
    const alpha = outside[i] ? src[idx + 3] : 255;
    bd[idx] = 244;
    bd[idx + 1] = 248;
    bd[idx + 2] = 255;
    bd[idx + 3] = alpha;

    bld[idx] = 0;
    bld[idx + 1] = 122;
    bld[idx + 2] = 255;
    bld[idx + 3] = alpha;
  }
  bctx.putImageData(bodyImg, 0, 0);
  blctx.putImageData(blueImg, 0, 0);

  return { bodyCanvas, blueCanvas };
}

let cachedCanvasesPromise: Promise<ReturnType<typeof buildFlatLogoCanvases>> | null = null;
function loadFlatLogoCanvases() {
  if (!cachedCanvasesPromise) {
    cachedCanvasesPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(buildFlatLogoCanvases(img));
      img.onerror = reject;
      img.src = "/brand/bloom-logo.png";
    });
  }
  return cachedCanvasesPromise;
}

type PetHabit = "none" | "curious" | "stretch" | "wiggle" | "peek";

// Exact measured eye socket geometry on /brand/bloom-logo.png (512x512)
const EYE_L = { cx: 0.3906, cy: 0.4307, r: 0.0708, restPupilDx: 0.025, restPupilDy: 0.002 };
const EYE_R = { cx: 0.6113, cy: 0.4307, r: 0.0708, restPupilDx: -0.025, restPupilDy: 0.002 };

/**
 * Uniquely Linux 2D Hand-Drawn Living Pet Bloom Mascot:
 * Follows the same lively, reactive pet-character philosophy as Bloom for Mac,
 * reimagined authentically for Linux's flat hand-drawn marker & chalk aesthetic:
 * - Exact 1:1 /brand/bloom-logo.png silhouette + flat #007aff ink-offset print shadow
 * - Subtle 9fps hand-drawn cel-animation edge boil (matching the marker typography!)
 * - 60fps cursor-tracking pupils inside the exact original eye sockets
 * - Natural blinks, sleepy half-lids, happy ^ ^ ink-arc squint smiles
 * - Spontaneous curious tilts, tall stretches, joyful wiggles, hover petting purr, click hop
 * - Zero glossy 3D shading, zero background rings, zero gradients.
 */
export function HeroLogoLoop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assetsRef = useRef<ReturnType<typeof buildFlatLogoCanvases> | null>(null);

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const pointerRef = useRef({
    active: false,
    hovering: false,
    clientX: 0,
    clientY: 0,
    lastMoveAt: performance.now(),
    petEnergy: 0,
    hopStart: -10,
    wakeHopStart: -10,
    wasDozing: false,
  });

  useEffect(() => {
    let cancelled = false;
    loadFlatLogoCanvases()
      .then((res) => {
        if (cancelled) return;
        assetsRef.current = res;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Global pointer tracking for curious gaze, wake perk, and hover petting
  useEffect(() => {
    let prevX = 0;
    let prevY = 0;
    const onMove = (e: PointerEvent) => {
      const p = pointerRef.current;
      const now = performance.now();
      const moveDist = Math.hypot(e.clientX - prevX, e.clientY - prevY);
      prevX = e.clientX;
      prevY = e.clientY;

      if (p.wasDozing && moveDist > 4) {
        p.wasDozing = false;
        p.wakeHopStart = now;
      }

      p.active = true;
      p.clientX = e.clientX;
      p.clientY = e.clientY;
      p.lastMoveAt = now;

      if (p.hovering && moveDist > 1.5) {
        p.petEnergy = Math.min(1.4, p.petEnergy + Math.min(0.28, moveDist * 0.012));
      }
    };
    const onLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.hovering = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Continuous 60fps 2D cel-animated living pet renderer
  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    if (!canvas || !assets) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cssSize = 360;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const drawFrame = (
      x: number,
      y: number,
      rot: number,
      skewX: number,
      sx: number,
      sy: number,
      eyeX: number,
      eyeY: number,
      blink: number,
      happy: number,
      sparkAmt: number,
      t: number,
      clipFloorY: number | null,
    ) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssSize, cssSize);

      if (clipFloorY !== null) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, cssSize, clipFloorY);
        ctx.clip();
      }

      const drawSize = 232;
      const half = drawSize / 2;
      const cx = cssSize / 2 + x;
      const cy = cssSize / 2 + y;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.transform(1, 0, skewX, 1, 0, 0);
      ctx.scale(sx, sy);

      // 1) Flat Bloom System Blue (#007aff) screenprint/ink offset shadow (shifts subtly with tilt!)
      const inkOffX = 8 - eyeX * 3.5;
      const inkOffY = 9 - eyeY * 3.0;
      ctx.drawImage(assets.blueCanvas, -half + inkOffX, -half + inkOffY, drawSize, drawSize);

      // 2) Crisp flat chalk-white 1:1 Bloom body (#f4f8ff)
      ctx.drawImage(assets.bodyCanvas, -half, -half, drawSize, drawSize);

      // 3) Original 1:1 Eyes with live cursor tracking, blinking, and happy ^ ^ ink arcs
      const eyes = [EYE_L, EYE_R];
      const closedAmt = clamp01(Math.max(blink, happy * 0.96));

      for (const eye of eyes) {
        const ex = -half + eye.cx * drawSize;
        const ey = -half + eye.cy * drawSize;
        const er = eye.r * drawSize;

        if (happy > 0.42) {
          // Hand-drawn happy ^ ^ ink-arc squint smile!
          const arcAlpha = clamp01((happy - 0.35) / 0.55);
          ctx.save();
          ctx.strokeStyle = "#080c16";
          ctx.globalAlpha = arcAlpha;
          ctx.lineWidth = 4.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(ex - er * 0.72, ey + er * 0.16);
          ctx.quadraticCurveTo(ex, ey - er * 0.62, ex + er * 0.72, ey + er * 0.16);
          ctx.stroke();
          ctx.restore();
        } else {
          // Dark eye socket circle (exact 1:1 original proportion)
          ctx.save();
          ctx.beginPath();
          ctx.arc(ex, ey, er, 0, Math.PI * 2);
          ctx.fillStyle = "#080c16";
          ctx.fill();
          ctx.clip();

          // Original white inner pupil gliding smoothly toward gaze (resting slightly inward like logo!)
          const pupilR = er * 0.46;
          const restX = eye.restPupilDx * drawSize;
          const restY = eye.restPupilDy * drawSize;
          const gazeRange = er - pupilR - 1.5;
          const px = ex + clamp(restX * (1 - Math.abs(eyeX) * 0.7) + eyeX * gazeRange, -gazeRange, gazeRange);
          const py = ey + clamp(restY + eyeY * gazeRange * 0.85, -gazeRange, gazeRange);

          ctx.beginPath();
          ctx.arc(px, py, pupilR, 0, Math.PI * 2);
          ctx.fillStyle = "#f4f8ff";
          ctx.fill();

          // Blinking / sleepy upper eyelid in crisp chalk-white matching the face
          if (closedAmt > 0.02) {
            const lidH = er * 2.15 * closedAmt;
            ctx.fillStyle = "#f4f8ff";
            ctx.fillRect(ex - er - 2, ey - er - 2, er * 2 + 4, lidH);
          }
          ctx.restore();
        }
      }

      // 4) Hand-drawn flat Bloom-blue cheek hash marks when super happy / petted
      if (happy > 0.35) {
        const blushAlpha = clamp01((happy - 0.35) / 0.5) * 0.72;
        ctx.save();
        ctx.strokeStyle = "#007aff";
        ctx.globalAlpha = blushAlpha;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        for (const side of [-1, 1]) {
          const bx = side * drawSize * 0.22;
          const by = drawSize * 0.04;
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.moveTo(bx + k * 5.5 - 2, by + 4);
            ctx.lineTo(bx + k * 5.5 + 2, by - 4);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      ctx.restore();

      // 5) Brief hand-drawn cel-animation accent ticks popping ONLY when hopping or petted (no rings!)
      if (sparkAmt > 0.08) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = "#007aff";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.globalAlpha = clamp01(sparkAmt) * 0.9;
        const angles = [-2.55, -2.15, -0.95, -0.58];
        for (let i = 0; i < angles.length; i++) {
          const a = angles[i] + Math.sin(t * 7 + i) * 0.05;
          const r1 = half + 10 + sparkAmt * 8;
          const r2 = r1 + 10 + sparkAmt * 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (clipFloorY !== null) {
        ctx.restore();
      }
    };

    if (reduced) {
      drawFrame(0, 0, -0.02, 0, 1, 1, 0, 0, 0, 0, 0, 0, null);
      return;
    }

    let rafId = 0;
    const intro = canvas.closest<HTMLElement>(".bl-hero-intro");
    const duration = Number.parseFloat(getComputedStyle(canvas).getPropertyValue("--hero-intro-duration"));
    const JUMP_END = (duration || 900) / 1000;
    const JUMP_START = 0.24;
    const titleAnimation = intro?.querySelector(".bl-hero-kicker")?.getAnimations()[0];
    const titleStart = titleAnimation?.startTime;
    const startTs = typeof titleStart === "number" ? titleStart : performance.now();
    let lastTs = performance.now();
    const FLOOR_CLIP_Y = 312;

    let curX = 0;
    let curY = 0;
    let curRot = -0.02;
    let curSkew = 0;
    let curScale = 1;
    let curEyeX = 0;
    let curEyeY = 0;
    let curHappy = 0;
    let curDoze = 0;

    let nextBlinkAt = 3.1 + Math.random() * 1.6;
    let blinkStart = -1;
    let isDoubleBlink = false;

    let habit: PetHabit = "none";
    let habitStart = -1;
    let habitDuration = 0;
    let habitDir = 1;
    let nextHabitAt = 4.2 + Math.random() * 2.0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = (now - startTs) / 1000;
      const p = pointerRef.current;

      // Phase 1: Jump up from the invisible line once the title starts to appear
      if (t < JUMP_END) {
        if (t < JUMP_START) {
          // Keep the mascot hidden while the title starts fading in
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cssSize, cssSize);
          rafId = window.requestAnimationFrame(tick);
          return;
        }

        const u = clamp01((t - JUMP_START) / (JUMP_END - JUMP_START));
        let jy = 0;
        let jsx = 1;
        let jsy = 1;
        let jrot = 0;
        let jhappy = 0;
        let jspark = 0;

        if (u < 0.48) {
          // Spring launch upward through the invisible floor line to joyful apex (-32px)
          const a = u / 0.48;
          const easeUp = 1 - Math.pow(1 - a, 3);
          jy = lerp(245, -32, easeUp);
          const stretchEnv = Math.sin(a * Math.PI);
          jsx = 1 - 0.12 * stretchEnv;
          jsy = 1 + 0.14 * stretchEnv;
          jrot = -0.09 * Math.sin(a * Math.PI);
          jhappy = smoothstep((a - 0.2) / 0.6);
          jspark = smoothstep((a - 0.32) / 0.5) * 0.9;
        } else if (u < 0.74) {
          // Soft drop from apex (-32px) into cushioned landing (+7px)
          const b = (u - 0.48) / 0.26;
          const easeDown = b * b;
          jy = lerp(-32, 7, easeDown);
          const impact = smoothstep((b - 0.55) / 0.45);
          jsx = 1 + 0.12 * impact;
          jsy = 1 - 0.11 * impact;
          jrot = 0.05 * impact;
          jhappy = 1 - 0.25 * b;
          jspark = (1 - b) * 0.75;
        } else {
          // Settle at the resting position as the introduction ends
          const c = (u - 0.74) / 0.26;
          const easeSettle = smoothstep(c);
          const bounce = Math.sin(c * Math.PI) * (1 - c);
          jy = lerp(7, 0, easeSettle) - 4 * bounce;
          jsx = lerp(1.12, 1, easeSettle) - 0.03 * bounce;
          jsy = lerp(0.89, 1, easeSettle) + 0.03 * bounce;
          jrot = lerp(0.05, -0.02, easeSettle);
          jhappy = (1 - easeSettle) * 0.75;
          jspark = 0;
        }

        // Clip at invisible floor line during upward emergence, unclip once safely above it
        const clipY = u < 0.52 ? FLOOR_CLIP_Y : null;
        drawFrame(0, jy, jrot, 0, jsx, jsy, 0, -0.15 * (1 - u), 0, jhappy, jspark, t, clipY);
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Phase 2: Hand off to the mascot's idle loop
      const liveT = t - JUMP_END;
      const floatFade = clamp01(liveT / 0.6);

      p.petEnergy = Math.max(0, p.petEnergy - dt * (p.hovering ? 0.34 : 0.9));
      const isBeingPetted = p.petEnergy > 0.25;

      const idleSec = (now - p.lastMoveAt) / 1000;
      const wantsDoze = !p.hovering && idleSec > 10.0;
      if (wantsDoze) p.wasDozing = true;
      curDoze += ((wantsDoze ? 1 : 0) - curDoze) * (1 - Math.exp(-dt * 1.8));

      // Blinking + double blinks
      if (t >= nextBlinkAt && blinkStart < 0) {
        blinkStart = t;
        isDoubleBlink = Math.random() < 0.34;
        nextBlinkAt = t + 2.4 + Math.random() * 2.6;
      }
      let blink = curDoze * 0.56;
      if (blinkStart >= 0) {
        const bt = t - blinkStart;
        const singleDur = 0.14;
        if (bt < singleDur) {
          blink = Math.max(blink, Math.sin((bt / singleDur) * Math.PI));
        } else if (isDoubleBlink && bt >= 0.21 && bt < 0.21 + singleDur) {
          blink = Math.max(blink, Math.sin(((bt - 0.21) / singleDur) * Math.PI));
        } else if (bt > (isDoubleBlink ? 0.4 : 0.17)) {
          blinkStart = -1;
        }
      }

      // Spontaneous lively pet habits
      if (habit === "none" && t >= nextHabitAt && !p.hovering && curDoze < 0.3) {
        const rollPick = Math.random();
        habit =
          rollPick < 0.35
            ? "curious"
            : rollPick < 0.62
              ? "stretch"
              : rollPick < 0.85
                ? "wiggle"
                : "peek";
        habitStart = t;
        habitDir = Math.random() < 0.5 ? 1 : -1;
        habitDuration =
          habit === "curious"
            ? 2.2
            : habit === "stretch"
              ? 1.9
              : habit === "peek"
                ? 1.8
                : 1.1;
        nextHabitAt = t + habitDuration + 2.4 + Math.random() * 2.4;
      }

      let habitX = 0;
      let habitY = 0;
      let habitRot = 0;
      let habitSkew = 0;
      let habitSx = 1;
      let habitSy = 1;
      let habitEyeX = 0;
      let habitEyeY = 0;
      let habitHappy = 0;

      if (habit !== "none") {
        const ht = (t - habitStart) / habitDuration;
        if (ht >= 1) {
          habit = "none";
        } else if (habit === "curious") {
          const bell = Math.sin(smoothstep(ht) * Math.PI);
          habitRot = habitDir * 0.16 * bell;
          habitSkew = -habitDir * 0.05 * bell;
          habitEyeX = habitDir * 0.9 * bell;
          habitEyeY = -0.18 * bell;
        } else if (habit === "stretch") {
          const bell = Math.sin(ht * Math.PI);
          habitY = -9 * bell;
          habitSx = 1 - 0.085 * bell;
          habitSy = 1 + 0.11 * bell;
          habitHappy = 0.9 * bell;
        } else if (habit === "wiggle") {
          const env = Math.sin(ht * Math.PI);
          habitY = -14 * env;
          habitRot = Math.sin(ht * Math.PI * 4) * 0.16 * env;
          habitSkew = Math.sin(ht * Math.PI * 4) * 0.06 * env;
          habitSx = 1 + 0.055 * env;
          habitSy = 1 - 0.045 * env;
          habitHappy = 0.88 * env;
        } else if (habit === "peek") {
          // Looks left toward the BLOOM title curiously!
          const bell = Math.sin(smoothstep(ht) * Math.PI);
          habitX = -10 * bell;
          habitRot = -0.12 * bell;
          habitEyeX = -0.95 * bell;
          habitEyeY = -0.08 * bell;
        }
      }

      const breathRate = lerp(1.75, 1.0, curDoze);
      const floatY =
        Math.sin(liveT * breathRate) * lerp(-6.0, -2.5, curDoze) * floatFade + curDoze * 6.0;
      const breath = Math.sin(liveT * breathRate - 0.45) * lerp(0.022, 0.03, curDoze) * floatFade;
      const idleRot = Math.sin(liveT * 0.95) * lerp(0.045, 0.015, curDoze) * floatFade;

      let targetX = habitX;
      let targetY = 0;
      let targetRot = idleRot + habitRot;
      let targetSkew = habitSkew;
      let targetScale = 1;
      let targetEyeX = habitEyeX;
      let targetEyeY = habitEyeY + curDoze * 0.35;

      if (p.active && containerRef.current && curDoze < 0.5) {
        const rect = containerRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = p.clientX - cx;
        const dy = p.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const nx = clamp(dx / 340, -1, 1);
        const ny = clamp(dy / 280, -1, 1);
        const proximity = clamp01(1 - dist / 540);

        targetX = nx * 16 * (0.45 + 0.55 * proximity) + habitX * 0.3;
        targetY = ny * 11 * (0.45 + 0.55 * proximity);
        targetRot = nx * 0.12 + habitRot * 0.4;
        targetSkew = -nx * 0.045 + habitSkew * 0.4;
        targetEyeX = clamp(nx * 0.95 + habitEyeX * 0.25, -1, 1);
        targetEyeY = clamp(ny * 0.85 + habitEyeY * 0.25, -1, 1);
        targetScale = p.hovering ? 1.06 : 1 + 0.025 * proximity;
      }

      const purrWiggle = isBeingPetted ? Math.sin(t * 16) * 0.08 * clamp01(p.petEnergy) : 0;
      const purrSquish = isBeingPetted ? 0.055 * clamp01(p.petEnergy) : 0;

      // Joyful click hop with squash-and-stretch landing
      let hopY = 0;
      let hopSx = 1;
      let hopSy = 1;
      let hopRot = 0;
      let hopHappy = 0;
      let sparkAmt = isBeingPetted ? clamp01(p.petEnergy * 0.85) : 0;

      const hopElapsed = (now - p.hopStart) / 1000;
      if (hopElapsed >= 0 && hopElapsed < 0.72) {
        const u = hopElapsed / 0.72;
        if (u < 0.54) {
          const h = u / 0.54;
          const arc = 4 * h * (1 - h);
          hopY = -36 * arc;
          hopSx = 1 - 0.11 * arc;
          hopSy = 1 + 0.14 * arc;
          hopRot = Math.sin(h * Math.PI * 2) * 0.22;
          hopHappy = arc;
          sparkAmt = Math.max(sparkAmt, arc);
        } else {
          const s = (u - 0.54) / 0.46;
          const damp = Math.exp(-s * 4.6) * Math.sin(s * Math.PI * 2);
          hopSx = 1 + 0.14 * damp;
          hopSy = 1 - 0.13 * damp;
          hopHappy = Math.max(0, 1 - s * 1.7);
          sparkAmt = Math.max(sparkAmt, Math.max(0, 1 - s * 2.2));
        }
      }

      const wakeElapsed = (now - p.wakeHopStart) / 1000;
      if (wakeElapsed >= 0 && wakeElapsed < 0.48) {
        const u = wakeElapsed / 0.48;
        const arc = 4 * u * (1 - u);
        hopY -= 20 * arc;
        hopSx *= 1 - 0.07 * arc;
        hopSy *= 1 + 0.09 * arc;
        hopHappy = Math.max(hopHappy, 0.7 * arc);
        sparkAmt = Math.max(sparkAmt, 0.65 * arc);
      }

      const targetHappy = clamp01(
        Math.max(habitHappy, hopHappy, isBeingPetted ? clamp01(p.petEnergy * 1.2) : 0),
      );

      const alpha = 1 - Math.exp(-dt * 7.6);
      curX += (targetX - curX) * alpha;
      curY += (targetY - curY) * alpha;
      curRot += (targetRot - curRot) * alpha;
      curSkew += (targetSkew - curSkew) * alpha;
      curScale += (targetScale - curScale) * alpha;
      curEyeX += (targetEyeX - curEyeX) * (1 - Math.exp(-dt * 12));
      curEyeY += (targetEyeY - curEyeY) * (1 - Math.exp(-dt * 12));
      curHappy += (targetHappy - curHappy) * (1 - Math.exp(-dt * 11));

      const finalY = floatY + curY + habitY + hopY;
      const finalSx = (1 + breath + purrSquish) * curScale * habitSx * hopSx;
      const finalSy = (1 - breath - purrSquish * 0.85) * curScale * habitSy * hopSy;

      drawFrame(
        curX,
        finalY,
        curRot + purrWiggle + hopRot,
        curSkew,
        finalSx,
        finalSy,
        curEyeX,
        curEyeY,
        blink,
        curHappy,
        sparkAmt,
        t,
        null,
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [ready]);

  const handleClick = () => {
    const p = pointerRef.current;
    p.hopStart = performance.now();
    p.lastMoveAt = performance.now();
    p.wasDozing = false;
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      onPointerEnter={() => {
        pointerRef.current.hovering = true;
      }}
      onPointerLeave={() => {
        pointerRef.current.hovering = false;
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      aria-label="Interactive hand-drawn Bloom mascot — hover to pet or click to hop"
      className="relative flex h-[280px] w-[280px] cursor-pointer items-center justify-center select-none focus:outline-none sm:h-[340px] sm:w-[340px] md:h-[280px] md:w-[280px] lg:h-[380px] lg:w-[380px]"
    >
      {ready ? (
        <canvas
          ref={canvasRef}
          className="h-full w-full"
          style={{
            width: "100%",
            height: "100%",
          }}
        />
      ) : failed ? (
        <img
          src="/brand/bloom-logo.png"
          alt="Bloom logo"
          draggable={false}
          className="h-[220px] w-[220px] object-contain"
        />
      ) : null}
    </div>
  );
}
