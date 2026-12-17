export interface FlatLogoCanvases {
  bodyCanvas: HTMLCanvasElement;
  blueCanvas: HTMLCanvasElement;
}

/**
 * Flood-fills exterior transparent pixels from the canvas border so we get
 * an exact 1:1 solid silhouette of /brand/bloom-logo.png with interior eye
 * cutouts filled cleanly — letting us animate the real eyes live in 2D.
 */
function buildFlatLogoCanvases(img: HTMLImageElement): FlatLogoCanvases {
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

let cachedCanvasesPromise: Promise<FlatLogoCanvases> | null = null;
export function loadFlatLogoCanvases(): Promise<FlatLogoCanvases> {
  if (!cachedCanvasesPromise) {
    cachedCanvasesPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(buildFlatLogoCanvases(img));
      img.onerror = reject;
      img.src = "/brand/bloom-logo.png";
    });
  }
  return cachedCanvasesPromise;
}
