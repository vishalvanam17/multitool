// Pure TypeScript GIF89a encoder — no dependencies.
// Supports animated GIF with per-frame local palettes (256 colors each).

type RGB = [number, number, number];

// ── Median-cut colour quantisation ────────────────────────────────────────

function medianCut(pixels: RGB[], maxColors: number): RGB[] {
  if (pixels.length === 0) return [[0, 0, 0]];
  let boxes: RGB[][] = [pixels];

  while (boxes.length < maxColors) {
    let bestIdx = -1, bestRange = 0;
    for (let i = 0; i < boxes.length; i++) {
      const bucket = boxes[i];
      if (bucket.length < 2) continue;
      let rn = 255, rx = 0, gn = 255, gx = 0, bn = 255, bx = 0;
      for (const [r, g, b] of bucket) {
        if (r < rn) rn = r; if (r > rx) rx = r;
        if (g < gn) gn = g; if (g > gx) gx = g;
        if (b < bn) bn = b; if (b > bx) bx = b;
      }
      const range = Math.max(rx - rn, gx - gn, bx - bn);
      if (range > bestRange) { bestRange = range; bestIdx = i; }
    }
    if (bestIdx < 0 || bestRange === 0) break;

    const box = boxes[bestIdx];
    let rn = 255, rx = 0, gn = 255, gx = 0, bn = 255, bx = 0;
    for (const [r, g, b] of box) {
      if (r < rn) rn = r; if (r > rx) rx = r;
      if (g < gn) gn = g; if (g > gx) gx = g;
      if (b < bn) bn = b; if (b > bx) bx = b;
    }
    const ch: 0 | 1 | 2 =
      rx - rn >= gx - gn && rx - rn >= bx - bn ? 0 :
      gx - gn >= bx - bn ? 1 : 2;
    box.sort((a, b) => a[ch] - b[ch]);
    const mid = box.length >> 1;
    boxes.splice(bestIdx, 1, box.slice(0, mid), box.slice(mid));
  }

  return boxes.map(box => {
    if (!box.length) return [0, 0, 0] as RGB;
    let r = 0, g = 0, b = 0;
    for (const [pr, pg, pb] of box) { r += pr; g += pg; b += pb; }
    const n = box.length;
    return [r / n | 0, g / n | 0, b / n | 0] as RGB;
  });
}

function buildPalette(data: Uint8ClampedArray, maxColors = 256): RGB[] {
  const total = data.length >> 2;
  const step = Math.max(1, total / 20000 | 0);
  const samples: RGB[] = [];
  for (let i = 0; i < total; i += step) {
    const p = i << 2;
    samples.push([data[p], data[p + 1], data[p + 2]]);
  }
  const palette = medianCut(samples, maxColors);
  while (palette.length < maxColors) palette.push([0, 0, 0]);
  return palette;
}

function mapToPalette(data: Uint8ClampedArray, palette: RGB[]): Uint8Array {
  const total = data.length >> 2;
  const out = new Uint8Array(total);
  const cache = new Map<number, number>();

  for (let i = 0; i < total; i++) {
    const p = i << 2;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const key = (r << 16) | (g << 8) | b;
    let idx = cache.get(key);
    if (idx === undefined) {
      let best = 0, bestD = Infinity;
      for (let j = 0; j < palette.length; j++) {
        const dr = palette[j][0] - r, dg = palette[j][1] - g, db = palette[j][2] - b;
        const d = dr * dr + dg * dg + db * db;
        if (d < bestD) { bestD = d; best = j; if (d === 0) break; }
      }
      idx = best;
      cache.set(key, idx);
    }
    out[i] = idx;
  }
  return out;
}

// ── GIF LZW encoder ───────────────────────────────────────────────────────

function lzwEncode(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  // Open-addressing hash table: key = (prefixCode << 8) | nextByte
  const HS = 8191; // prime > 4096*2
  const htKeys = new Int32Array(HS).fill(-1);
  const htVals = new Uint16Array(HS);

  const htGet = (k: number): number => {
    let h = (Math.imul(k, 2654435761) >>> 0) % HS;
    while (htKeys[h] >= 0 && htKeys[h] !== k) h = (h + 1) % HS;
    return htKeys[h] === k ? htVals[h] : -1;
  };
  const htSet = (k: number, v: number) => {
    let h = (Math.imul(k, 2654435761) >>> 0) % HS;
    while (htKeys[h] >= 0 && htKeys[h] !== k) h = (h + 1) % HS;
    htKeys[h] = k; htVals[h] = v;
  };

  const rawOut: number[] = [];
  let bitBuf = 0, bitLen = 0;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const emit = (code: number) => {
    bitBuf |= code << bitLen;
    bitLen += codeSize;
    while (bitLen >= 8) { rawOut.push(bitBuf & 0xFF); bitBuf >>>= 8; bitLen -= 8; }
  };
  const reset = () => {
    htKeys.fill(-1); nextCode = eoiCode + 1; codeSize = minCodeSize + 1;
  };

  emit(clearCode);
  reset();

  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const b = indices[i];
    const k = (prefix << 8) | b;
    const found = htGet(k);
    if (found >= 0) {
      prefix = found;
    } else {
      emit(prefix);
      if (nextCode < 4096) {
        htSet(k, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emit(clearCode);
        reset();
      }
      prefix = b;
    }
  }
  emit(prefix);
  emit(eoiCode);
  if (bitLen > 0) rawOut.push(bitBuf & 0xFF);

  // Pack into GIF sub-blocks (max 255 bytes each)
  const packed: number[] = [];
  let pos = 0;
  while (pos < rawOut.length) {
    const sz = Math.min(255, rawOut.length - pos);
    packed.push(sz);
    for (let j = 0; j < sz; j++) packed.push(rawOut[pos++]);
  }
  packed.push(0); // block terminator
  return new Uint8Array(packed);
}

// ── GIF binary assembler ──────────────────────────────────────────────────

function w16(n: number): [number, number] {
  return [n & 0xFF, (n >> 8) & 0xFF];
}

export interface GifFrameInput {
  imageData: ImageData;
  delay: number; // centiseconds (100cs = 1 s)
}

export function encodeGif(frames: GifFrameInput[], loop = 0, maxColors = 256): Uint8Array {
  if (!frames.length) throw new Error('No frames provided');
  const { width, height } = frames[0].imageData;
  const out: number[] = [];

  // Header
  out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61); // GIF89a
  // Logical Screen Descriptor — no global colour table
  out.push(...w16(width), ...w16(height), 0x00, 0x00, 0x00);
  // Netscape loop extension
  out.push(
    0x21, 0xFF, 0x0B,
    0x4E, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2E, 0x30,
    0x03, 0x01, ...w16(loop), 0x00,
  );

  // Derive palette size as next power-of-2, clamped to [2, 256]
  const clampedColors = Math.min(256, Math.max(2, maxColors));
  const colorBits = Math.ceil(Math.log2(clampedColors));
  const paletteSize = 1 << colorBits;
  const ctField = 0x80 | (colorBits - 1);
  const minCode = Math.max(2, colorBits);

  for (const { imageData, delay } of frames) {
    const palette = buildPalette(imageData.data, paletteSize);
    const indices = mapToPalette(imageData.data, palette);

    // Graphic Control Extension
    out.push(0x21, 0xF9, 0x04, 0x00, ...w16(delay), 0x00, 0x00);
    // Image Descriptor with local CT
    out.push(0x2C, ...w16(0), ...w16(0), ...w16(imageData.width), ...w16(imageData.height), ctField);
    // Local Colour Table
    for (const [r, g, b] of palette) out.push(r, g, b);
    // Image data
    out.push(minCode);
    const compressed = lzwEncode(indices, minCode);
    for (let i = 0; i < compressed.length; i++) out.push(compressed[i]);
  }

  out.push(0x3B); // Trailer
  return new Uint8Array(out);
}
