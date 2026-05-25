import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud, Grid3x3, Download, ArrowLeft, RefreshCw,
  Plus, X, Zap, Lock, Layers,
} from 'lucide-react';
import {
  renderCollage, getCellRect, LAYOUTS, OUTPUT_SIZES, ASPECT_LABELS,
} from '../utils/collage';
import type { CollageLayout } from '../utils/collage';
import { PhotoCollageMakerFaq } from './PhotoCollageMakerFaq';
import { PhotoCollageMakerIllustration } from './ToolIllustration';

interface PhotoCollageMakerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface CollageImage {
  id: string;
  file: File;
  url: string;
  element: HTMLImageElement;
}

type AspectRatioId = 'square' | 'landscape' | 'portrait' | 'wide';

function getPreviewSize(ar: AspectRatioId): [number, number] {
  const BASE = 900;
  const [ow, oh] = OUTPUT_SIZES[ar];
  if (ow >= oh) return [BASE, Math.round(BASE * oh / ow)];
  return [Math.round(BASE * ow / oh), BASE];
}

function LayoutThumb({ layout, size = 32 }: { layout: CollageLayout; size?: number }) {
  const gap = 1.5;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="currentColor">
      {layout.cells.map((cell, i) => {
        const r = getCellRect(cell, layout, size, size, gap);
        return <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={1} />;
      })}
    </svg>
  );
}

export const PhotoCollageMaker: React.FC<PhotoCollageMakerProps> = ({ addToast, onNavigateHome }) => {
  const [images, setImages] = useState<CollageImage[]>([]);
  const [layout, setLayout] = useState<CollageLayout>(LAYOUTS[6]); // grid-4 default
  const [gap, setGap] = useState<number>(10);
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>('square');
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mainInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => { urlsRef.current.forEach(u => URL.revokeObjectURL(u)); };
  }, []);

  // Re-render canvas whenever anything changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const [pw, ph] = getPreviewSize(aspectRatio);
    canvas.width = pw; canvas.height = ph;
    const [ow] = OUTPUT_SIZES[aspectRatio];
    const scaledGap = Math.round(gap * pw / ow);
    const imageEls = layout.cells.map((_, i) => i < images.length ? images[i].element : null);
    renderCollage(canvas, imageEls, layout, scaledGap, bgColor);
  }, [images, layout, gap, bgColor, aspectRatio]);

  const handleFilesAdded = (files: File[]) => {
    const valid = files.filter(f => f.type.startsWith('image/'));
    if (!valid.length) { addToast('error', 'Unsupported Files', 'Please upload image files (JPG, PNG, WebP, etc.).'); return; }
    let loaded = 0;
    valid.forEach(file => {
      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      const el = new Image();
      el.onload = () => {
        loaded++;
        setImages(prev => [...prev, { id: Math.random().toString(36).slice(2, 9), file, url, element: el }]);
        if (loaded === valid.length) {
          addToast('success', 'Photos Added', `${valid.length} photo${valid.length > 1 ? 's' : ''} added to collage.`);
        }
      };
      el.onerror = () => URL.revokeObjectURL(url);
      el.src = url;
    });
  };

  // Empty-state drag handlers
  const handleEmptyDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setIsDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };
  const handleEmptyDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files.length) handleFilesAdded(Array.from(e.dataTransfer.files));
  };

  // Active-state canvas drop (add more images)
  const handleCanvasDrag = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setIsDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };
  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files.length) handleFilesAdded(Array.from(e.dataTransfer.files));
  };

  // Strip drag-to-reorder
  const handleStripDragStart = (e: React.DragEvent, idx: number) => {
    e.dataTransfer.effectAllowed = 'move';
    setDragIdx(idx);
  };
  const handleStripDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIdx(idx);
  };
  const handleStripDrop = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx !== null && dragIdx !== idx) {
      setImages(prev => {
        const next = [...prev];
        const [moved] = next.splice(dragIdx, 1);
        next.splice(idx, 0, moved);
        return next;
      });
    }
    setDragIdx(null); setDragOverIdx(null);
  };
  const handleStripDragEnd = () => { setDragIdx(null); setDragOverIdx(null); };

  const removeImage = (id: string) => {
    setImages(prev => {
      const img = prev.find(i => i.id === id);
      if (img) {
        URL.revokeObjectURL(img.url);
        urlsRef.current = urlsRef.current.filter(u => u !== img.url);
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const handleDownload = () => {
    const [ow, oh] = OUTPUT_SIZES[aspectRatio];
    const out = document.createElement('canvas');
    out.width = ow; out.height = oh;
    const imageEls = layout.cells.map((_, i) => i < images.length ? images[i].element : null);
    renderCollage(out, imageEls, layout, gap, bgColor);
    out.toBlob(blob => {
      if (!blob) { addToast('error', 'Download Failed', 'Could not generate the collage image.'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `collage-${Date.now()}.jpg`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'Collage Downloaded', 'Your collage has been saved.');
    }, 'image/jpeg', 0.95);
  };

  const handleClearAll = () => {
    images.forEach(img => URL.revokeObjectURL(img.url));
    urlsRef.current = [];
    setImages([]);
  };

  /* ─── Empty state ─────────────────────────────────────────── */
  if (images.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="pcm-split-layout">

          <div className="pcm-left">
            <span className="pcm-eyebrow">
              <Grid3x3 size={12} /> Photo Collage Maker
            </span>
            <h1 className="pcm-hero-title">
              Arrange Photos.<br />
              <span className="pcm-gradient-text">Tell Your Story.</span>
            </h1>
            <p className="pcm-hero-desc">
              Pick from 10 layout presets, drag to reorder your photos,
              and download a high-resolution collage — entirely in your browser.
              No uploads, no sign-up, no watermarks.
            </p>
            <div className="pcm-chip-row">
              <span className="pcm-chip pcm-chip-orange"><Layers size={11} /> 10 Layout Presets</span>
              <span className="pcm-chip pcm-chip-rose"><Zap size={11} /> Drag to Reorder</span>
              <span className="pcm-chip pcm-chip-slate"><Lock size={11} /> Zero Uploads</span>
            </div>

            <PhotoCollageMakerIllustration />
          </div>

          <div className="pcm-right">
            <div className="compressor-workspace">
              <input
                ref={mainInputRef}
                type="file" multiple accept="image/*"
                style={{ display: 'none' }}
                onChange={e => { if (e.target.files) { handleFilesAdded(Array.from(e.target.files)); e.target.value = ''; } }}
              />
              <div
                className={`dropzone${isDragActive ? ' drag-active' : ''}`}
                onDragEnter={handleEmptyDrag}
                onDragOver={handleEmptyDrag}
                onDragLeave={(e) => { e.preventDefault(); setIsDragActive(false); }}
                onDrop={handleEmptyDrop}
                onClick={() => mainInputRef.current?.click()}
                role="button" tabIndex={0}
                aria-label="Upload photos for collage"
              >
                <div className="dropzone-icon-container">
                  <UploadCloud size={30} />
                </div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop your photos here</h2>
                  <p className="dropzone-desc">or click to select multiple files</p>
                </div>
                <button className="btn" style={{ marginTop: '0.25rem' }} onClick={e => { e.stopPropagation(); mainInputRef.current?.click(); }}>
                  Select Photos
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-limit">· Multiple files supported</span>
                </div>
              </div>
            </div>
            <div className="pcm-features-mini">
              <div className="pcm-feature-mini-card">
                <div className="pcm-feature-mini-icon pcm-icon-orange">
                  <Grid3x3 size={16} />
                </div>
                <div>
                  <div className="pcm-feature-mini-title">Grid &amp; Feature Layouts</div>
                  <div className="pcm-feature-mini-desc">
                    Uniform grids, side-by-side, and cinematic feature layouts — swap between them any time.
                  </div>
                </div>
              </div>
              <div className="pcm-feature-mini-card">
                <div className="pcm-feature-mini-icon pcm-icon-rose">
                  <Download size={16} />
                </div>
                <div>
                  <div className="pcm-feature-mini-title">High-Res Download</div>
                  <div className="pcm-feature-mini-desc">
                    Output at up to 1920×1080px JPEG — ready for social, print, and sharing.
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
        <PhotoCollageMakerFaq />
      </div>
    );
  }

  /* ─── Active state ────────────────────────────────────────── */
  return (
    <div className="animate-fade-in">
      <div className="workspace-layout-grid">

        {/* Left: canvas + strip + FAQ */}
        <div className="workspace-main-column">

          {/* Canvas */}
          <div
            className={`pcm-canvas-card ${isDragActive ? 'pcm-canvas-card-drag' : ''}`}
            onDragEnter={handleCanvasDrag}
            onDragOver={handleCanvasDrag}
            onDragLeave={() => setIsDragActive(false)}
            onDrop={handleCanvasDrop}
          >
            <canvas ref={canvasRef} className="pcm-canvas" style={{ width: '100%', height: 'auto', display: 'block' }} />
            {isDragActive && (
              <div className="pcm-canvas-drop-overlay">
                <UploadCloud size={32} />
                <span>Drop photos to add</span>
              </div>
            )}
          </div>

          {/* Photo strip */}
          <div className="pcm-strip">
            <div className="pcm-strip-header">
              <span className="pcm-strip-title">Photos ({images.length})</span>
              <span className="pcm-strip-hint">
                Drag to reorder · {layout.cells.length} slot{layout.cells.length !== 1 ? 's' : ''} in "{layout.label}"
              </span>
            </div>
            <div className="pcm-strip-list">
              {images.map((img, i) => (
                <div
                  key={img.id}
                  className={`pcm-strip-item${dragOverIdx === i && dragIdx !== i ? ' pcm-strip-item-over' : ''}${i >= layout.cells.length ? ' pcm-strip-item-unused' : ''}`}
                  draggable
                  onDragStart={e => handleStripDragStart(e, i)}
                  onDragOver={e => handleStripDragOver(e, i)}
                  onDrop={e => handleStripDrop(e, i)}
                  onDragEnd={handleStripDragEnd}
                >
                  <span className="pcm-strip-slot">{i + 1}</span>
                  <img src={img.url} alt="" className="pcm-strip-thumb" draggable={false} />
                  <button className="pcm-strip-remove" onClick={() => removeImage(img.id)} title="Remove">
                    <X size={10} />
                  </button>
                </div>
              ))}
              {/* Add more */}
              <button className="pcm-strip-add" onClick={() => addInputRef.current?.click()} title="Add more photos">
                <Plus size={18} />
              </button>
              <input
                ref={addInputRef}
                type="file" multiple accept="image/*"
                style={{ display: 'none' }}
                onChange={e => { if (e.target.files) { handleFilesAdded(Array.from(e.target.files)); e.target.value = ''; } }}
              />
            </div>
          </div>

          <PhotoCollageMakerFaq />
        </div>

        {/* Right: settings */}
        <aside className="workspace-sidebar-column" style={{ position: 'sticky', top: '92px' }}>
          <div className="control-panel pcm-settings-panel">

            {/* Header */}
            <div className="cp-panel-header pcm-panel-header">
              <Grid3x3 size={15} className="pcm-panel-icon" />
              <span className="cp-panel-title">Collage Settings</span>
            </div>

            {/* Layout picker */}
            <div className="option-group">
              <span className="options-title">Layout — {layout.label}</span>
              <div className="pcm-layouts-grid">
                {LAYOUTS.map(l => (
                  <button
                    key={l.id}
                    className={`pcm-layout-btn ${layout.id === l.id ? 'active' : ''}`}
                    onClick={() => setLayout(l)}
                    title={l.label}
                  >
                    <LayoutThumb layout={l} size={30} />
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect ratio */}
            <div className="option-group">
              <span className="options-title">Aspect Ratio</span>
              <div className="pcm-ar-row">
                {(Object.keys(ASPECT_LABELS) as AspectRatioId[]).map(ar => (
                  <button
                    key={ar}
                    className={`pcm-ar-btn ${aspectRatio === ar ? 'active' : ''}`}
                    onClick={() => setAspectRatio(ar)}
                  >
                    {ASPECT_LABELS[ar]}
                  </button>
                ))}
              </div>
            </div>

            {/* Gap */}
            <div className="slider-group">
              <div className="slider-header">
                <span className="slider-label">Gap Between Photos</span>
                <span className="slider-value up-slider-value">{gap}px</span>
              </div>
              <input
                type="range" min="0" max="50" step="2" value={gap}
                onChange={e => setGap(parseInt(e.target.value))}
                aria-label="Gap slider"
              />
            </div>

            {/* Background color */}
            <div className="option-group">
              <span className="options-title">Background Color</span>
              <div className="pcm-bg-row">
                {['#ffffff', '#000000', '#f1f0ed', '#1c1917'].map(c => (
                  <button
                    key={c}
                    className={`pcm-bg-swatch ${bgColor === c ? 'active' : ''}`}
                    style={{ background: c, border: c === '#ffffff' ? '1px solid var(--border-medium)' : 'none' }}
                    onClick={() => setBgColor(c)}
                    title={c}
                  />
                ))}
                <label className="pcm-bg-custom" title="Custom color">
                  <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} />
                  <span className="pcm-bg-custom-label">Custom</span>
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="up-action-btns">
              <button className="btn pcm-btn-download" onClick={handleDownload}>
                <Download size={16} />
                Download Collage
              </button>
              <button className="btn btn-secondary" onClick={handleClearAll}
                style={{ width: '100%', gap: '0.5rem' }}>
                <RefreshCw size={15} /> Clear All &amp; Start Over
              </button>
              <button className="btn btn-ghost" onClick={onNavigateHome}
                style={{ width: '100%', gap: '0.5rem', justifyContent: 'center' }}>
                <ArrowLeft size={15} /> Back to Home
              </button>
            </div>

          </div>
        </aside>
      </div>
    </div>
  );
};
