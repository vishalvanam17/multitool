/**
 * Client-Side Image Upscaler Utility
 * Performs high-quality canvas scaling, edge-sharpening (Unsharp Mask),
 * and color/contrast enhancement using standard ImageData pixel manipulations.
 */

export interface UpscaleOptions {
  factor: 2 | 4;
  preset: 'standard' | 'vivid' | 'hdr';
  sharpen: number; // 0 to 100
}

export interface UpscaleResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

/**
 * Main function to upscale an image file.
 */
export function upscaleImageFile(
  file: File,
  options: UpscaleOptions
): Promise<UpscaleResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      try {
        const targetWidth = img.width * options.factor;
        const targetHeight = img.height * options.factor;

        // Create canvas
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          throw new Error('Could not get canvas 2D context.');
        }

        // 1. Draw scaled image onto canvas using high-quality rendering context smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        // 2. Perform pixel manipulation for custom filters
        const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
        const pixels = imageData.data;

        // Apply S-curve contrast & colors
        applyColorEnhancement(pixels, options.preset);

        // Apply Unsharp Mask (Sharpening)
        if (options.sharpen > 0) {
          applyUnsharpMask(pixels, targetWidth, targetHeight, options.sharpen);
        }

        // Put image data back onto canvas
        ctx.putImageData(imageData, 0, 0);

        // 3. Export to Blob
        // Match source format: image/png or image/jpeg
        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const quality = mimeType === 'image/jpeg' ? 0.95 : undefined;

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              resolve({
                blob,
                url,
                width: targetWidth,
                height: targetHeight,
              });
            } else {
              reject(new Error('Canvas to Blob conversion failed.'));
            }
          },
          mimeType,
          quality
        );
      } catch (err) {
        reject(err);
      }
    };

    img.src = objectUrl;
  });
}

/**
 * Apply sine-based S-curve contrast boost and gamma highlights adjustment.
 */
function applyColorEnhancement(pixels: Uint8ClampedArray, preset: 'standard' | 'vivid' | 'hdr') {
  if (preset === 'standard') return;

  const boost = preset === 'vivid' ? 0.16 : 0.30;
  const isHdr = preset === 'hdr';

  for (let i = 0; i < pixels.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let v = pixels[i + c] / 255;

      // S-Curve Contrast adjustment: v' = v - boost * sin(2*pi*v) / (2*pi)
      let vPrime = v - boost * Math.sin(2 * Math.PI * v) / (2 * Math.PI);

      if (isHdr) {
        // Subtle gamma boost to raise mid-tones/shadows for high dynamic range simulation
        vPrime = Math.pow(vPrime, 0.88);
      }

      pixels[i + c] = Math.min(255, Math.max(0, Math.round(vPrime * 255)));
    }
  }
}

/**
 * Sliding window O(N) box blur unsharp mask filter.
 */
function applyUnsharpMask(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  sharpenAmount: number
) {
  // Convert 0..100 slider range to practical sharpening gain factor (e.g. 0.0 to 1.8)
  const gain = (sharpenAmount / 100) * 1.8;
  const radius = 1; // Small radius for fast edge detection

  const temp = new Uint8ClampedArray(pixels.length);
  const blurred = new Uint8ClampedArray(pixels.length);

  // Horizontal blur pass
  blurHorizontal(pixels, temp, width, height, radius);

  // Vertical blur pass
  blurVertical(temp, blurred, width, height, radius);

  // Unsharp Mask: Original + Gain * (Original - Blurred)
  for (let i = 0; i < pixels.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const origVal = pixels[i + c];
      const blurVal = blurred[i + c];
      const sharpened = origVal + gain * (origVal - blurVal);
      pixels[i + c] = Math.min(255, Math.max(0, sharpened));
    }
    // Leave alpha channel unchanged
  }
}

/**
 * Fast horizontal box blur.
 */
function blurHorizontal(
  src: Uint8ClampedArray,
  dest: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
) {
  const windowSize = radius + radius + 1;
  const multiplier = 1 / windowSize;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    let rSum = 0, gSum = 0, bSum = 0, aSum = 0;

    // Initialize window
    for (let k = -radius; k <= radius; k++) {
      const px = Math.min(Math.max(k, 0), width - 1);
      const idx = rowOffset + px * 4;
      rSum += src[idx];
      gSum += src[idx + 1];
      bSum += src[idx + 2];
      aSum += src[idx + 3];
    }

    for (let x = 0; x < width; x++) {
      const destIdx = rowOffset + x * 4;
      dest[destIdx] = rSum * multiplier;
      dest[destIdx + 1] = gSum * multiplier;
      dest[destIdx + 2] = bSum * multiplier;
      dest[destIdx + 3] = aSum * multiplier;

      // Shift window
      const nextX = Math.min(x + radius + 1, width - 1);
      const prevX = Math.max(x - radius, 0);

      const nextIdx = rowOffset + nextX * 4;
      const prevIdx = rowOffset + prevX * 4;

      rSum += src[nextIdx] - src[prevIdx];
      gSum += src[nextIdx + 1] - src[prevIdx + 1];
      bSum += src[nextIdx + 2] - src[prevIdx + 2];
      aSum += src[nextIdx + 3] - src[prevIdx + 3];
    }
  }
}

/**
 * Fast vertical box blur.
 */
function blurVertical(
  src: Uint8ClampedArray,
  dest: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
) {
  const windowSize = radius + radius + 1;
  const multiplier = 1 / windowSize;
  const stride = width * 4;

  for (let x = 0; x < width; x++) {
    const colOffset = x * 4;
    let rSum = 0, gSum = 0, bSum = 0, aSum = 0;

    // Initialize window
    for (let k = -radius; k <= radius; k++) {
      const py = Math.min(Math.max(k, 0), height - 1);
      const idx = py * stride + colOffset;
      rSum += src[idx];
      gSum += src[idx + 1];
      bSum += src[idx + 2];
      aSum += src[idx + 3];
    }

    for (let y = 0; y < height; y++) {
      const destIdx = y * stride + colOffset;
      dest[destIdx] = rSum * multiplier;
      dest[destIdx + 1] = gSum * multiplier;
      dest[destIdx + 2] = bSum * multiplier;
      dest[destIdx + 3] = aSum * multiplier;

      // Shift window
      const nextY = Math.min(y + radius + 1, height - 1);
      const prevY = Math.max(y - radius, 0);

      const nextIdx = nextY * stride + colOffset;
      const prevIdx = prevY * stride + colOffset;

      rSum += src[nextIdx] - src[prevIdx];
      gSum += src[nextIdx + 1] - src[prevIdx + 1];
      bSum += src[nextIdx + 2] - src[prevIdx + 2];
      aSum += src[nextIdx + 3] - src[prevIdx + 3];
    }
  }
}
