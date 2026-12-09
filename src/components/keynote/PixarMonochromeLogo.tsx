import { useEffect, useRef, useState } from "react";
import { keynoteAudio } from "../../lib/keynoteAudio";
import { clamp, clamp01, lerp, smoothstep } from "../../lib/motion";

interface PixarMonochromeLogoProps {
  size?: number;
  skipIntro?: boolean;
  className?: string;
  playKey?: number;
  onComplete?: () => void;
  forceSettled?: boolean;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;

/* ─── Exact 1D Squared Euclidean Distance Transform (Felzenszwalb & Huttenlocher) ─── */

const INF = 1e9;

function edt1d(f: Float32Array, n: number, d: Float32Array, v: Int32Array, z: Float32Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dx = q - v[k];
    d[q] = dx * dx + f[v[k]];
  }
}

function edt2d(mask: Uint8Array, w: number, h: number): Float32Array {
  const grid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) grid[i] = mask[i] ? 0 : INF;

  const f = new Float32Array(Math.max(w, h));
  const d = new Float32Array(Math.max(w, h));
  const v = new Int32Array(Math.max(w, h));
  const z = new Float32Array(Math.max(w, h) + 1);

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    const off = y * w;
    for (let x = 0; x < w; x++) f[x] = grid[off + x];
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x++) grid[off + x] = Math.sqrt(d[x]);
  }
  return grid;
}

/**
 * Generates exact 1:1 outer silhouette SDF + obsidian-backed monochrome color texture
 * from bloom-dots's `bloom-logo.png` (512x512).
 * Flood-fills exterior transparent pixels so interior transparent eye sockets remain
 * part of the smooth solid 3D porcelain pillow while keeping exact dark sockets + white irises!
 */
function buildMonochromeLogoTextures(img: HTMLImageElement) {
  const sdfSize = 160;
  const sdfCanvas = document.createElement("canvas");
  sdfCanvas.width = sdfSize;
  sdfCanvas.height = sdfSize;
  const sctx = sdfCanvas.getContext("2d")!;
  sctx.clearRect(0, 0, sdfSize, sdfSize);
  sctx.drawImage(img, 0, 0, sdfSize, sdfSize);
  const srcData = sctx.getImageData(0, 0, sdfSize, sdfSize).data;

  // Flood-fill transparent pixels reachable from the image border => true exterior!
  const exterior = new Uint8Array(sdfSize * sdfSize);
  const queue = new Int32Array(sdfSize * sdfSize);
  let head = 0;
  let tail = 0;

  const pushIfOutside = (x: number, y: number) => {
    const idx = y * sdfSize + x;
    if (exterior[idx]) return;
    if (srcData[idx * 4 + 3] < 128) {
      exterior[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < sdfSize; x++) {
    pushIfOutside(x, 0);
    pushIfOutside(x, sdfSize - 1);
  }
  for (let y = 0; y < sdfSize; y++) {
    pushIfOutside(0, y);
    pushIfOutside(sdfSize - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % sdfSize;
    const y = (idx - x) / sdfSize;
    if (x > 0) pushIfOutside(x - 1, y);
    if (x < sdfSize - 1) pushIfOutside(x + 1, y);
    if (y > 0) pushIfOutside(x, y - 1);
    if (y < sdfSize - 1) pushIfOutside(x, y + 1);
  }

  const insideMask = new Uint8Array(sdfSize * sdfSize);
  const outsideMask = new Uint8Array(sdfSize * sdfSize);
  for (let i = 0; i < sdfSize * sdfSize; i++) {
    const isInside = exterior[i] === 0;
    insideMask[i] = isInside ? 1 : 0;
    outsideMask[i] = isInside ? 0 : 1;
  }

  const distOut = edt2d(insideMask, sdfSize, sdfSize);
  const distIn = edt2d(outsideMask, sdfSize, sdfSize);

  const maxRange = sdfSize * 0.38;
  const sdfPixels = new Uint8Array(sdfSize * sdfSize * 4);
  for (let i = 0; i < sdfSize * sdfSize; i++) {
    const signedPx = distIn[i] - distOut[i];
    const norm = clamp(0.5 + (signedPx / maxRange) * 0.5, 0, 1);
    const val = Math.round(norm * 255);
    sdfPixels[i * 4] = val;
    sdfPixels[i * 4 + 1] = val;
    sdfPixels[i * 4 + 2] = val;
    sdfPixels[i * 4 + 3] = 255;
  }

  // Build crisp 512x512 monochrome texture:
  // Fill exterior with pure ceramic white (so 3D bevel edges never bleed dark),
  // while filling interior eye sockets with deep obsidian (#08090c) + original crisp white irises!
  const colSize = 512;
  const colCanvas = document.createElement("canvas");
  colCanvas.width = colSize;
  colCanvas.height = colSize;
  const cctx = colCanvas.getContext("2d")!;
  cctx.clearRect(0, 0, colSize, colSize);
  cctx.drawImage(img, 0, 0, colSize, colSize);
  const cImg = cctx.getImageData(0, 0, colSize, colSize);
  const d = cImg.data;

  // Flood-fill exterior at 512x512 so only the outer rim gets white bleed, while eye cutouts become deep obsidian
  const extHi = new Uint8Array(colSize * colSize);
  const qHi = new Int32Array(colSize * colSize);
  let hHi = 0;
  let tHi = 0;
  const pushHi = (x: number, y: number) => {
    const idx = y * colSize + x;
    if (extHi[idx]) return;
    if (d[idx * 4 + 3] < 200) {
      extHi[idx] = 1;
      qHi[tHi++] = idx;
    }
  };
  for (let x = 0; x < colSize; x++) {
    pushHi(x, 0);
    pushHi(x, colSize - 1);
  }
  for (let y = 0; y < colSize; y++) {
    pushHi(0, y);
    pushHi(colSize - 1, y);
  }
  while (hHi < tHi) {
    const idx = qHi[hHi++];
    const x = idx % colSize;
    const y = (idx - x) / colSize;
    if (x > 0) pushHi(x - 1, y);
    if (x < colSize - 1) pushHi(x + 1, y);
    if (y > 0) pushHi(x, y - 1);
    if (y < colSize - 1) pushHi(x, y + 1);
  }

  for (let i = 0; i < colSize * colSize; i++) {
    const off = i * 4;
    if (extHi[i]) {
      // Pure porcelain white outside so 3D rounded edges stay clean white
      d[off] = 244;
      d[off + 1] = 245;
      d[off + 2] = 248;
      d[off + 3] = 255;
    } else {
      // Composite alpha against deep obsidian eye socket (#090a0e)
      const a = d[off + 3] / 255;
      d[off] = Math.round(d[off] * a + 9 * (1 - a));
      d[off + 1] = Math.round(d[off + 1] * a + 10 * (1 - a));
      d[off + 2] = Math.round(d[off + 2] * a + 14 * (1 - a));
      d[off + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);

  return { sdfSize, sdfPixels, colCanvas };
}

/* ─── Exact 1:1 Monochrome Porcelain 3D WebGL Raymarcher ──────────────────── */

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSdfTex;
uniform sampler2D uColorTex;
uniform float uTime;
uniform vec3 uRot;
uniform vec2 uSquash;
uniform vec2 uEye;
uniform float uBlink;
uniform float uHappy;
uniform float uGlow;

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float sampleLogo2D(vec2 xy) {
  vec2 uv = vec2(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);
  vec2 clamped = clamp(uv, 0.004, 0.996);
  float edgeExtra = length(uv - clamped) * 2.0;
  float encoded = texture2D(uSdfTex, clamped).r;
  float sd = (0.5 - encoded) * 1.52;
  return sd + edgeExtra;
}

float sdExactBloomBody(vec3 p) {
  float sd2d = sampleLogo2D(p.xy);
  float inside = max(-sd2d, 0.0);
  float dome = sqrt(clamp(inside * 2.65, 0.0, 1.0));
  float halfZ = 0.055 + 0.255 * dome;

  float dz = abs(p.z) - halfZ;
  float outsideDist = length(vec2(max(sd2d, 0.0), max(dz, 0.0)));
  float insideDist = min(max(sd2d, dz), 0.0);
  return outsideDist + insideDist - 0.015;
}

vec3 toLocal(vec3 p) {
  float sz = 1.0 / sqrt(max(0.5, uSquash.x * uSquash.y));
  vec3 q = vec3(p.x / uSquash.x, p.y / uSquash.y, p.z / sz);
  q.xy *= rot2(-uRot.z);
  q.xz *= rot2(-uRot.y);
  q.yz *= rot2(-uRot.x);
  return q;
}

float mapScene(vec3 p, out vec3 localP) {
  float sz = 1.0 / sqrt(max(0.5, uSquash.x * uSquash.y));
  localP = toLocal(p);
  float minScale = min(min(uSquash.x, uSquash.y), sz);
  return sdExactBloomBody(localP) * minScale;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  vec3 lp;
  return normalize(
    e.xyy * mapScene(p + e.xyy, lp) +
    e.yyx * mapScene(p + e.yyx, lp) +
    e.yxy * mapScene(p + e.yxy, lp) +
    e.xxx * mapScene(p + e.xxx, lp)
  );
}

void main() {
  vec3 ro = vec3(0.0, 0.0, 2.75);
  vec3 rd = normalize(vec3(vUv * 1.15, -1.92));

  float t = 0.0;
  float hit = 0.0;
  float minDist = 10.0;
  vec3 localP = vec3(0.0);

  for (int i = 0; i < 64; i++) {
    vec3 pos = ro + rd * t;
    float d = mapScene(pos, localP);
    minDist = min(minDist, d);
    if (d < 0.0018) {
      hit = 1.0;
      break;
    }
    if (t > 4.4) break;
    t += d * 0.72;
  }

  if (hit < 0.5) {
    // Whisper-subtle monochrome studio anti-aliased edge feathering only
    float halo = exp(-minDist * 24.0) * (0.025 + 0.05 * uGlow);
    vec3 haloCol = vec3(0.86, 0.90, 0.98);
    gl_FragColor = vec4(haloCol * halo, halo);
    return;
  }

  vec3 pos = ro + rd * t;
  vec3 N = calcNormal(pos);
  vec3 V = -rd;

  vec3 L1 = normalize(vec3(-0.48, 0.80, 0.92));
  vec3 L2 = normalize(vec3( 0.74, 0.28, 0.58));
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - NdotV, 2.6);

  vec2 baseUv = clamp(vec2(localP.x * 0.5 + 0.5, 0.5 - localP.y * 0.5), 0.003, 0.997);

  // Exact measured eye socket centers of bloom-dots/terminal/bloom-logo.png:
  // Left (0.3906, 0.4307), Right (0.6113, 0.4307), radius ~0.0708
  vec2 eyeCenterL = vec2(0.3906, 0.4307);
  vec2 eyeCenterR = vec2(0.6113, 0.4307);
  vec2 dL = baseUv - eyeCenterL;
  vec2 dR = baseUv - eyeCenterR;
  float rL = length(dL);
  float rR = length(dR);
  bool isRightEye = rR < rL;
  vec2 eyeRel = isRightEye ? dR : dL;
  float eyeR = isRightEye ? rR : rL;

  float innerEyeMask = (1.0 - smoothstep(0.048, 0.066, eyeR)) * step(0.0, localP.z);
  vec2 gazeShift = vec2(uEye.x * 0.017, -uEye.y * 0.015);
  vec2 shiftedUv = baseUv - gazeShift * innerEyeMask;
  vec2 eCenter = isRightEye ? eyeCenterR : eyeCenterL;
  vec2 relShifted = shiftedUv - eCenter;
  float lenS = length(relShifted);
  if (innerEyeMask > 0.01 && lenS > 0.063) {
    shiftedUv = eCenter + relShifted * (0.063 / lenS);
  }

  vec3 logoTex = texture2D(uColorTex, shiftedUv).rgb;

  // Natural blinking porcelain eyelids + happy petting squint (^ ^) directly over original sockets
  float socketMask = (1.0 - smoothstep(0.064, 0.075, eyeR)) * step(0.0, localP.z);
  float closedAmt = clamp(max(uBlink, uHappy * 0.96), 0.0, 1.0);
  if (socketMask > 0.005 && closedAmt > 0.005) {
    float ey = eyeRel.y / 0.071;
    float ex = eyeRel.x / 0.071;
    float lidEdge = mix(-1.15, 1.15, closedAmt);
    float lidMask = smoothstep(lidEdge + 0.14, lidEdge - 0.14, ey) * socketMask;

    vec3 skinCol = vec3(0.95, 0.96, 0.98);
    float arcY = 0.08 - 0.34 * (1.0 - clamp(ex * ex * 1.9, 0.0, 1.0));
    float arcDist = abs(ey - arcY);
    float arcLine = (1.0 - smoothstep(0.11, 0.22, arcDist)) * smoothstep(0.84, 0.50, abs(ex));
    vec3 lidCol = mix(skinCol, vec3(0.07, 0.08, 0.11), arcLine * clamp((uHappy - 0.2) / 0.8, 0.0, 1.0));

    logoTex = mix(logoTex, lidCol, lidMask);
  }

  // Glossy monochrome porcelain ceramic studio shading
  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float isSocket = 1.0 - smoothstep(0.15, 0.35, logoTex.r);
  float shade = mix(0.70 + 0.24 * diff1 + 0.09 * diff2, 0.85 + 0.15 * diff1, isSocket);
  vec3 col = logoTex * shade;

  // Crisp studio specular highlight + cool silver Fresnel rim
  vec3 H1 = normalize(L1 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), 60.0);
  col += vec3(1.0) * spec1 * (0.28 + 0.12 * isSocket);
  col += vec3(0.86, 0.91, 1.0) * fresnel * (0.22 + 0.10 * uGlow) * (1.0 - 0.5 * isSocket);

  // Subtle cool silver-pearl cheek warmth on petting (stays monochrome-friendly!)
  float cheekL = exp(-length(localP.xy - vec2(-0.34, -0.06)) * 7.2);
  float cheekR = exp(-length(localP.xy - vec2( 0.35, -0.06)) * 7.2);
  col = mix(col, vec3(0.85, 0.89, 0.97), clamp((cheekL + cheekR) * uHappy * 0.22, 0.0, 0.22));

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function sampleSoftPixarFrame(t: number) {
  let x = 0;
  let y = 0;
  let sx = 1;
  let sy = 1;
  let pitch = 0;
  let yaw = 0;
  let roll = 0;
  let opacity = 1;
  let shadowOpacity = 0;
  let shadowScale = 1;
  let glow = 0;
  let eyeX = 0;
  let eyeY = 0;
  let blink = 0;
  let happy = 0;

  if (t < 0.56) {
    const u = clamp01(t / 0.56);
    opacity = smoothstep(u * 3.2);
    yaw = 0.26;
    eyeX = 0.7;
    if (u < 0.78) {
      const h = u / 0.78;
      x = lerp(-240, -112, easeInOutSine(h));
      const arc = 4 * h * (1 - h);
      y = -62 * arc;
      const stretch = 1 - arc;
      sx = 1 - 0.09 * stretch;
      sy = 1 + 0.11 * stretch;
      roll = lerp(-0.18, 0.12, h);
      pitch = -0.14 * (0.5 - h);
      shadowOpacity = opacity * (0.24 - 0.12 * arc);
      shadowScale = 1.0 - 0.3 * arc;
    } else {
      const s = (u - 0.78) / 0.22;
      const bell = Math.sin(s * Math.PI);
      x = -112;
      y = 5 * bell;
      sx = 1 + 0.13 * bell;
      sy = 1 - 0.12 * bell;
      roll = lerp(0.12, 0, easeOutCubic(s));
      shadowOpacity = 0.26 + 0.08 * bell;
      shadowScale = 1.02 + 0.14 * bell;
    }
  } else if (t < 0.68) {
    const u = (t - 0.56) / 0.12;
    const coil = Math.sin(u * Math.PI);
    x = -112;
    y = 4 * coil;
    sx = 1 + 0.1 * coil;
    sy = 1 - 0.09 * coil;
    yaw = 0.24;
    pitch = 0.14 * coil;
    eyeX = 0.8;
    shadowOpacity = 0.25 + 0.06 * coil;
    shadowScale = 1.0 + 0.1 * coil;
  } else if (t < 1.28) {
    const u = (t - 0.68) / 0.6;
    eyeX = 0.65;
    if (u < 0.76) {
      const h = u / 0.76;
      x = lerp(-112, 22, easeInOutSine(h));
      const arc = 4 * h * (1 - h);
      y = -84 * arc;
      eyeY = 0.28 * arc;
      const stretch = 1 - arc;
      sx = 1 - 0.1 * stretch;
      sy = 1 + 0.13 * stretch;
      yaw = lerp(0.28, -0.12, h);
      roll = lerp(-0.16, 0.14, h);
      pitch = -0.18 * (0.5 - h);
      shadowOpacity = 0.24 - 0.14 * arc;
      shadowScale = 0.98 - 0.34 * arc;
    } else {
      const s = (u - 0.76) / 0.24;
      const bell = Math.sin(s * Math.PI);
      x = lerp(22, 25, easeOutCubic(s));
      y = 6 * bell;
      sx = 1 + 0.16 * bell;
      sy = 1 - 0.14 * bell;
      yaw = lerp(-0.12, -0.22, easeOutCubic(s));
      roll = lerp(0.14, -0.07, easeOutCubic(s));
      blink = 0.4 * bell;
      shadowOpacity = 0.28 + 0.09 * bell;
      shadowScale = 1.04 + 0.15 * bell;
      glow = 0.25 * bell;
    }
  } else if (t < 1.42) {
    const u = (t - 1.28) / 0.14;
    const coil = Math.sin(u * Math.PI);
    x = 25;
    y = 3 * coil;
    sx = 1 + 0.08 * coil;
    sy = 1 - 0.08 * coil;
    yaw = -0.24;
    eyeX = -0.7;
    shadowOpacity = 0.25 + 0.05 * coil;
    shadowScale = 1.0 + 0.08 * coil;
  } else if (t < 1.92) {
    const u = (t - 1.42) / 0.5;
    eyeX = -0.5;
    if (u < 0.64) {
      const h = u / 0.64;
      x = lerp(25, 0, easeInOutSine(h));
      const arc = 4 * h * (1 - h);
      y = -44 * arc;
      const stretch = 1 - arc;
      sx = 1 - 0.07 * stretch;
      sy = 1 + 0.09 * stretch;
      yaw = lerp(-0.24, 0.04, h);
      roll = lerp(0.12, -0.06, h);
      shadowOpacity = 0.24 - 0.1 * arc;
      shadowScale = 0.98 - 0.2 * arc;
    } else {
      const s = (u - 0.64) / 0.36;
      const damp = Math.exp(-s * 4.5) * Math.sin(s * Math.PI * 2);
      x = 0;
      y = 4 * Math.max(0, damp);
      sx = 1 + 0.11 * damp;
      sy = 1 - 0.1 * damp;
      yaw = lerp(0.04, 0, easeOutCubic(s));
      roll = lerp(-0.06, 0, easeOutCubic(s));
      eyeX = lerp(-0.5, 0, s);
      shadowOpacity = 0.26 + 0.06 * Math.max(0, damp);
      shadowScale = 1.0 + 0.1 * Math.max(0, damp);
    }
  } else if (t < 2.58) {
    const u = (t - 1.92) / 0.66;
    if (u < 0.32) {
      const a = smoothstep(u / 0.32);
      yaw = lerp(0, 0.32, a);
      roll = lerp(0, -0.12, a);
      eyeX = lerp(0, 0.8, a);
      x = lerp(0, 3, a);
    } else if (u < 0.46) {
      yaw = 0.32;
      roll = -0.12;
      eyeX = 0.8;
      x = 3;
      const bu = (u - 0.34) / 0.1;
      if (bu > 0 && bu < 1) blink = Math.sin(bu * Math.PI);
    } else if (u < 0.78) {
      const a = smoothstep((u - 0.46) / 0.32);
      yaw = lerp(0.32, -0.3, a);
      roll = lerp(-0.12, 0.11, a);
      eyeX = lerp(0.8, -0.8, a);
      x = lerp(3, -3, a);
    } else {
      const a = smoothstep((u - 0.78) / 0.22);
      yaw = lerp(-0.3, 0, a);
      roll = lerp(0.11, 0, a);
      eyeX = lerp(-0.8, 0, a);
      x = lerp(-3, 0, a);
      y = 2.5 * a;
      sx = lerp(1, 1.06, a);
      sy = lerp(1, 0.94, a);
    }
    shadowOpacity = 0.24;
    shadowScale = 0.98;
  } else {
    const u = clamp01((t - 2.58) / 0.47);
    if (u < 0.56) {
      const h = u / 0.56;
      const arc = 4 * h * (1 - h);
      y = -24 * arc;
      sx = 1 - 0.05 * arc;
      sy = 1 + 0.06 * arc;
      yaw = 0.14 * Math.sin(h * Math.PI * 2);
      roll = -0.08 * Math.sin(h * Math.PI * 2);
      shadowOpacity = 0.24 - 0.09 * arc;
      shadowScale = 0.96 - 0.16 * arc;
      glow = 0.55 * arc;
      happy = smoothstep(arc);
    } else {
      const s = (u - 0.56) / 0.44;
      const damp = Math.exp(-s * 5.2) * Math.sin(s * Math.PI * 1.5);
      y = 2 * Math.max(0, damp);
      sx = 1 + 0.06 * damp;
      sy = 1 - 0.06 * damp;
      shadowOpacity = lerp(0.22, 0.18, s);
      shadowScale = lerp(0.98, 0.92, s);
      glow = lerp(0.35, 0.15, smoothstep(s));
      happy = Math.max(0, 1 - s * 2.2);
    }
  }

  return {
    x,
    y,
    sx,
    sy,
    pitch,
    yaw,
    roll,
    opacity,
    shadowOpacity,
    shadowScale,
    glow,
    eyeX,
    eyeY,
    blink,
    happy,
  };
}

type PetHabit = "none" | "curious" | "stretch" | "wiggle";

interface UniformHandles {
  gl: WebGLRenderingContext;
  uTime: WebGLUniformLocation | null;
  uRot: WebGLUniformLocation | null;
  uSquash: WebGLUniformLocation | null;
  uEye: WebGLUniformLocation | null;
  uBlink: WebGLUniformLocation | null;
  uHappy: WebGLUniformLocation | null;
  uGlow: WebGLUniformLocation | null;
}

let cachedMonoPromise: Promise<ReturnType<typeof buildMonochromeLogoTextures>> | null = null;
function loadExactMonochromeData() {
  if (!cachedMonoPromise) {
    cachedMonoPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(buildMonochromeLogoTextures(img));
      img.onerror = reject;
      img.src = "/brand/bloom-logo.png";
    });
  }
  return cachedMonoPromise;
}

export function PixarMonochromeLogo({
  size = 74,
  skipIntro = false,
  className = "mb-7",
  playKey = 0,
  onComplete,
  forceSettled = false,
}: PixarMonochromeLogoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<UniformHandles | null>(null);

  const completedRef = useRef(skipIntro);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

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

  const [settled, setSettled] = useState(skipIntro);
  const [webglReady, setWebglReady] = useState(true);
  const [texturesReady, setTexturesReady] = useState(false);

  const canvasCssSize = Math.round(size * 1.65);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      setWebglReady(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setWebglReady(false);
      return;
    }
    const prog = gl.createProgram();
    if (!prog) {
      setWebglReady(false);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglReady(false);
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasCssSize * dpr);
    canvas.height = Math.round(canvasCssSize * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const sdfTex = gl.createTexture();
    const colorTex = gl.createTexture();

    loadExactMonochromeData()
      .then(({ sdfSize, sdfPixels, colCanvas }) => {
        if (cancelled) return;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sdfTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          sdfSize,
          sdfSize,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          sdfPixels,
        );

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, colorTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, colCanvas);

        gl.useProgram(prog);
        gl.uniform1i(gl.getUniformLocation(prog, "uSdfTex"), 0);
        gl.uniform1i(gl.getUniformLocation(prog, "uColorTex"), 1);

        glRef.current = {
          gl,
          uTime: gl.getUniformLocation(prog, "uTime"),
          uRot: gl.getUniformLocation(prog, "uRot"),
          uSquash: gl.getUniformLocation(prog, "uSquash"),
          uEye: gl.getUniformLocation(prog, "uEye"),
          uBlink: gl.getUniformLocation(prog, "uBlink"),
          uHappy: gl.getUniformLocation(prog, "uHappy"),
          uGlow: gl.getUniformLocation(prog, "uGlow"),
        };
        setTexturesReady(true);
      })
      .catch(() => {
        if (!cancelled) setWebglReady(false);
      });

    return () => {
      cancelled = true;
      glRef.current = null;
      gl.deleteTexture(sdfTex);
      gl.deleteTexture(colorTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [canvasCssSize]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pointerRef.current;
      const dx = e.clientX - p.clientX;
      const dy = e.clientY - p.clientY;
      p.clientX = e.clientX;
      p.clientY = e.clientY;
      p.active = true;
      const now = performance.now();
      if (p.wasDozing && Math.hypot(dx, dy) > 4) {
        p.wasDozing = false;
        p.wakeHopStart = now / 1000;
      }
      p.lastMoveAt = now;
      if (p.hovering) {
        p.petEnergy = clamp(p.petEnergy + Math.hypot(dx, dy) * 0.0042, 0, 1);
      }
    };
    const onLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.hovering = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useEffect(() => {
    if (forceSettled && !completedRef.current) {
      completedRef.current = true;
      setSettled(true);
      onCompleteRef.current?.();
    }
  }, [forceSettled]);

  useEffect(() => {
    if (skipIntro) {
      completedRef.current = true;
      setSettled(true);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      completedRef.current = true;
      setSettled(true);
      onCompleteRef.current?.();
      return;
    }
    completedRef.current = false;
    setSettled(false);
  }, [skipIntro, playKey]);

  // Unified 60fps intro + living pet behavior brain
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;

    const cur = {
      x: 0,
      y: 0,
      sx: 1,
      sy: 1,
      pitch: 0,
      yaw: 0,
      roll: 0,
      eyeX: 0,
      eyeY: 0,
      blink: 0,
      happy: 0,
      glow: 0.08,
    };

    let nextBlinkAt = 2.6 + Math.random() * 2.2;
    let doubleBlinkPending = false;
    let blinkStart = -10;
    let habit: PetHabit = "none";
    let habitStart = -10;
    let habitDir = 1;
    let nextHabitAt = 5.4 + Math.random() * 2.8;

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const nowSec = nowMs / 1000;
      const elapsedIntro = (nowMs - startMs) / 1000;
      const ptr = pointerRef.current;

      let tx = 0;
      let ty = 0;
      let tsx = 1;
      let tsy = 1;
      let tPitch = 0;
      let tYaw = 0;
      let tRoll = 0;
      let tEyeX = 0;
      let tEyeY = 0;
      let tBlink = 0;
      let tHappy = 0;
      let tGlow = 0.06;
      let opacity = 1;
      let shadowOp = 0.16;
      let shadowSc = 0.92;

      if (!completedRef.current && !reduced) {
        const f = sampleSoftPixarFrame(elapsedIntro);
        tx = f.x;
        ty = f.y;
        tsx = f.sx;
        tsy = f.sy;
        tPitch = f.pitch;
        tYaw = f.yaw;
        tRoll = f.roll;
        tEyeX = f.eyeX;
        tEyeY = f.eyeY;
        tBlink = f.blink;
        tHappy = f.happy;
        tGlow = f.glow;
        opacity = f.opacity;
        shadowOp = f.shadowOpacity;
        shadowSc = f.shadowScale;

        cur.x = tx;
        cur.y = ty;
        cur.sx = tsx;
        cur.sy = tsy;
        cur.pitch = tPitch;
        cur.yaw = tYaw;
        cur.roll = tRoll;
        cur.eyeX = tEyeX;
        cur.eyeY = tEyeY;
        cur.blink = tBlink;
        cur.happy = tHappy;
        cur.glow = tGlow;

        if (elapsedIntro >= 3.05) {
          completedRef.current = true;
          setSettled(true);
          onCompleteRef.current?.();
        }
      } else {
        const idleSec = (nowMs - ptr.lastMoveAt) / 1000;
        const dozing = !reduced && idleSec > 9.0 && !ptr.hovering;
        if (dozing) ptr.wasDozing = true;

        ptr.petEnergy = Math.max(0, ptr.petEnergy - dt * (ptr.hovering ? 0.22 : 0.65));

        const breath = Math.sin(nowSec * (dozing ? 1.55 : 2.3));
        ty = dozing ? 2.5 + 1.4 * breath : -2.2 + 2.6 * Math.sin(nowSec * 1.9);
        tsx = 1 + 0.018 * breath;
        tsy = 1 - 0.018 * breath;

        // Cursor gaze & gentle 3D lean
        if (ptr.active && containerRef.current && !dozing) {
          const rect = containerRef.current.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const nx = clamp((ptr.clientX - cx) / 360, -1, 1);
          const ny = clamp((ptr.clientY - cy) / 280, -1, 1);
          tYaw = nx * 0.36;
          tPitch = -ny * 0.24;
          tRoll = -nx * 0.07;
          tEyeX = nx * 0.92;
          tEyeY = ny * 0.78;
          tx = nx * 5.5;
          ty += ny * 3.5;
        }

        // Autonomous cute pet habits
        if (!reduced && !dozing && !ptr.hovering && nowSec >= nextHabitAt) {
          const picks: PetHabit[] = ["curious", "stretch", "wiggle"];
          habit = picks[Math.floor(Math.random() * picks.length)];
          habitStart = nowSec;
          habitDir = Math.random() < 0.5 ? -1 : 1;
          nextHabitAt = nowSec + 5.6 + Math.random() * 4.0;
        }

        const hAge = nowSec - habitStart;
        if (habit === "curious" && hAge < 1.55) {
          const bell = Math.sin((hAge / 1.55) * Math.PI);
          tYaw += habitDir * 0.28 * bell;
          tRoll -= habitDir * 0.14 * bell;
          tEyeX += habitDir * 0.45 * bell;
        } else if (habit === "stretch" && hAge < 1.35) {
          const bell = Math.sin((hAge / 1.35) * Math.PI);
          tsx *= 1 - 0.06 * bell;
          tsy *= 1 + 0.09 * bell;
          ty -= 4.5 * bell;
        } else if (habit === "wiggle" && hAge < 0.95) {
          const env = Math.sin((hAge / 0.95) * Math.PI);
          tRoll += Math.sin(hAge * 24) * 0.14 * env;
          tYaw += Math.cos(hAge * 18) * 0.16 * env;
          tHappy = Math.max(tHappy, 0.55 * env);
        } else if (habit !== "none") {
          habit = "none";
        }

        // Petting purr & happy squint
        if (ptr.hovering || ptr.petEnergy > 0.05) {
          const pet = clamp01(ptr.petEnergy + (ptr.hovering ? 0.35 : 0));
          tHappy = Math.max(tHappy, smoothstep(pet));
          tGlow = Math.max(tGlow, 0.22 * pet);
          tRoll += Math.sin(nowSec * 14) * 0.045 * pet;
          tsx *= 1 + 0.03 * pet;
          tsy *= 1 - 0.025 * pet;
        }

        // Click boop hop
        const hopAge = nowSec - ptr.hopStart;
        if (hopAge >= 0 && hopAge < 0.56) {
          const u = hopAge / 0.56;
          if (u < 0.62) {
            const h = u / 0.62;
            const arc = 4 * h * (1 - h);
            ty -= 26 * arc;
            tsx *= 1 - 0.07 * arc;
            tsy *= 1 + 0.09 * arc;
            tRoll += Math.sin(h * Math.PI * 2) * 0.14;
            tHappy = Math.max(tHappy, arc);
            tGlow = Math.max(tGlow, 0.35 * arc);
          } else {
            const s = (u - 0.62) / 0.38;
            const bell = Math.sin(s * Math.PI);
            ty += 3 * bell;
            tsx *= 1 + 0.09 * bell;
            tsy *= 1 - 0.08 * bell;
          }
        }

        // Wake-up perk hop from doze
        const wakeAge = nowSec - ptr.wakeHopStart;
        if (wakeAge >= 0 && wakeAge < 0.42) {
          const arc = 4 * (wakeAge / 0.42) * (1 - wakeAge / 0.42);
          ty -= 14 * arc;
          tsx *= 1 - 0.05 * arc;
          tsy *= 1 + 0.07 * arc;
        }

        // Natural blink & double-blink
        if (dozing) {
          tBlink = 0.84 + 0.06 * Math.sin(nowSec * 1.4);
          tPitch = -0.18;
          tEyeY = 0.35;
        } else if (!reduced) {
          if (nowSec >= nextBlinkAt) {
            blinkStart = nowSec;
            if (!doubleBlinkPending && Math.random() < 0.26) {
              doubleBlinkPending = true;
              nextBlinkAt = nowSec + 0.24;
            } else {
              doubleBlinkPending = false;
              nextBlinkAt = nowSec + 2.8 + Math.random() * 3.4;
            }
          }
          const bAge = nowSec - blinkStart;
          if (bAge >= 0 && bAge < 0.17) {
            tBlink = Math.max(tBlink, Math.sin((bAge / 0.17) * Math.PI));
          }
        }

        const k = 1 - Math.exp(-dt * 9.5);
        cur.x = lerp(cur.x, tx, k);
        cur.y = lerp(cur.y, ty, k);
        cur.sx = lerp(cur.sx, tsx, k);
        cur.sy = lerp(cur.sy, tsy, k);
        cur.pitch = lerp(cur.pitch, tPitch, k);
        cur.yaw = lerp(cur.yaw, tYaw, k);
        cur.roll = lerp(cur.roll, tRoll, k);
        cur.eyeX = lerp(cur.eyeX, tEyeX, 1 - Math.exp(-dt * 14));
        cur.eyeY = lerp(cur.eyeY, tEyeY, 1 - Math.exp(-dt * 14));
        cur.blink = lerp(cur.blink, tBlink, 1 - Math.exp(-dt * 24));
        cur.happy = lerp(cur.happy, tHappy, 1 - Math.exp(-dt * 11));
        cur.glow = lerp(cur.glow, tGlow, k);

        shadowOp = clamp(0.18 + cur.y * 0.004, 0.08, 0.28);
        shadowSc = clamp(0.92 + cur.y * 0.008, 0.72, 1.06);
      }

      if (stageRef.current) {
        stageRef.current.style.opacity = `${opacity}`;
        stageRef.current.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
      }
      if (shadowRef.current) {
        shadowRef.current.style.opacity = `${shadowOp.toFixed(3)}`;
        shadowRef.current.style.transform = `translate3d(${cur.x.toFixed(2)}px, 0, 0) scaleX(${shadowSc.toFixed(3)})`;
      }
      if (glowRef.current) {
        glowRef.current.style.opacity = `${(0.08 + cur.glow * 0.25).toFixed(3)}`;
        glowRef.current.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0) scale(${(0.95 + cur.glow * 0.14).toFixed(3)})`;
      }

      const h = glRef.current;
      if (h) {
        const { gl } = h;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(h.uTime, nowSec);
        gl.uniform3f(h.uRot, cur.pitch, cur.yaw, cur.roll);
        gl.uniform2f(h.uSquash, cur.sx, cur.sy);
        gl.uniform2f(h.uEye, cur.eyeX, cur.eyeY);
        gl.uniform1f(h.uBlink, cur.blink);
        gl.uniform1f(h.uHappy, cur.happy);
        gl.uniform1f(h.uGlow, cur.glow);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [skipIntro, playKey]);

  const handleClick = () => {
    pointerRef.current.hopStart = performance.now() / 1000;
    pointerRef.current.petEnergy = Math.min(1, pointerRef.current.petEnergy + 0.55);
    keynoteAudio.playTap(132, 0.16);
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => {
        pointerRef.current.hovering = true;
      }}
      onPointerLeave={() => {
        pointerRef.current.hovering = false;
      }}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      aria-label="Bloom monochrome mascot — hover to pet or click to hop"
      title={settled ? "Click to boop Bloom" : undefined}
      className={`relative z-20 flex cursor-pointer items-center justify-center select-none focus:outline-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Whisper-quiet monochrome studio glow on pure black */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full blur-2xl"
        style={{
          width: size * 1.15,
          height: size * 1.15,
          background:
            "radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(190,205,235,0.08) 45%, transparent 72%)",
          opacity: 0.08,
        }}
      />

      {/* Soft contact floor shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 h-2.5 rounded-full bg-white/15 blur-md"
        style={{ width: size * 0.72, opacity: 0.16 }}
      />

      {/* 3D WebGL canvas */}
      <div
        ref={stageRef}
        className="relative flex items-center justify-center"
        style={{ width: canvasCssSize, height: canvasCssSize, willChange: "transform, opacity" }}
      >
        {webglReady ? (
          <canvas
            ref={canvasRef}
            style={{
              width: canvasCssSize,
              height: canvasCssSize,
              opacity: texturesReady ? 1 : 0,
              transition: "opacity 160ms ease-out",
            }}
          />
        ) : (
          <img
            src="/brand/bloom-logo.png"
            alt="Bloom for Linux"
            style={{ width: size, height: size }}
            className="object-contain"
          />
        )}
      </div>
    </div>
  );
}
