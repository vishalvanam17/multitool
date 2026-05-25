import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  MonitorSmartphone, Upload, Download, ArrowLeft,
  Zap, Shield, Layers, X, ImageIcon,
} from 'lucide-react';
import JSZip from 'jszip';
import { FaviconGeneratorIllustration } from './ToolIllustration';
import { FaviconGeneratorFaq } from './FaviconGeneratorFaq';

interface FaviconGeneratorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type ShapeType = 'square' | 'rounded' | 'circle';

const ICON_SIZES = [16, 32, 48, 96, 128, 180, 192, 256, 512];

interface GeneratedIcon {
  size: number;
  blob: Blob;
  url: string;
}

/* ── Canvas helpers ──────────────────────────────────────────────────────── */

function drawIconToCanvas(
  img: HTMLImageElement,
  size: number,
  bgColor: string,
  transparent: boolean,
  padding: number,
  shape: ShapeType,
  cornerRadius: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Clip path for shape
  const radius = shape === 'circle' ? size / 2 : shape === 'rounded' ? (cornerRadius / 100) * (size / 2) : 0;
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.clip();
  }

  // Background
  if (!transparent) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);
  }

  // Image with padding
  const pad = (padding / 100) * size;
  const drawX = pad;
  const drawY = pad;
  const drawW = size - pad * 2;
  const drawH = size - pad * 2;

  if (drawW > 0 && drawH > 0) {
    // Maintain aspect ratio, center
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = drawW, dh = drawH;
    if (aspect > 1) dh = drawW / aspect;
    else dw = drawH * aspect;
    const dx = drawX + (drawW - dw) / 2;
    const dy = drawY + (drawH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  return canvas;
}

async function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Canvas toBlob failed'))), type, 1);
  });
}

// ICO encoder: PNG-in-ICO (widely supported by all modern browsers/OS)
async function buildIco(entries: { size: number; blob: Blob }[]): Promise<Blob> {
  const buffers = await Promise.all(entries.map(e => e.blob.arrayBuffer()));
  const count = entries.length;
  const headerSz = 6 + count * 16;
  const header = new ArrayBuffer(headerSz);
  const v = new DataView(header);
  v.setUint16(0, 0, true);     // reserved
  v.setUint16(2, 1, true);     // type = ICO
  v.setUint16(4, count, true); // count

  let offset = headerSz;
  for (let i = 0; i < count; i++) {
    const sz = entries[i].size;
    const dirOff = 6 + i * 16;
    v.setUint8(dirOff + 0, sz >= 256 ? 0 : sz);  // width
    v.setUint8(dirOff + 1, sz >= 256 ? 0 : sz);  // height
    v.setUint8(dirOff + 2, 0);  // color count
    v.setUint8(dirOff + 3, 0);  // reserved
    v.setUint16(dirOff + 4, 1, true);   // planes
    v.setUint16(dirOff + 6, 32, true);  // bit count
    v.setUint32(dirOff + 8, buffers[i].byteLength, true);  // bytes
    v.setUint32(dirOff + 12, offset, true);  // offset
    offset += buffers[i].byteLength;
  }

  return new Blob([header, ...buffers], { type: 'image/x-icon' });
}

const WEBMANIFEST = (name: string) => JSON.stringify({
  name,
  short_name: name,
  icons: [
    { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
  ],
  theme_color: '#ffffff',
  background_color: '#ffffff',
  display: 'standalone',
}, null, 2);

/* ── Component ───────────────────────────────────────────────────────────── */

export const FaviconGenerator: React.FC<FaviconGeneratorProps> = ({ addToast, onNavigateHome }) => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [dragging, setDragging] = useState(false);

  // Settings
  const [transparent, setTransparent] = useState(true);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [padding, setPadding] = useState(0);
  const [shape, setShape] = useState<ShapeType>('square');
  const [cornerRadius, setCornerRadius] = useState(20);
  const [siteName, setSiteName] = useState('My App');

  // Output
  const [icons, setIcons] = useState<GeneratedIcon[]>([]);
  const [generating, setGenerating] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Revoke old object URLs on unmount
  useEffect(() => {
    return () => {
      icons.forEach(ic => URL.revokeObjectURL(ic.url));
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, []);

  const loadImage = useCallback((file: File) => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setImageFile(file);
    setIcons([]);
    const img = new Image();
    img.onload = () => setImgEl(img);
    img.src = url;
  }, [imageUrl]);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      addToast('error', 'Invalid File', 'Please upload an image file.');
      return;
    }
    loadImage(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleGenerate = async () => {
    if (!imgEl) return;
    setGenerating(true);
    icons.forEach(ic => URL.revokeObjectURL(ic.url));

    try {
      const generated: GeneratedIcon[] = [];
      for (const size of ICON_SIZES) {
        const canvas = drawIconToCanvas(imgEl, size, bgColor, transparent, padding, shape, cornerRadius);
        const blob = await canvasToBlob(canvas);
        generated.push({ size, blob, url: URL.createObjectURL(blob) });
      }
      setIcons(generated);
    } catch {
      addToast('error', 'Generation Failed', 'Could not render icons.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadZip = async () => {
    if (icons.length === 0) return;
    const zip = new JSZip();

    const bySize = Object.fromEntries(icons.map(ic => [ic.size, ic.blob]));

    // favicon.ico with 16, 32, 48
    const icoEntries = [16, 32, 48]
      .filter(s => bySize[s])
      .map(s => ({ size: s, blob: bySize[s] }));
    if (icoEntries.length > 0) {
      const ico = await buildIco(icoEntries);
      zip.file('favicon.ico', ico);
    }

    // Individual PNGs
    const pngMap: Record<number, string> = {
      16: 'favicon-16x16.png',
      32: 'favicon-32x32.png',
      48: 'favicon-48x48.png',
      96: 'favicon-96x96.png',
      128: 'icon-128x128.png',
      180: 'apple-touch-icon.png',
      192: 'android-chrome-192x192.png',
      256: 'icon-256x256.png',
      512: 'android-chrome-512x512.png',
    };
    for (const [size, filename] of Object.entries(pngMap)) {
      const blob = bySize[Number(size)];
      if (blob) zip.file(filename, blob);
    }

    // mstile (use 144 → we'll generate it separately if not in list, else 128)
    if (bySize[128]) zip.file('mstile-144x144.png', bySize[128]);

    // site.webmanifest
    zip.file('site.webmanifest', WEBMANIFEST(siteName));

    // browserconfig.xml for Windows
    const browserconfig = `<?xml version="1.0" encoding="utf-8"?>
<browserconfig>
  <msapplication>
    <tile>
      <square144x144logo src="/mstile-144x144.png"/>
      <TileColor>#ffffff</TileColor>
    </tile>
  </msapplication>
</browserconfig>`;
    zip.file('browserconfig.xml', browserconfig);

    // HTML snippet
    const htmlSnippet = `<!-- Favicon -->
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="msapplication-config" content="/browserconfig.xml">
<meta name="theme-color" content="#ffffff">`;
    zip.file('html-snippet.txt', htmlSnippet);

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(zipBlob);
    link.download = 'favicons.zip';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    addToast('success', 'ZIP Downloaded', `${icons.length + 3} files including favicon.ico, site.webmanifest, and HTML snippet.`);
  };

  // Preview icon (re-render on setting changes if img loaded)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!imgEl) return;
    const canvas = drawIconToCanvas(imgEl, 128, bgColor, transparent, padding, shape, cornerRadius);
    const url = canvas.toDataURL('image/png');
    setPreviewUrl(url);
  }, [imgEl, bgColor, transparent, padding, shape, cornerRadius]);

  const hasIcons = icons.length > 0;
  const previewSizes = [512, 192, 180, 128, 48, 32, 16];

  return (
    <div className="fvg-page">
      {/* ── Hero ── */}
      <div className="tool-split-hero">
        <div className="tool-hero-left">
          <span className="tool-hero-eyebrow fvg-eyebrow">
            <MonitorSmartphone size={13} /> Favicon Generator
          </span>
          <h1 className="tool-hero-h1">
            One Image.<br />
            <span className="fvg-gradient">Every Icon Size.</span>
          </h1>
          <p className="tool-hero-p">
            Upload any image and get a complete icon set — favicon.ico, Apple touch icon,
            Android Chrome icons, Windows tiles, and a site.webmanifest. All in one ZIP.
          </p>
          <div className="tool-chip-row">
            <span className="tool-chip chip-amber"><Zap size={11} /> Instant</span>
            <span className="tool-chip chip-teal"><Shield size={11} /> Zero Uploads</span>
            <span className="tool-chip chip-indigo"><Layers size={11} /> 11 Files</span>
          </div>
        </div>
        <div className="tool-hero-right">
          <FaviconGeneratorIllustration />
          <div className="tool-mini-cards">
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-violet"><MonitorSmartphone size={16} /></div>
              <div>
                <div className="tool-mini-title">9 Icon Sizes</div>
                <div className="tool-mini-desc">16, 32, 48, 96, 128, 180, 192, 256, and 512px PNGs.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-amber"><Download size={16} /></div>
              <div>
                <div className="tool-mini-title">ZIP Bundle</div>
                <div className="tool-mini-desc">favicon.ico, manifests, HTML snippet — ready to deploy.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-teal"><Shield size={16} /></div>
              <div>
                <div className="tool-mini-title">Zero Uploads</div>
                <div className="tool-mini-desc">Your image stays local — all rendering is in-browser.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Workspace ── */}
      <div className="fvg-workspace">
        {/* Settings */}
        <div className="fvg-settings-card card">
          <div className="fvg-section-header">
            <Upload size={15} />
            <span>Source Image</span>
          </div>

          {/* Dropzone */}
          {!imageFile ? (
            <div
              className={`fvg-dropzone ${dragging ? 'fvg-dropzone-active' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon size={32} className="fvg-dz-icon" />
              <p className="fvg-dz-title">Drop your image here</p>
              <p className="fvg-dz-sub">PNG, JPG, SVG, WebP — square image recommended</p>
              <button className="fvg-dz-btn">Browse File</button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => handleFiles(e.target.files)}
              />
            </div>
          ) : (
            <div className="fvg-file-row">
              {previewUrl && (
                <img src={previewUrl} className="fvg-thumb" alt="preview" />
              )}
              <div className="fvg-file-info">
                <span className="fvg-file-name">{imageFile.name}</span>
                <span className="fvg-file-dim">{imgEl ? `${imgEl.naturalWidth} × ${imgEl.naturalHeight}` : '…'}</span>
              </div>
              <button
                className="fvg-remove-btn"
                onClick={() => { setImageFile(null); setImageUrl(null); setImgEl(null); setIcons([]); setPreviewUrl(null); }}
                aria-label="Remove image"
              >
                <X size={14} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => handleFiles(e.target.files)}
              />
            </div>
          )}

          {/* Options */}
          <div className="fvg-section-header" style={{ marginTop: '0.5rem' }}>
            <MonitorSmartphone size={15} />
            <span>Icon Options</span>
          </div>

          {/* Background */}
          <div className="fvg-field">
            <label className="fvg-label">Background</label>
            <div className="fvg-bg-row">
              <button
                className={`fvg-bg-btn ${transparent ? 'active' : ''}`}
                onClick={() => setTransparent(true)}
              >
                <span className="fvg-checker-swatch" />
                Transparent
              </button>
              <button
                className={`fvg-bg-btn ${!transparent ? 'active' : ''}`}
                onClick={() => setTransparent(false)}
              >
                <span className="fvg-color-dot" style={{ background: bgColor }} />
                Color
              </button>
              {!transparent && (
                <div className="fvg-color-swatch-wrap">
                  <div className="fvg-color-swatch" style={{ background: bgColor }}>
                    <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} />
                  </div>
                  <span className="fvg-color-hex">{bgColor.toUpperCase()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Shape */}
          <div className="fvg-field">
            <label className="fvg-label">Shape</label>
            <div className="fvg-shape-row">
              {(['square', 'rounded', 'circle'] as ShapeType[]).map(s => (
                <button
                  key={s}
                  className={`fvg-shape-btn ${shape === s ? 'active' : ''}`}
                  onClick={() => setShape(s)}
                >
                  <span className={`fvg-shape-icon fvg-shape-${s}`} />
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            {shape === 'rounded' && (
              <div className="fvg-slider-row" style={{ marginTop: '0.5rem' }}>
                <span className="fvg-slider-label">Corner radius</span>
                <input
                  type="range" min={5} max={45} value={cornerRadius}
                  onChange={e => setCornerRadius(Number(e.target.value))}
                  className="fvg-slider"
                  style={{ '--fvg-fill': `${((cornerRadius - 5) / 40) * 100}%` } as React.CSSProperties}
                />
                <span className="fvg-slider-val">{cornerRadius}%</span>
              </div>
            )}
          </div>

          {/* Padding */}
          <div className="fvg-field">
            <div className="fvg-label-row">
              <label className="fvg-label">Padding</label>
              <span className="fvg-val">{padding}%</span>
            </div>
            <input
              type="range" min={0} max={40} value={padding}
              onChange={e => setPadding(Number(e.target.value))}
              className="fvg-slider"
              style={{ '--fvg-fill': `${(padding / 40) * 100}%` } as React.CSSProperties}
            />
          </div>

          {/* Site name for manifest */}
          <div className="fvg-field">
            <label className="fvg-label">App Name <span className="fvg-sublabel">(for site.webmanifest)</span></label>
            <input
              className="fvg-input"
              type="text"
              value={siteName}
              onChange={e => setSiteName(e.target.value)}
              placeholder="My App"
              maxLength={64}
            />
          </div>

          <button
            className="fvg-generate-btn"
            onClick={handleGenerate}
            disabled={!imgEl || generating}
          >
            {generating ? (
              <span className="fvg-spinner" />
            ) : (
              <MonitorSmartphone size={15} />
            )}
            {generating ? 'Generating…' : 'Generate Icons'}
          </button>
        </div>

        {/* Output */}
        <div className="fvg-output-sidebar">
          <div className="fvg-output-card card">
            <div className="fvg-section-header">
              <Layers size={15} />
              <span>Preview & Download</span>
            </div>

            {!hasIcons ? (
              <div className="fvg-empty-state">
                <MonitorSmartphone size={36} style={{ opacity: 0.18 }} />
                <p>Upload an image and click<br /><strong>Generate Icons</strong> to see your icons.</p>
              </div>
            ) : (
              <>
                {/* Icon grid preview */}
                <div className="fvg-preview-grid">
                  {previewSizes.map(size => {
                    const ic = icons.find(i => i.size === size);
                    if (!ic) return null;
                    return (
                      <div key={size} className="fvg-preview-item">
                        <div
                          className="fvg-preview-bg"
                          style={{ width: Math.min(size, 72), height: Math.min(size, 72) }}
                        >
                          <img
                            src={ic.url}
                            width={Math.min(size, 72)}
                            height={Math.min(size, 72)}
                            alt={`${size}px icon`}
                            style={{ imageRendering: size <= 32 ? 'pixelated' : 'auto' }}
                          />
                        </div>
                        <span className="fvg-preview-label">{size}×{size}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Files list */}
                <div className="fvg-files-list">
                  <p className="fvg-files-title">Included in ZIP</p>
                  {[
                    'favicon.ico (16, 32, 48px combined)',
                    'favicon-16x16.png',
                    'favicon-32x32.png',
                    'favicon-48x48.png',
                    'favicon-96x96.png',
                    'icon-128x128.png',
                    'apple-touch-icon.png (180×180)',
                    'android-chrome-192x192.png',
                    'icon-256x256.png',
                    'android-chrome-512x512.png',
                    'mstile-144x144.png',
                    'site.webmanifest',
                    'browserconfig.xml',
                    'html-snippet.txt',
                  ].map(f => (
                    <div key={f} className="fvg-file-entry">
                      <span className="fvg-file-dot" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>

                <button className="fvg-download-btn" onClick={handleDownloadZip}>
                  <Download size={15} /> Download ZIP
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* FAQ */}
      <FaviconGeneratorFaq />

      {/* Back */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
