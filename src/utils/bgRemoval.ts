import { removeBackground as imglyRemoveBg } from '@imgly/background-removal';

export interface BgRemovalResult {
  url: string;
  blob: Blob;
}

export async function removeImageBackground(
  file: File,
  onProgress?: (stage: string, pct: number) => void,
): Promise<BgRemovalResult> {
  onProgress?.('Preparing image…', 5);

  const resultBlob = await imglyRemoveBg(file, {
    model: 'isnet_quint8',
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      if (total === 0) return;
      const pct = Math.round((current / total) * 100);
      const lower = key.toLowerCase();
      if (lower.includes('fetch') || lower.includes('download') || lower.includes('wasm') || lower.includes('ort')) {
        onProgress?.('Downloading AI model…', Math.round(5 + pct * 0.68));
      } else if (lower.includes('load') || lower.includes('init') || lower.includes('session')) {
        onProgress?.('Initializing model…', Math.round(73 + pct * 0.14));
      } else {
        onProgress?.('Removing background…', Math.round(87 + pct * 0.11));
      }
    },
  });

  onProgress?.('Done!', 100);
  return { url: URL.createObjectURL(resultBlob), blob: resultBlob };
}
