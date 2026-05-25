export interface PaletteColor {
  hex: string;
  rgb: [number, number, number];
  count: number;
}

const MAX_SAMPLE_DIM = 160;
const ITERATIONS = 15;

type Pixel = [number, number, number];

function toHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}

function sqDist(a: Pixel, b: number[]): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

function kMeansPP(pixels: Pixel[], k: number): number[][] {
  const n = pixels.length;
  const centers: number[][] = [[...pixels[Math.floor(Math.random() * n)]]];

  for (let i = 1; i < k; i++) {
    const dists = new Float32Array(n);
    let sum = 0;
    for (let j = 0; j < n; j++) {
      let minD = Infinity;
      for (const c of centers) {
        const d = sqDist(pixels[j], c);
        if (d < minD) minD = d;
      }
      dists[j] = minD;
      sum += minD;
    }
    let r = Math.random() * sum;
    let chosen = n - 1;
    for (let j = 0; j < n; j++) {
      r -= dists[j];
      if (r <= 0) { chosen = j; break; }
    }
    centers.push([...pixels[chosen]]);
  }
  return centers;
}

function runKMeans(pixels: Pixel[], k: number): PaletteColor[] {
  const n = pixels.length;
  const centers = kMeansPP(pixels, k);
  const assignments = new Int32Array(n);

  for (let iter = 0; iter < ITERATIONS; iter++) {
    let changed = false;
    for (let j = 0; j < n; j++) {
      let best = 0, bestD = Infinity;
      for (let ci = 0; ci < k; ci++) {
        const d = sqDist(pixels[j], centers[ci]);
        if (d < bestD) { bestD = d; best = ci; }
      }
      if (assignments[j] !== best) { assignments[j] = best; changed = true; }
    }
    if (!changed && iter > 0) break;

    const sums: number[][] = Array.from({ length: k }, () => [0, 0, 0]);
    const counts = new Int32Array(k);
    for (let j = 0; j < n; j++) {
      const ci = assignments[j];
      sums[ci][0] += pixels[j][0];
      sums[ci][1] += pixels[j][1];
      sums[ci][2] += pixels[j][2];
      counts[ci]++;
    }
    for (let ci = 0; ci < k; ci++) {
      if (counts[ci] > 0) {
        centers[ci][0] = sums[ci][0] / counts[ci];
        centers[ci][1] = sums[ci][1] / counts[ci];
        centers[ci][2] = sums[ci][2] / counts[ci];
      }
    }
  }

  const counts = new Int32Array(k);
  for (let j = 0; j < n; j++) counts[assignments[j]]++;

  return centers
    .map((c, i) => ({
      hex: toHex(c[0], c[1], c[2]),
      rgb: [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])] as [number, number, number],
      count: counts[i],
    }))
    .filter(c => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

export async function extractPalette(file: File, count: number): Promise<PaletteColor[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const blobUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(blobUrl);
      try {
        let W = img.naturalWidth, H = img.naturalHeight;
        const scale = Math.min(1, MAX_SAMPLE_DIM / Math.max(W, H));
        W = Math.max(1, Math.round(W * scale));
        H = Math.max(1, Math.round(H * scale));

        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, W, H);

        const data = ctx.getImageData(0, 0, W, H).data;
        const pixels: Pixel[] = [];
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;
          pixels.push([data[i], data[i + 1], data[i + 2]]);
        }

        if (pixels.length === 0) { reject(new Error('No opaque pixels found')); return; }

        resolve(runKMeans(pixels, Math.min(count, pixels.length)));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => { URL.revokeObjectURL(blobUrl); reject(new Error('Failed to load image')); };
    img.src = blobUrl;
  });
}

export function generateSwatchDataUrl(colors: PaletteColor[]): string {
  const SW = 120, colorH = 90, labelH = 30;
  const W = colors.length * SW;
  const H = colorH + labelH;

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  colors.forEach((color, i) => {
    const x = i * SW;
    ctx.fillStyle = color.hex;
    ctx.fillRect(x, 0, SW, colorH);
    ctx.fillStyle = '#1C1917';
    ctx.font = '600 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(color.hex.toUpperCase(), x + SW / 2, colorH + 20);
  });

  return canvas.toDataURL('image/png');
}
