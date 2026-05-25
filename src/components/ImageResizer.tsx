import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Upload, Download, Crop, RefreshCw, Lock, Unlock, X, Archive, Eye, UploadCloud, Zap } from 'lucide-react';
import JSZip from 'jszip';
import { ImageResizerFaq } from './ImageResizerFaq';
import { ImageResizerIllustration } from './ToolIllustration';

interface ImageResizerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type ResizeMode = 'pixels' | 'percent';
type FitMode = 'exact' | 'fit' | 'fill' | 'crop';
type CropAnchor = 'center' | 'top-left' | 'top' | 'top-right' | 'left' | 'right' | 'bottom-left' | 'bottom' | 'bottom-right';
type OutputFormat = 'original' | 'png' | 'jpg' | 'webp';
type ItemStatus = 'idle' | 'processing' | 'done' | 'error';

interface ResizeItem {
  id: string;
  file: File;
  previewUrl: string;
  naturalW: number;
  naturalH: number;
  imgEl?: HTMLImageElement;
  status: ItemStatus;
  outputBlob?: Blob;
  outputUrl?: string;
  outputSize?: number;
  outputW?: number;
  outputH?: number;
  error?: string;
}

const CROP_PRESETS: { label: string; w: number; h: number }[] = [
  { label: '1:1 Square',    w: 1,    h: 1 },
  { label: '16:9',          w: 16,   h: 9 },
  { label: '4:3',           w: 4,    h: 3 },
  { label: '3:2',           w: 3,    h: 2 },
  { label: '2:3 Portrait',  w: 2,    h: 3 },
  { label: '9:16 Story',    w: 9,    h: 16 },
  { label: 'A4 Portrait',   w: 210,  h: 297 },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function getMime(fmt: OutputFormat, file: File): string {
  if (fmt === 'original') return file.type || 'image/png';
  if (fmt === 'jpg') return 'image/jpeg';
  return `image/${fmt}`;
}

function getExt(fmt: OutputFormat, file: File): string {
  if (fmt === 'original') return file.name.split('.').pop() ?? 'png';
  return fmt;
}

function cropOffsetFree(
  srcW: number, srcH: number,
  dstW: number, dstH: number,
  fx: number, fy: number,
): { sx: number; sy: number } {
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const scaledW = srcW * scale;
  const scaledH = srcH * scale;
  return {
    sx: (dstW - scaledW) * fx,
    sy: (dstH - scaledH) * fy,
  };
}

async function processImage(
  file: File,
  targetW: number,
  targetH: number,
  fitMode: FitMode,
  cropFX: number,
  cropFY: number,
  outputFmt: OutputFormat,
  quality: number,
): Promise<{ blob: Blob; outW: number; outH: number }> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const srcW = img.naturalWidth;
      const srcH = img.naturalHeight;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;

      let outW = targetW;
      let outH = targetH;

      if (fitMode === 'exact') {
        canvas.width = outW;
        canvas.height = outH;
        if (getMime(outputFmt, file) === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
      } else if (fitMode === 'fit') {
        const scale = Math.min(outW / srcW, outH / srcH);
        outW = Math.round(srcW * scale);
        outH = Math.round(srcH * scale);
        canvas.width = outW;
        canvas.height = outH;
        ctx.drawImage(img, 0, 0, outW, outH);
      } else if (fitMode === 'fill') {
        const scale = Math.max(outW / srcW, outH / srcH);
        const scaledW = Math.round(srcW * scale);
        const scaledH = Math.round(srcH * scale);
        canvas.width = outW;
        canvas.height = outH;
        const sx = Math.round((outW - scaledW) / 2);
        const sy = Math.round((outH - scaledH) / 2);
        if (getMime(outputFmt, file) === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, sx, sy, scaledW, scaledH);
      } else {
        // crop
        canvas.width = outW;
        canvas.height = outH;
        const scale = Math.max(outW / srcW, outH / srcH);
        const scaledW = Math.round(srcW * scale);
        const scaledH = Math.round(srcH * scale);
        const { sx, sy } = cropOffsetFree(srcW, srcH, outW, outH, cropFX, cropFY);
        if (getMime(outputFmt, file) === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, Math.round(sx), Math.round(sy), scaledW, scaledH);
      }

      const mime = getMime(outputFmt, file);
      const q = mime === 'image/png' ? undefined : quality / 100;
      canvas.toBlob(blob => {
        if (blob) resolve({ blob, outW: canvas.width, outH: canvas.height });
        else reject(new Error('Canvas export failed'));
      }, mime, q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

const ANCHOR_GRID: CropAnchor[] = [
  'top-left', 'top', 'top-right',
  'left',     'center', 'right',
  'bottom-left', 'bottom', 'bottom-right',
];

const PREVIEW_MAX = 700;

interface CropPreviewProps {
  imgEl: HTMLImageElement;
  targetW: number;
  targetH: number;
  fitMode: FitMode;
  cropFreeX: number;
  cropFreeY: number;
  onCropChange: (fx: number, fy: number) => void;
}

const CropPreviewCanvas: React.FC<CropPreviewProps> = ({
  imgEl, targetW, targetH, fitMode, cropFreeX, cropFreeY, onCropChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; startFX: number; startFY: number } | null>(null);

  const nW = imgEl.naturalWidth;
  const nH = imgEl.naturalHeight;
  const ps = Math.min(PREVIEW_MAX / nW, PREVIEW_MAX / nH, 1);
  const cW = Math.round(nW * ps);
  const cH = Math.round(nH * ps);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = cW;
    canvas.height = cH;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, cW, cH);
    ctx.drawImage(imgEl, 0, 0, cW, cH);

    if (fitMode !== 'crop' || targetW <= 0 || targetH <= 0) return;

    const fillScale = Math.max(targetW / nW, targetH / nH);
    const wiggleW = Math.max(0, nW - targetW / fillScale);
    const wiggleH = Math.max(0, nH - targetH / fillScale);
    const srcX = cropFreeX * wiggleW;
    const srcY = cropFreeY * wiggleH;
    const srcCropW = targetW / fillScale;
    const srcCropH = targetH / fillScale;

    const rx = srcX * ps;
    const ry = srcY * ps;
    const rw = Math.min(srcCropW * ps, cW - rx);
    const rh = Math.min(srcCropH * ps, cH - ry);

    // Dark overlay via composite
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, cW, cH);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();

    // Redraw image inside crop rect
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    ctx.drawImage(imgEl, 0, 0, cW, cH);
    ctx.restore();

    // Rule of thirds
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(rx + rw * i / 3, ry); ctx.lineTo(rx + rw * i / 3, ry + rh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, ry + rh * i / 3); ctx.lineTo(rx + rw, ry + rh * i / 3); ctx.stroke();
    }
    ctx.restore();

    // Crop border
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);

    // Corner handles
    const hs = 10;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 2;
    for (const [hx, hy] of [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]] as [number, number][]) {
      ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
      ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
    }
  }, [imgEl, cW, cH, fitMode, targetW, targetH, cropFreeX, cropFreeY]);

  const canvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (cW / rect.width),
      y: (e.clientY - rect.top)  * (cH / rect.height),
    };
  };

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (fitMode !== 'crop') return;
    const { x, y } = canvasPos(e);
    dragRef.current = { startX: x, startY: y, startFX: cropFreeX, startFY: cropFreeY };
    e.preventDefault();
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const { x, y } = canvasPos(e);
    const dx = x - dragRef.current.startX;
    const dy = y - dragRef.current.startY;
    const fillScale = Math.max(targetW / nW, targetH / nH);
    const wiggleW = Math.max(0, nW - targetW / fillScale);
    const wiggleH = Math.max(0, nH - targetH / fillScale);
    const newFX = wiggleW > 0 ? Math.min(1, Math.max(0, (dragRef.current.startFX * wiggleW + dx / ps) / wiggleW)) : 0.5;
    const newFY = wiggleH > 0 ? Math.min(1, Math.max(0, (dragRef.current.startFY * wiggleH + dy / ps) / wiggleH)) : 0.5;
    onCropChange(newFX, newFY);
  };

  const onMouseUp = () => { dragRef.current = null; };

  const isCrop = fitMode === 'crop';

  return (
    <div className="irs-preview-wrap">
      <div className="irs-preview-label">
        <Eye size={13} />
        {isCrop ? 'Live Preview — drag to reposition crop' : 'Live Preview'}
      </div>
      <div className="irs-preview-canvas-container">
        <canvas
          ref={canvasRef}
          className={`irs-preview-canvas${isCrop ? ' draggable' : ''}`}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          style={{ touchAction: 'none', maxWidth: '100%', display: 'block' }}
        />
      </div>
    </div>
  );
};

export const ImageResizer: React.FC<ImageResizerProps> = ({ addToast }) => {
  const [items, setItems] = useState<ResizeItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resize settings
  const [resizeMode, setResizeMode] = useState<ResizeMode>('pixels');
  const [widthVal, setWidthVal] = useState('800');
  const [heightVal, setHeightVal] = useState('600');
  const [percentVal, setPercentVal] = useState('50');
  const [fitMode, setFitMode] = useState<FitMode>('fit');
  const [cropAnchor, setCropAnchor] = useState<CropAnchor>('center');
  const [cropFreeX, setCropFreeX] = useState(0.5);
  const [cropFreeY, setCropFreeY] = useState(0.5);
  const [lockAspect, setLockAspect] = useState(true);
  const [outputFmt, setOutputFmt] = useState<OutputFormat>('original');
  const [quality, setQuality] = useState(88);

  // For aspect-lock: use the first loaded image's ratio
  const aspectRef = useRef<number | null>(null);

  const loadImage = (file: File): Promise<ResizeItem> =>
    new Promise(resolve => {
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        aspectRef.current = aspectRef.current ?? img.naturalWidth / img.naturalHeight;
        resolve({
          id: Math.random().toString(36).slice(2),
          file,
          previewUrl: url,
          naturalW: img.naturalWidth,
          naturalH: img.naturalHeight,
          imgEl: img,
          status: 'idle',
        });
      };
      img.onerror = () => resolve({
        id: Math.random().toString(36).slice(2),
        file,
        previewUrl: url,
        naturalW: 0,
        naturalH: 0,
        status: 'idle',
      });
      img.src = url;
    });

  const addFiles = useCallback(async (files: File[]) => {
    const imgs = files.filter(f => f.type.startsWith('image/'));
    if (imgs.length < files.length) addToast('info', 'Non-images skipped', 'Only image files are accepted.');
    if (imgs.length === 0) return;
    const newItems = await Promise.all(imgs.map(loadImage));
    setItems(prev => [...prev, ...newItems]);
  }, [addToast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, [addFiles]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) { addFiles(Array.from(e.target.files)); e.target.value = ''; }
  };

  const removeItem = (id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (item) { URL.revokeObjectURL(item.previewUrl); if (item.outputUrl) URL.revokeObjectURL(item.outputUrl); }
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach(i => { URL.revokeObjectURL(i.previewUrl); if (i.outputUrl) URL.revokeObjectURL(i.outputUrl); });
    setItems([]);
  };

  // Aspect-locked width/height sync
  const handleWidthChange = (v: string) => {
    setWidthVal(v);
    if (lockAspect && aspectRef.current && v && !isNaN(Number(v))) {
      setHeightVal(Math.round(Number(v) / aspectRef.current).toString());
    }
  };
  const handleHeightChange = (v: string) => {
    setHeightVal(v);
    if (lockAspect && aspectRef.current && v && !isNaN(Number(v))) {
      setWidthVal(Math.round(Number(v) * aspectRef.current).toString());
    }
  };

  const getTargetDims = (naturalW: number, naturalH: number): { w: number; h: number } => {
    if (resizeMode === 'percent') {
      const p = Math.max(1, Number(percentVal) || 50) / 100;
      return { w: Math.max(1, Math.round(naturalW * p)), h: Math.max(1, Math.round(naturalH * p)) };
    }
    return {
      w: Math.max(1, Number(widthVal) || 800),
      h: Math.max(1, Number(heightVal) || 600),
    };
  };

  const processAll = async () => {
    const pending = items.filter(i => i.status === 'idle' || i.status === 'error');
    if (pending.length === 0) return;
    setIsProcessing(true);

    for (const item of pending) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'processing' } : i));
      try {
        const { w, h } = getTargetDims(item.naturalW, item.naturalH);
        const { blob, outW, outH } = await processImage(item.file, w, h, fitMode, cropFreeX, cropFreeY, outputFmt, quality);
        const outputUrl = URL.createObjectURL(blob);
        setItems(prev => prev.map(i => i.id === item.id
          ? { ...i, status: 'done', outputBlob: blob, outputUrl, outputSize: blob.size, outputW: outW, outputH: outH }
          : i
        ));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Processing failed';
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', error: msg } : i));
      }
    }

    setIsProcessing(false);
    addToast('success', 'Done', `${pending.length} image${pending.length !== 1 ? 's' : ''} resized.`);
  };

  const downloadItem = (item: ResizeItem) => {
    if (!item.outputUrl || !item.outputBlob) return;
    const ext = getExt(outputFmt, item.file);
    const base = item.file.name.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = item.outputUrl;
    a.download = `${base}_resized.${ext}`;
    a.click();
  };

  const downloadZip = async () => {
    const done = items.filter(i => i.status === 'done' && i.outputBlob);
    if (done.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      done.forEach(item => {
        const ext = getExt(outputFmt, item.file);
        const base = item.file.name.replace(/\.[^.]+$/, '');
        zip.file(`${base}_resized.${ext}`, item.outputBlob!);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `optipress_resized_${Date.now()}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'ZIP downloaded', `${done.length} resized images bundled.`);
    } catch { addToast('error', 'ZIP failed', 'Could not create ZIP archive.'); }
    finally { setIsZipping(false); }
  };

  // Reset done items when settings change so user can re-process
  const settingsKey = `${resizeMode}-${widthVal}-${heightVal}-${percentVal}-${fitMode}-${cropAnchor}-${outputFmt}-${quality}`;
  const prevSettingsRef = useRef(settingsKey);
  useEffect(() => {
    if (prevSettingsRef.current !== settingsKey && items.some(i => i.status === 'done')) {
      setItems(prev => prev.map(i => {
        if (i.status === 'done') {
          if (i.outputUrl) URL.revokeObjectURL(i.outputUrl);
          return { ...i, status: 'idle', outputBlob: undefined, outputUrl: undefined, outputSize: undefined };
        }
        return i;
      }));
    }
    prevSettingsRef.current = settingsKey;
  }, [settingsKey, items]);

  const doneCount = items.filter(i => i.status === 'done').length;
  const pendingCount = items.filter(i => i.status === 'idle' || i.status === 'error').length;
  const showQuality = outputFmt === 'jpg' || outputFmt === 'webp';

  if (items.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="tool-split-hero">
          <div className="tool-hero-left">
            <span className="tool-hero-eyebrow irs-eyebrow">
              <Crop size={12} /> Image Resizer &amp; Crop
            </span>
            <h1 className="tool-hero-h1">
              Resize &amp; Crop<br />
              <span className="irs-gradient-text">Images.</span>
            </h1>
            <p className="tool-hero-p">
              Set exact pixel dimensions, resize by percentage, or crop to a preset aspect ratio. Batch-process any number of images — entirely in your browser.
            </p>
            <div className="tool-chip-row">
              <span className="tool-chip chip-violet"><Crop size={11} /> Pixels or Percent</span>
              <span className="tool-chip chip-blue"><Lock size={11} /> Aspect Lock</span>
              <span className="tool-chip chip-slate"><Zap size={11} /> Batch Export</span>
            </div>
            <ImageResizerIllustration />
          </div>
          <div className="tool-hero-right">
            <div className="compressor-workspace">
              <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFilePick} />
              <div
                className={`dropzone${isDragging ? ' drag-active' : ''}`}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button" tabIndex={0}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
                aria-label="Drop images or click to browse"
              >
                <div className="dropzone-icon-container"><UploadCloud size={30} /></div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop images here</h2>
                  <p className="dropzone-desc">or click to browse</p>
                </div>
                <button className="btn" style={{ marginTop: '0.25rem' }} onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                  Select Images
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-limit">· Batch upload</span>
                </div>
              </div>
            </div>
            <div className="tool-mini-cards">
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-violet"><Crop size={16} /></div>
                <div>
                  <div className="tool-mini-title">Fit Mode Presets</div>
                  <div className="tool-mini-desc">Scale to fit, stretch to fill, or crop to an exact canvas — with drag-to-reposition.</div>
                </div>
              </div>
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-blue"><Zap size={16} /></div>
                <div>
                  <div className="tool-mini-title">Batch Output</div>
                  <div className="tool-mini-desc">Process multiple images at once and download them individually or as a ZIP.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <ImageResizerFaq />
      </div>
    );
  }

  return (
    <div className="irs-page animate-fade-in">
      <div className="irs-layout">
        {/* Settings sidebar */}
        <aside className="irs-sidebar">

          {/* Resize mode toggle */}
          <div className="irs-card">
            <h3 className="irs-card-title">Resize Mode</h3>
            <div className="irs-mode-tabs">
              <button className={`irs-mode-tab ${resizeMode === 'pixels' ? 'active' : ''}`} onClick={() => setResizeMode('pixels')}>Pixels</button>
              <button className={`irs-mode-tab ${resizeMode === 'percent' ? 'active' : ''}`} onClick={() => setResizeMode('percent')}>Percentage</button>
            </div>

            {resizeMode === 'pixels' ? (
              <div className="irs-dim-inputs">
                <div className="irs-dim-field">
                  <label className="irs-label">Width (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={16000}
                    value={widthVal}
                    onChange={e => handleWidthChange(e.target.value)}
                    className="irs-input"
                  />
                </div>
                <button
                  className={`irs-lock-btn ${lockAspect ? 'locked' : ''}`}
                  onClick={() => setLockAspect(v => !v)}
                  title={lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  aria-label={lockAspect ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                >
                  {lockAspect ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
                <div className="irs-dim-field">
                  <label className="irs-label">Height (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={16000}
                    value={heightVal}
                    onChange={e => handleHeightChange(e.target.value)}
                    className="irs-input"
                    disabled={lockAspect}
                  />
                </div>
              </div>
            ) : (
              <div className="irs-pct-row">
                <label className="irs-label">Scale</label>
                <div className="irs-pct-input-wrap">
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={percentVal}
                    onChange={e => setPercentVal(e.target.value)}
                    className="irs-input irs-input-pct"
                  />
                  <span className="irs-pct-unit">%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={200}
                  value={Math.min(200, Number(percentVal) || 50)}
                  onChange={e => setPercentVal(e.target.value)}
                  className="irs-range"
                />
              </div>
            )}
          </div>

          {/* Fit mode */}
          <div className="irs-card">
            <h3 className="irs-card-title">Fit Mode</h3>
            <div className="irs-fit-grid">
              {([
                { id: 'fit',   label: 'Fit',   desc: 'Scale down to fit, keep ratio' },
                { id: 'fill',  label: 'Fill',  desc: 'Scale up to fill, centered' },
                { id: 'crop',  label: 'Crop',  desc: 'Fill & crop to exact size' },
                { id: 'exact', label: 'Stretch', desc: 'Ignore ratio, stretch to fit' },
              ] as { id: FitMode; label: string; desc: string }[]).map(opt => (
                <button
                  key={opt.id}
                  className={`irs-fit-btn ${fitMode === opt.id ? 'active' : ''}`}
                  onClick={() => setFitMode(opt.id)}
                  title={opt.desc}
                >
                  <span className="irs-fit-label">{opt.label}</span>
                  <span className="irs-fit-desc">{opt.desc}</span>
                </button>
              ))}
            </div>

            {fitMode === 'crop' && (
              <div className="irs-anchor-section">
                <p className="irs-label" style={{ marginBottom: '0.5rem' }}>Crop Anchor</p>
                <div className="irs-anchor-grid">
                  {ANCHOR_GRID.map(a => (
                    <button
                      key={a}
                      className={`irs-anchor-btn ${cropAnchor === a ? 'active' : ''}`}
                      onClick={() => {
                        setCropAnchor(a);
                        setCropFreeX(a.includes('left') ? 0 : a.includes('right') ? 1 : 0.5);
                        setCropFreeY(a.includes('top')  ? 0 : a.includes('bottom') ? 1 : 0.5);
                      }}
                      title={a}
                      aria-label={a}
                    />
                  ))}
                </div>
                <div className="irs-crop-presets">
                  <p className="irs-label" style={{ marginBottom: '0.4rem', marginTop: '0.75rem' }}>Aspect Presets</p>
                  <div className="irs-preset-row">
                    {CROP_PRESETS.map(p => (
                      <button
                        key={p.label}
                        className="irs-preset-btn"
                        onClick={() => {
                          setResizeMode('pixels');
                          const baseW = Number(widthVal) || 800;
                          const ratio = p.w / p.h;
                          setWidthVal(String(baseW));
                          setHeightVal(String(Math.round(baseW / ratio)));
                          setLockAspect(false);
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Output format */}
          <div className="irs-card">
            <h3 className="irs-card-title">Output Format</h3>
            <div className="irs-fmt-pills">
              {(['original', 'webp', 'png', 'jpg'] as OutputFormat[]).map(fmt => (
                <button
                  key={fmt}
                  className={`irs-fmt-pill ${outputFmt === fmt ? 'active' : ''}`}
                  onClick={() => setOutputFmt(fmt)}
                >
                  {fmt === 'original' ? 'Original' : fmt.toUpperCase()}
                </button>
              ))}
            </div>
            {showQuality && (
              <div className="irs-quality-row">
                <span className="irs-label">Quality</span>
                <span className="irs-quality-val">{quality}%</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={quality}
                  onChange={e => setQuality(Number(e.target.value))}
                  className="irs-range"
                />
              </div>
            )}
          </div>
        </aside>

        {/* Main content */}
        <div className="irs-main">
          {/* Drop zone */}
          <div
            className={`irs-dropzone ${isDragging ? 'dragging' : ''} ${items.length > 0 ? 'compact' : ''}`}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
          >
            <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFilePick} />
            <Upload size={items.length > 0 ? 18 : 28} className="irs-dz-icon" />
            <div className="irs-dz-text">
              {items.length > 0 ? 'Drop more images or click to add' : 'Drop images here or click to browse'}
              {items.length === 0 && <span>JPG · PNG · WEBP · GIF · BMP — any image format</span>}
            </div>
          </div>

          {/* Single-image interactive preview */}
          {items.length === 1 && items[0].imgEl && (
            <CropPreviewCanvas
              imgEl={items[0].imgEl}
              targetW={(() => { const { w } = getTargetDims(items[0].naturalW, items[0].naturalH); return w; })()}
              targetH={(() => { const { h } = getTargetDims(items[0].naturalW, items[0].naturalH); return h; })()}
              fitMode={fitMode}
              cropFreeX={cropFreeX}
              cropFreeY={cropFreeY}
              onCropChange={(fx, fy) => { setCropFreeX(fx); setCropFreeY(fy); }}
            />
          )}

          {/* Action bar */}
          {items.length > 0 && (
            <div className="irs-action-bar">
              <div className="irs-stats">
                <span>{items.length} image{items.length !== 1 ? 's' : ''}</span>
                {doneCount > 0 && <span className="irs-stat-done">{doneCount} done</span>}
              </div>
              <div className="irs-actions">
                {doneCount > 0 && (
                  <button className="irs-btn irs-btn-zip" onClick={downloadZip} disabled={isZipping}>
                    {isZipping
                      ? <span className="irs-spin" style={{ width: 14, height: 14 }} />
                      : <Archive size={14} />}
                    ZIP All
                  </button>
                )}
                {pendingCount > 0 && (
                  <button className="irs-btn irs-btn-process" onClick={processAll} disabled={isProcessing}>
                    {isProcessing
                      ? <span className="irs-spin" style={{ width: 14, height: 14 }} />
                      : <Crop size={14} />}
                    {isProcessing ? 'Processing…' : `Resize ${pendingCount < items.length ? pendingCount + ' Remaining' : 'All'}`}
                  </button>
                )}
                <button className="irs-btn irs-btn-clear" onClick={clearAll} disabled={isProcessing}>
                  <RefreshCw size={14} /> Clear
                </button>
              </div>
            </div>
          )}

          {/* Image list */}
          {items.length > 0 && (
            <div className="irs-list">
              {items.map(item => (
                <div key={item.id} className={`irs-item irs-item-${item.status}`}>
                  <div className="irs-item-thumb-wrap">
                    <img src={item.outputUrl ?? item.previewUrl} alt={item.file.name} className="irs-item-thumb" />
                    {item.status === 'processing' && (
                      <div className="irs-thumb-overlay"><span className="irs-spin irs-spin-lg" /></div>
                    )}
                  </div>
                  <div className="irs-item-info">
                    <p className="irs-item-name" title={item.file.name}>{item.file.name}</p>
                    <p className="irs-item-dims">
                      {item.naturalW > 0 && `${item.naturalW} × ${item.naturalH}px`}
                      {item.status === 'done' && item.outputW && (
                        <> → <span className="irs-dims-new">{item.outputW} × {item.outputH}px</span></>
                      )}
                    </p>
                    <p className="irs-item-size">
                      {formatBytes(item.file.size)}
                      {item.outputSize != null && (
                        <> → <span className={item.outputSize < item.file.size ? 'irs-size-smaller' : 'irs-size-larger'}>{formatBytes(item.outputSize)}</span></>
                      )}
                    </p>
                    {item.error && <p className="irs-item-error">{item.error}</p>}
                  </div>
                  <div className="irs-item-actions">
                    {item.status === 'done' && (
                      <button className="irs-dl-btn" onClick={() => downloadItem(item)} title="Download" aria-label="Download">
                        <Download size={14} />
                      </button>
                    )}
                    <button className="irs-rm-btn" onClick={() => removeItem(item.id)} title="Remove" aria-label="Remove" disabled={isProcessing}>
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
