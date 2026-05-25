export interface DenoiseOptions {
  strength: 'light' | 'medium' | 'strong' | 'jpeg';
  sharpen: number;           // 0-100
  onProgress?: (pct: number) => void;
}

export interface DenoiseResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

// sigmaColor: sensitivity to colour differences; lower = more edge-preserving
const PRESETS: Record<string, { radius: number; sigmaColor: number; maxDim: number }> = {
  light:  { radius: 2, sigmaColor: 15, maxDim: 1800 },
  medium: { radius: 2, sigmaColor: 35, maxDim: 1600 },
  strong: { radius: 2, sigmaColor: 62, maxDim: 1400 },
  jpeg:   { radius: 2, sigmaColor: 12, maxDim: 1600 },
};

// ─── Box blur (two-pass H+V, used for unsharp mask) ──────────────────────────

function boxBlur(src: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const tmp = new Uint8ClampedArray(src.length);
  // Horizontal pass (radius 1, kernel 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - 1), x1 = Math.min(width - 1, x + 1);
      const n = x1 - x0 + 1;
      let r = 0, g = 0, b = 0;
      for (let nx = x0; nx <= x1; nx++) {
        const i = (y * width + nx) * 4;
        r += src[i]; g += src[i + 1]; b += src[i + 2];
      }
      const i = (y * width + x) * 4;
      tmp[i] = r / n; tmp[i + 1] = g / n; tmp[i + 2] = b / n; tmp[i + 3] = src[i + 3];
    }
  }
  // Vertical pass
  const dst = new Uint8ClampedArray(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const y0 = Math.max(0, y - 1), y1 = Math.min(height - 1, y + 1);
      const n = y1 - y0 + 1;
      let r = 0, g = 0, b = 0;
      for (let ny = y0; ny <= y1; ny++) {
        const i = (ny * width + x) * 4;
        r += tmp[i]; g += tmp[i + 1]; b += tmp[i + 2];
      }
      const i = (y * width + x) * 4;
      dst[i] = r / n; dst[i + 1] = g / n; dst[i + 2] = b / n; dst[i + 3] = tmp[i + 3];
    }
  }
  return dst;
}

// ─── Edge-preserving bilateral filter ────────────────────────────────────────
// Uses LUT-optimised weights to avoid per-pixel Math.exp calls.

async function bilateralFilter(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  sigmaColor: number,
  onProgress: (pct: number) => void,
  pStart: number,
  pEnd: number,
): Promise<Uint8ClampedArray> {
  const dst = new Uint8ClampedArray(src.length);
  const diam = radius * 2 + 1;

  // Pre-compute spatial weights (Gaussian, only depend on dx/dy)
  const spatialW = new Float32Array(diam * diam);
  const sigmaSpSq2 = 2 * radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      spatialW[(dy + radius) * diam + (dx + radius)] =
        Math.exp(-(dx * dx + dy * dy) / sigmaSpSq2);
    }
  }

  // Pre-compute colour weight LUT (squared RGB distance → weight)
  const MAX_CDIST = 3 * 255 * 255; // 195 075
  const colorW = new Float32Array(MAX_CDIST + 1);
  const sigmaCSq2 = 2 * sigmaColor * sigmaColor;
  for (let d = 0; d <= MAX_CDIST; d++) colorW[d] = Math.exp(-d / sigmaCSq2);

  const CHUNK = 30; // rows per async tick
  const span = pEnd - pStart;

  for (let yBase = 0; yBase < height; yBase += CHUNK) {
    const yEnd = Math.min(height, yBase + CHUNK);

    for (let y = yBase; y < yEnd; y++) {
      for (let x = 0; x < width; x++) {
        const ci = (y * width + x) * 4;
        const rC = src[ci], gC = src[ci + 1], bC = src[ci + 2];
        let rS = 0, gS = 0, bS = 0, wS = 0;

        for (let dy = -radius; dy <= radius; dy++) {
          const ny = Math.max(0, Math.min(height - 1, y + dy));
          const swRow = (dy + radius) * diam;
          for (let dx = -radius; dx <= radius; dx++) {
            const nx = Math.max(0, Math.min(width - 1, x + dx));
            const ni = (ny * width + nx) * 4;
            const dr = src[ni] - rC, dg = src[ni + 1] - gC, db = src[ni + 2] - bC;
            const w = spatialW[swRow + (dx + radius)] * colorW[dr * dr + dg * dg + db * db];
            rS += src[ni] * w; gS += src[ni + 1] * w; bS += src[ni + 2] * w; wS += w;
          }
        }

        const iw = 1 / wS;
        dst[ci] = rS * iw; dst[ci + 1] = gS * iw; dst[ci + 2] = bS * iw;
        dst[ci + 3] = src[ci + 3];
      }
    }

    onProgress(Math.round(pStart + (yEnd / height) * span));
    await new Promise<void>(r => setTimeout(r, 0));
  }

  return dst;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function denoiseImageFile(
  file: File,
  options: DenoiseOptions,
): Promise<DenoiseResult> {
  const { strength, sharpen, onProgress = () => {} } = options;
  const preset = PRESETS[strength];

  return new Promise((resolve, reject) => {
    const img = new Image();
    const blobUrl = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(blobUrl);
      try {
        // Scale down to maxDim if needed
        let W = img.naturalWidth, H = img.naturalHeight;
        if (W > preset.maxDim) { H = Math.round(H * preset.maxDim / W); W = preset.maxDim; }
        if (H > preset.maxDim) { W = Math.round(W * preset.maxDim / H); H = preset.maxDim; }

        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, W, H);

        onProgress(5);
        let pixels = ctx.getImageData(0, 0, W, H).data as Uint8ClampedArray;

        // Bilateral denoising pass (5% → 82%)
        pixels = await bilateralFilter(
          pixels, W, H, preset.radius, preset.sigmaColor, onProgress, 5, 82,
        );

        onProgress(84);

        // Optional unsharp-mask sharpening (recover detail lost in denoising)
        if (sharpen > 0) {
          const blurred = boxBlur(pixels, W, H);
          const amount = (sharpen / 100) * 1.6;
          const sharp = new Uint8ClampedArray(pixels.length);
          for (let i = 0; i < pixels.length; i += 4) {
            for (let c = 0; c < 3; c++) {
              sharp[i + c] = Math.max(0, Math.min(255,
                pixels[i + c] + amount * (pixels[i + c] - blurred[i + c]),
              ));
            }
            sharp[i + 3] = pixels[i + 3];
          }
          pixels = sharp;
        }

        onProgress(92);

        // Export
        const outCanvas = document.createElement('canvas');
        outCanvas.width = W; outCanvas.height = H;
        outCanvas.getContext('2d')!.putImageData(new ImageData(pixels as any, W, H), 0, 0);

        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        outCanvas.toBlob(blob => {
          if (!blob) { reject(new Error('Export failed')); return; }
          onProgress(100);
          resolve({ blob, url: URL.createObjectURL(blob), width: W, height: H });
        }, mime, mime === 'image/jpeg' ? 0.93 : undefined);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => { URL.revokeObjectURL(blobUrl); reject(new Error('Failed to load image')); };
    img.src = blobUrl;
  });
}
