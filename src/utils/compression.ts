import * as UPNG from 'upng-js';

/**
 * Format bytes to human readable string (KB, MB, etc.)
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Check if the file format is supported (JPG, PNG, WEBP)
 */
export function isFormatSupported(file: File): boolean {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  return supportedTypes.includes(file.type) || 
         /\.(jpe?g|png|webp)$/i.test(file.name);
}

/**
 * Convert a File object to a DataURL string (for image source/preview)
 */
export function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export interface CompressionOptions {
  quality: number | 'auto'; // 0.01 to 1.0 OR 'auto'
  targetFormat?: string; // 'original' | 'image/jpeg' | 'image/png' | 'image/webp'
  onProgress?: (progress: number) => void;
}

export interface CompressionResult {
  compressedFile: File;
  actualQuality: number;
  convertedFormat?: string; // Format name like 'JPEG', 'WEBP' if changed
}

/**
 * Compresses an image in the browser using HTML5 Canvas
 */
export async function compressImageFile(
  file: File,
  options: CompressionOptions
): Promise<CompressionResult> {
  return new Promise((resolve, reject) => {
    if (options.onProgress) options.onProgress(15);

    const img = new Image();
    
    // 1. Assign event handlers FIRST to avoid race condition where image loads from cache before assignment
    img.onload = () => {
      if (options.onProgress) options.onProgress(45);
      URL.revokeObjectURL(img.src);
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }
      
      // Always use original dimensions — compression never resizes
      const width = img.naturalWidth;
      const height = img.naturalHeight;

      // Determine output format & check format conversion
      let outType = file.type;
      let convertedFormat: string | undefined;

      if (options.targetFormat && options.targetFormat !== 'original') {
        outType = options.targetFormat;
        if (outType !== file.type) {
          convertedFormat = outType.split('/')[1].toUpperCase();
        }
      }

      // Determine quality setting
      let qualityVal = 0.75;
      if (options.quality === 'auto') {
        const sizeInMB = file.size / (1024 * 1024);
        if (sizeInMB > 5) {
          qualityVal = 0.72;
        } else if (sizeInMB > 2) {
          qualityVal = 0.75;
        } else if (sizeInMB > 0.5) {
          qualityVal = 0.78;
        } else {
          qualityVal = 0.82;
        }
      } else {
        qualityVal = options.quality;
      }

      canvas.width = width;
      canvas.height = height;
      
      // Draw background first for formats that don't support transparency
      if (outType === 'image/jpeg' || outType === 'image/jpg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      
      // Draw image to canvas
      ctx.drawImage(img, 0, 0, width, height);
      if (options.onProgress) options.onProgress(75);
      
      if (outType === 'image/png') {
        try {
          const imgData = ctx.getImageData(0, 0, width, height);
          
          // Determine number of colors for quantization (cnum)
          let cnum = 256;
          if (options.quality !== 'auto') {
            const q = qualityVal * 100;
            if (q >= 99) {
              cnum = 0; // Lossless
            } else if (q >= 90) {
              cnum = 256;
            } else if (q >= 80) {
              cnum = 192;
            } else if (q >= 70) {
              cnum = 128;
            } else if (q >= 50) {
              cnum = 64;
            } else if (q >= 30) {
              cnum = 32;
            } else if (q >= 15) {
              cnum = 16;
            } else {
              cnum = 8;
            }
          } else {
            // Auto mode: dynamic color count based on size
            const sizeInMB = file.size / (1024 * 1024);
            if (sizeInMB > 5) {
              cnum = 128; // Quantize more heavily for large files
            } else if (sizeInMB > 2) {
              cnum = 192;
            } else {
              cnum = 256; // Standard high fidelity
            }
          }

          const pngArrayBuffer = UPNG.encode([imgData.data.buffer], width, height, cnum);
          const blob = new Blob([pngArrayBuffer], { type: 'image/png' });
          
          if (options.onProgress) options.onProgress(100);
          
          let name = file.name;
          const dotIndex = name.lastIndexOf('.');
          if (dotIndex !== -1) {
            name = name.substring(0, dotIndex) + '.png';
          } else {
            name = name + '.png';
          }
          
          let finalFile = file;
          if (blob.size < file.size || outType !== file.type) {
            finalFile = new File([blob], name, { type: 'image/png', lastModified: Date.now() });
          }
          
          resolve({
            compressedFile: finalFile,
            actualQuality: cnum === 0 ? 100 : Math.round((cnum / 256) * 100),
            convertedFormat: finalFile.type !== file.type ? convertedFormat || 'PNG' : undefined
          });
          return;
        } catch (e) {
          console.error('UPNG compression failed, falling back to browser canvas', e);
        }
      }
      
      canvas.toBlob(
        (blob) => {
          if (options.onProgress) options.onProgress(100);
          
          if (!blob) {
            reject(new Error('Canvas toBlob returned null'));
            return;
          }
          
          // Ensure file extension is correct
          const ext = outType.split('/')[1] || 'jpg';
          let name = file.name;
          const dotIndex = name.lastIndexOf('.');
          if (dotIndex !== -1) {
            name = name.substring(0, dotIndex) + '.' + ext;
          } else {
            name = name + '.' + ext;
          }
          
          // Check if compressed size is actually smaller. If not, and format is the same,
          // return original file to avoid inflating size.
          let finalFile = file;
          if (blob.size < file.size || outType !== file.type) {
            finalFile = new File([blob], name, { type: outType, lastModified: Date.now() });
          }
          
          resolve({
            compressedFile: finalFile,
            actualQuality: Math.round(qualityVal * 100),
            convertedFormat: finalFile.type !== file.type ? convertedFormat || outType.split('/')[1].toUpperCase() : undefined
          });
        },
        outType,
        outType === 'image/png' ? undefined : qualityVal
      );
    };
    
    img.onerror = (err) => {
      URL.revokeObjectURL(img.src);
      reject(err);
    };
    
    // 2. Set src AFTER setting event handlers to prevent race condition
    img.src = URL.createObjectURL(file);
  });
}
