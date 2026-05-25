import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload, Download, Trash2, Archive, Loader, PenLine,
  Type, Image as ImageIcon, X, CheckCircle, AlertCircle,
  RotateCw, LayoutGrid, UploadCloud, Lock,
} from 'lucide-react';
import JSZip from 'jszip';
import { WatermarkAdderFaq } from './WatermarkAdderFaq';
import { WatermarkAdderIllustration } from './ToolIllustration';

// ─── Types ────────────────────────────────────────────────────────────────────

type WmType = 'text' | 'logo';
type Position = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br';
type WmStatus = 'idle' | 'processing' | 'done' | 'error';

interface WmItem {
  id: string;
  file: File;
  previewUrl: string;
  status: WmStatus;
  resultBlob?: Blob;
  error?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const FONT_OPTIONS = ['Arial', 'Georgia', 'Impact', 'Verdana', 'Courier New', 'Times New Roman'];

const POS_GRID: Position[] = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(b: number): string {
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1048576).toFixed(2) + ' MB';
}

function posCoords(
  pos: Position, W: number, H: number,
  wmW: number, wmH: number, marginPct: number,
): { x: number; y: number } {
  const row = pos[0]; // t | m | b
  const col = pos[1]; // l | c | r
  const mx = W * marginPct / 100;
  const my = H * marginPct / 100;
  const x = col === 'l' ? mx : col === 'c' ? (W - wmW) / 2 : W - wmW - mx;
  const y = row === 't' ? my : row === 'm' ? (H - wmH) / 2 : H - wmH - my;
  return { x, y };
}

// ─── Core watermark renderer ──────────────────────────────────────────────────

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  W: number, H: number,
  wmType: WmType,
  text: string,
  fontFamily: string,
  fontSize: number,    // % of image width
  color: string,
  opacity: number,     // 0-100
  position: Position,
  marginPct: number,
  logoSize: number,    // % of image width
  rotation: number,   // degrees
  tile: boolean,
  logoImg: HTMLImageElement | null,
): void {
  ctx.save();
  ctx.globalAlpha = opacity / 100;

  if (wmType === 'text' && text.trim()) {
    const fSize = Math.max(8, Math.round(W * fontSize / 100));
    ctx.font = `bold ${fSize}px "${fontFamily}", sans-serif`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';

    const metrics = ctx.measureText(text);
    const wmW = metrics.width;
    const wmH = fSize * 1.25;
    const rad = (rotation * Math.PI) / 180;

    if (tile) {
      const padX = wmW * 2.0;
      const padY = wmH * 3.0;
      for (let ty = -padY; ty < H + padY * 2; ty += padY) {
        for (let tx = -padX; tx < W + padX * 2; tx += padX) {
          ctx.save();
          ctx.translate(tx + wmW / 2, ty + wmH / 2);
          ctx.rotate(rad);
          ctx.fillText(text, -wmW / 2, -wmH / 2);
          ctx.restore();
        }
      }
    } else {
      const { x, y } = posCoords(position, W, H, wmW, wmH, marginPct);
      ctx.save();
      ctx.translate(x + wmW / 2, y + wmH / 2);
      ctx.rotate(rad);
      ctx.fillText(text, -wmW / 2, -wmH / 2);
      ctx.restore();
    }
  } else if (wmType === 'logo' && logoImg) {
    const wmW = Math.round(W * logoSize / 100);
    const wmH = Math.round(wmW * logoImg.naturalHeight / (logoImg.naturalWidth || 1));
    const rad = (rotation * Math.PI) / 180;

    if (tile) {
      const padX = wmW * 2.5;
      const padY = wmH * 2.5;
      for (let ty = -padY; ty < H + padY * 2; ty += padY) {
        for (let tx = -padX; tx < W + padX * 2; tx += padX) {
          ctx.save();
          ctx.translate(tx + wmW / 2, ty + wmH / 2);
          ctx.rotate(rad);
          ctx.drawImage(logoImg, -wmW / 2, -wmH / 2, wmW, wmH);
          ctx.restore();
        }
      }
    } else {
      const { x, y } = posCoords(position, W, H, wmW, wmH, marginPct);
      ctx.save();
      ctx.translate(x + wmW / 2, y + wmH / 2);
      ctx.rotate(rad);
      ctx.drawImage(logoImg, -wmW / 2, -wmH / 2, wmW, wmH);
      ctx.restore();
    }
  }

  ctx.restore();
}

// ─── Off-screen renderer for batch processing ─────────────────────────────────

function renderToBlob(
  file: File,
  wmType: WmType,
  text: string,
  fontFamily: string,
  fontSize: number,
  color: string,
  opacity: number,
  position: Position,
  marginPct: number,
  logoSize: number,
  rotation: number,
  tile: boolean,
  logoImg: HTMLImageElement | null,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      drawWatermark(ctx, canvas.width, canvas.height, wmType, text, fontFamily, fontSize, color, opacity, position, marginPct, logoSize, rotation, tile, logoImg);
      const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
        mime,
        mime === 'image/jpeg' ? 0.92 : undefined,
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

interface WatermarkAdderProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const WatermarkAdder: React.FC<WatermarkAdderProps> = ({ addToast }) => {
  const [items, setItems] = useState<WmItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  // Watermark settings
  const [wmType, setWmType] = useState<WmType>('text');
  const [text, setText] = useState('© My Brand');
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontSize, setFontSize] = useState(5);
  const [color, setColor] = useState('#FFFFFF');
  const [opacity, setOpacity] = useState(70);
  const [position, setPosition] = useState<Position>('br');
  const [marginPct, setMarginPct] = useState(3);
  const [logoSize, setLogoSize] = useState(20);
  const [rotation, setRotation] = useState(0);
  const [tile, setTile] = useState(false);

  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [logoName, setLogoName] = useState('');

  // Preview state
  const [previewImg, setPreviewImg] = useState<HTMLImageElement | null>(null);
  const previewSrc = items[0]?.previewUrl ?? null;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Load preview image when first item changes
  useEffect(() => {
    if (!previewSrc) { setPreviewImg(null); return; }
    const img = new Image();
    img.onload = () => setPreviewImg(img);
    img.onerror = () => setPreviewImg(null);
    img.src = previewSrc;
  }, [previewSrc]);

  // Redraw preview canvas whenever image or any setting changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const MAX = 420;

    if (!previewImg) {
      canvas.width = MAX;
      canvas.height = 260;
      const grad = ctx.createLinearGradient(0, 0, MAX, 260);
      grad.addColorStop(0, '#EDEAE4');
      grad.addColorStop(1, '#D8D3CC');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, MAX, 260);
      ctx.fillStyle = 'rgba(107, 102, 97, 0.55)';
      ctx.font = '13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Upload an image to see a live preview', MAX / 2, 130);
      return;
    }

    let W = previewImg.naturalWidth;
    let H = previewImg.naturalHeight;
    if (W > MAX) { H = Math.round(H * MAX / W); W = MAX; }
    if (H > MAX) { W = Math.round(W * MAX / H); H = MAX; }

    canvas.width = W;
    canvas.height = H;
    ctx.drawImage(previewImg, 0, 0, W, H);
    drawWatermark(ctx, W, H, wmType, text, fontFamily, fontSize, color, opacity, position, marginPct, logoSize, rotation, tile, logoImg);
  }, [previewImg, wmType, text, fontFamily, fontSize, color, opacity, position, marginPct, logoSize, rotation, tile, logoImg]);

  // ── File handling ────────────────────────────────────────────────────────

  const addFiles = useCallback((files: File[]) => {
    const imgs = files.filter(f => f.type.startsWith('image/'));
    if (imgs.length < files.length) addToast('info', 'Non-images skipped', 'Only image files are supported.');
    if (imgs.length === 0) return;
    const newItems: WmItem[] = imgs.map(file => ({
      id: Math.random().toString(36).slice(2),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'idle',
    }));
    setItems(prev => [...prev, ...newItems]);
  }, [addToast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, [addFiles]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) { addFiles(Array.from(e.target.files)); e.target.value = ''; }
  };

  const handleLogoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) loadLogo(file);
  };

  const handleLogoInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadLogo(file);
    e.target.value = '';
  };

  const loadLogo = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); setLogoImg(img); setLogoName(file.name); };
    img.onerror = () => { URL.revokeObjectURL(url); addToast('error', 'Logo failed', 'Could not load the logo image.'); };
    img.src = url;
  };

  const removeItem = (id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach(i => URL.revokeObjectURL(i.previewUrl));
    setItems([]);
    addToast('info', 'Cleared', 'All images removed.');
  };

  // ── Watermark application ────────────────────────────────────────────────

  // Capture all settings by value for use in async loops
  const captureSettings = () => ({
    wmType, text, fontFamily, fontSize, color, opacity, position, marginPct, logoSize, rotation, tile, logoImg,
  });

  const applyToItem = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const s = captureSettings();
    setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'processing', resultBlob: undefined, error: undefined } : i));
    try {
      const blob = await renderToBlob(item.file, s.wmType, s.text, s.fontFamily, s.fontSize, s.color, s.opacity, s.position, s.marginPct, s.logoSize, s.rotation, s.tile, s.logoImg);
      setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'done', resultBlob: blob } : i));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed';
      setItems(prev => prev.map(i => i.id === id ? { ...i, status: 'error', error: msg } : i));
    }
  };

  const applyAll = async () => {
    if (items.length === 0 || isProcessingAll) return;
    const s = captureSettings();
    const snapshot = [...items];
    setIsProcessingAll(true);
    setItems(prev => prev.map(i => ({ ...i, status: 'processing' as const, resultBlob: undefined, error: undefined })));

    for (const item of snapshot) {
      try {
        const blob = await renderToBlob(item.file, s.wmType, s.text, s.fontFamily, s.fontSize, s.color, s.opacity, s.position, s.marginPct, s.logoSize, s.rotation, s.tile, s.logoImg);
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'done', resultBlob: blob } : i));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed';
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', error: msg } : i));
      }
    }

    setIsProcessingAll(false);
    addToast('success', 'Done', `Watermark applied to ${snapshot.length} image${snapshot.length !== 1 ? 's' : ''}.`);
  };

  // ── Downloads ────────────────────────────────────────────────────────────

  const downloadItem = (item: WmItem) => {
    if (!item.resultBlob) return;
    const ext = item.file.type === 'image/png' ? '.png' : '.jpg';
    const base = item.file.name.replace(/\.[^.]+$/, '');
    const url = URL.createObjectURL(item.resultBlob);
    const a = document.createElement('a');
    a.href = url; a.download = `${base}_watermarked${ext}`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const downloadZip = async () => {
    const done = items.filter(i => i.status === 'done' && i.resultBlob);
    if (done.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      done.forEach(item => {
        const ext = item.file.type === 'image/png' ? '.png' : '.jpg';
        const base = item.file.name.replace(/\.[^.]+$/, '');
        zip.file(`${base}_watermarked${ext}`, item.resultBlob!);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `optipress_watermarked_${Date.now()}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'ZIP downloaded', `${done.length} watermarked images bundled.`);
    } catch {
      addToast('error', 'ZIP failed', 'Could not create ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  const doneCount = items.filter(i => i.status === 'done').length;

  // ── Render ───────────────────────────────────────────────────────────────

  if (items.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="tool-split-hero">
          <div className="tool-hero-left">
            <span className="tool-hero-eyebrow wm-eyebrow">
              <PenLine size={12} /> Watermark Adder
            </span>
            <h1 className="tool-hero-h1">
              Watermark Your<br />
              <span className="wm-gradient-text">Images.</span>
            </h1>
            <p className="tool-hero-p">
              Stamp text or logo watermarks onto photos in batch — custom position, opacity, and size. Processed entirely in-browser. Nothing uploaded.
            </p>
            <div className="tool-chip-row">
              <span className="tool-chip chip-blue"><Type size={11} /> Text or Logo</span>
              <span className="tool-chip chip-indigo"><LayoutGrid size={11} /> 9 Positions</span>
              <span className="tool-chip chip-slate"><Lock size={11} /> Zero Uploads</span>
            </div>
            <WatermarkAdderIllustration />
          </div>
          <div className="tool-hero-right">
            <div className="compressor-workspace">
              <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileInput} />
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
                <div className="tool-mini-icon icon-blue"><PenLine size={16} /></div>
                <div>
                  <div className="tool-mini-title">Flexible Placement</div>
                  <div className="tool-mini-desc">9 anchor positions with adjustable opacity and size for precise watermark control.</div>
                </div>
              </div>
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-indigo"><ImageIcon size={16} /></div>
                <div>
                  <div className="tool-mini-title">Text &amp; Logo Support</div>
                  <div className="tool-mini-desc">Use any text with custom font and size, or upload a transparent PNG/SVG logo.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <WatermarkAdderFaq />
      </div>
    );
  }

  return (
    <div className="wm-page animate-fade-in">
      {/* Two-column workspace */}
      <div className="wm-workspace">

        {/* Left: Settings panel */}
        <div className="wm-controls">

          {/* Type selector */}
          <div className="wm-type-tabs">
            <button className={`wm-type-tab ${wmType === 'text' ? 'active' : ''}`} onClick={() => setWmType('text')}>
              <Type size={14} /> Text
            </button>
            <button className={`wm-type-tab ${wmType === 'logo' ? 'active' : ''}`} onClick={() => setWmType('logo')}>
              <ImageIcon size={14} /> Logo / Image
            </button>
          </div>

          {/* Text controls */}
          {wmType === 'text' && (
            <section className="wm-section">
              <label className="wm-label">Watermark Text</label>
              <input
                className="wm-input"
                type="text"
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="© Your Name"
                maxLength={120}
              />

              <label className="wm-label" style={{ marginTop: '0.75rem' }}>Font</label>
              <select className="wm-select" value={fontFamily} onChange={e => setFontFamily(e.target.value)}>
                {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>

              <div className="wm-slider-row" style={{ marginTop: '0.75rem' }}>
                <label className="wm-label">Font Size</label>
                <span className="wm-slider-val">{fontSize}%</span>
              </div>
              <input type="range" min={1} max={20} value={fontSize} onChange={e => setFontSize(Number(e.target.value))} className="wm-range" />
              <span className="wm-range-hint">% of image width</span>
            </section>
          )}

          {/* Logo controls */}
          {wmType === 'logo' && (
            <section className="wm-section">
              <label className="wm-label">Logo / Watermark Image</label>
              <div
                className={`wm-logo-dropzone ${logoImg ? 'has-logo' : ''}`}
                onDrop={handleLogoDrop}
                onDragOver={e => e.preventDefault()}
                onClick={() => logoInputRef.current?.click()}
              >
                <input ref={logoInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoInput} />
                {logoImg ? (
                  <span className="wm-logo-name"><CheckCircle size={14} /> {logoName}</span>
                ) : (
                  <>
                    <ImageIcon size={22} className="wm-logo-dz-icon" />
                    <span>Drop logo PNG/SVG or click to browse</span>
                    <span className="wm-logo-dz-hint">Transparent PNG works best</span>
                  </>
                )}
              </div>
              {logoImg && (
                <button className="wm-logo-clear-btn" onClick={() => { setLogoImg(null); setLogoName(''); }}>
                  <X size={11} /> Remove logo
                </button>
              )}

              <div className="wm-slider-row" style={{ marginTop: '0.85rem' }}>
                <label className="wm-label">Logo Size</label>
                <span className="wm-slider-val">{logoSize}%</span>
              </div>
              <input type="range" min={5} max={80} value={logoSize} onChange={e => setLogoSize(Number(e.target.value))} className="wm-range" />
              <span className="wm-range-hint">% of image width</span>
            </section>
          )}

          {/* Appearance */}
          <section className="wm-section">
            {wmType === 'text' && (
              <>
                <div className="wm-color-row">
                  <label className="wm-label">Text Color</label>
                  <div className="wm-color-wrap">
                    <input type="color" value={color} onChange={e => setColor(e.target.value)} className="wm-color-input" />
                    <span className="wm-color-val">{color.toUpperCase()}</span>
                  </div>
                </div>
                <div style={{ height: '0.75rem' }} />
              </>
            )}

            <div className="wm-slider-row">
              <label className="wm-label">Opacity</label>
              <span className="wm-slider-val">{opacity}%</span>
            </div>
            <input type="range" min={5} max={100} value={opacity} onChange={e => setOpacity(Number(e.target.value))} className="wm-range" />

            <div className="wm-slider-row" style={{ marginTop: '0.75rem' }}>
              <label className="wm-label"><RotateCw size={12} /> Rotation</label>
              <span className="wm-slider-val">{rotation}°</span>
            </div>
            <input type="range" min={-180} max={180} value={rotation} onChange={e => setRotation(Number(e.target.value))} className="wm-range" />

            <div className="wm-toggle-row" style={{ marginTop: '0.85rem' }}>
              <input id="wm-tile" type="checkbox" checked={tile} onChange={e => setTile(e.target.checked)} className="wm-checkbox" />
              <label htmlFor="wm-tile" className="wm-toggle-label">
                <LayoutGrid size={13} /> Tile across entire image
              </label>
            </div>
          </section>

          {/* Position picker */}
          {!tile && (
            <section className="wm-section">
              <h3 className="wm-section-title">Position</h3>
              <div className="wm-pos-grid">
                {POS_GRID.map(p => (
                  <button
                    key={p}
                    className={`wm-pos-btn ${position === p ? 'active' : ''}`}
                    onClick={() => setPosition(p)}
                    aria-label={`Position ${p}`}
                  />
                ))}
              </div>

              <div className="wm-slider-row" style={{ marginTop: '0.85rem' }}>
                <label className="wm-label">Margin</label>
                <span className="wm-slider-val">{marginPct}%</span>
              </div>
              <input type="range" min={0} max={15} value={marginPct} onChange={e => setMarginPct(Number(e.target.value))} className="wm-range" />
              <span className="wm-range-hint">Distance from edge</span>
            </section>
          )}

        </div>

        {/* Right: Preview + Dropzone + Action bar */}
        <div className="wm-preview-col">

          {/* Canvas preview */}
          <div className="wm-canvas-wrapper">
            <canvas ref={canvasRef} className="wm-canvas" />
          </div>
          <p className="wm-canvas-hint">Live preview · updates as you adjust settings</p>

          {/* Dropzone */}
          <div
            className={`wm-dropzone ${isDragging ? 'dragging' : ''} ${items.length > 0 ? 'compact' : ''}`}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
            aria-label="Drop images or click to browse"
          >
            <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileInput} />
            <Upload size={items.length > 0 ? 16 : 26} className="wm-dz-icon" />
            <div className="wm-dz-text">
              {items.length > 0 ? 'Drop more images or click to add' : 'Drop images here or click to browse'}
              {items.length === 0 && <span>JPG · PNG · WebP — any photo format</span>}
            </div>
          </div>

          {/* Action bar */}
          {items.length > 0 && (
            <div className="wm-action-bar">
              <div className="wm-stats">
                <span>{items.length} image{items.length !== 1 ? 's' : ''}</span>
                {doneCount > 0 && <span className="wm-stat-done">{doneCount} watermarked</span>}
              </div>
              <div className="wm-actions">
                {doneCount > 1 && (
                  <button className="wm-btn wm-btn-zip" onClick={downloadZip} disabled={isZipping}>
                    {isZipping ? <Loader size={13} className="wm-spin" /> : <Archive size={13} />}
                    Download ZIP
                  </button>
                )}
                <button className="wm-btn wm-btn-apply" onClick={applyAll} disabled={isProcessingAll}>
                  {isProcessingAll ? <Loader size={13} className="wm-spin" /> : <PenLine size={13} />}
                  {isProcessingAll ? 'Applying…' : doneCount === items.length ? 'Re-apply All' : `Apply to All ${items.length}`}
                </button>
                <button className="wm-btn wm-btn-clear" onClick={clearAll} disabled={isProcessingAll}>
                  <Trash2 size={13} /> Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image list */}
      {items.length > 0 && (
        <div className="wm-list">
          {items.map(item => (
            <div key={item.id} className={`wm-card wm-card-${item.status}`}>
              {/* Thumbnail */}
              <div className="wm-card-thumb">
                <img src={item.previewUrl} alt={item.file.name} />
                {item.status === 'processing' && (
                  <div className="wm-thumb-overlay"><Loader size={15} className="wm-spin" /></div>
                )}
                {item.status === 'done' && (
                  <div className="wm-thumb-overlay wm-overlay-done"><CheckCircle size={15} /></div>
                )}
                {item.status === 'error' && (
                  <div className="wm-thumb-overlay wm-overlay-error"><AlertCircle size={15} /></div>
                )}
              </div>

              {/* Info */}
              <div className="wm-card-info">
                <p className="wm-card-name" title={item.file.name}>{item.file.name}</p>
                <span className="wm-card-size">{formatBytes(item.file.size)}</span>
                {item.error && <p className="wm-card-error">{item.error}</p>}
              </div>

              {/* Buttons */}
              <div className="wm-card-btns">
                {item.status === 'idle' && (
                  <button className="wm-icon-btn wm-icon-btn-apply" onClick={() => applyToItem(item.id)} title="Apply watermark">
                    <PenLine size={13} />
                  </button>
                )}
                {item.status === 'done' && (
                  <button className="wm-icon-btn wm-icon-btn-dl" onClick={() => downloadItem(item)} title="Download watermarked image">
                    <Download size={13} />
                  </button>
                )}
                <button className="wm-icon-btn wm-icon-btn-rm" onClick={() => removeItem(item.id)} title="Remove">
                  <X size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
