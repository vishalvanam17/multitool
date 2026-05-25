import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud, Palette, RefreshCw, Download, ArrowLeft,
  Zap, Lock, Code2, Copy, Layers,
} from 'lucide-react';
import { extractPalette, generateSwatchDataUrl } from '../utils/palette';
import type { PaletteColor } from '../utils/palette';
import { ColorPaletteExtractorFaq } from './ColorPaletteExtractorFaq';
import { ColorPaletteExtractorIllustration } from './ToolIllustration';

interface ColorPaletteExtractorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const ColorPaletteExtractor: React.FC<ColorPaletteExtractorProps> = ({ addToast, onNavigateHome }) => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string>('');
  const [colorCount, setColorCount] = useState<number>(8);
  const [palette, setPalette] = useState<PaletteColor[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => { if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl); };
  }, [sourcePreviewUrl]);

  // Auto-extract whenever file or count changes
  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    setIsProcessing(true);
    const timer = setTimeout(async () => {
      try {
        const colors = await extractPalette(sourceFile, colorCount);
        if (active) setPalette(colors);
      } catch (err) {
        console.error('Palette extraction error:', err);
        if (active) addToast('error', 'Extraction Failed', 'Could not extract colors from this image.');
      } finally {
        if (active) setIsProcessing(false);
      }
    }, 80);
    return () => { active = false; clearTimeout(timer); };
  }, [sourceFile, colorCount]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setIsDragActive(true);
    else if (e.type === 'dragleave') setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files?.[0]) loadSourceImage(e.dataTransfer.files[0]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadSourceImage(e.target.files[0]);
    e.target.value = '';
  };

  const loadSourceImage = (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      addToast('error', 'Unsupported File Type', 'Please upload a JPG, PNG, WebP, or GIF image.');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setSourceFile(file);
    setSourcePreviewUrl(previewUrl);
    setPalette([]);
    addToast('success', 'Image Loaded', `Extracting palette from ${file.name}…`);
  };

  const triggerFileInput = () => fileInputRef.current?.click();

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex.toUpperCase());
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 1400);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleCopyHexAll = async () => {
    try {
      const text = palette.map(c => c.hex.toUpperCase()).join('\n');
      await navigator.clipboard.writeText(text);
      addToast('success', 'Copied!', `${palette.length} HEX codes copied to clipboard.`);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleCopyCss = async () => {
    try {
      const text = palette.map((c, i) => `--color-${i + 1}: ${c.hex.toUpperCase()};`).join('\n');
      await navigator.clipboard.writeText(text);
      addToast('success', 'Copied!', 'CSS custom properties copied to clipboard.');
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleDownloadSwatch = () => {
    if (!palette.length) return;
    const dataUrl = generateSwatchDataUrl(palette);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'color-palette.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Swatch Downloaded', 'Color palette PNG saved.');
  };

  const handleReset = () => {
    if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    setSourceFile(null); setSourcePreviewUrl('');
    setPalette([]); setCopiedHex(null);
  };

  const totalCount = palette.reduce((s, c) => s + c.count, 0);

  /* ─── Empty state ─────────────────────────────────────────── */
  if (sourceFile === null) {
    return (
      <div className="animate-fade-in">
        <div className="cpe-split-layout">

          {/* Left: headline + chips + features */}
          <div className="cpe-left">
            <span className="cpe-eyebrow">
              <Palette size={12} /> Color Palette Extractor
            </span>
            <h1 className="cpe-hero-title">
              Extract Colors.<br />
              <span className="cpe-gradient-text">Beautifully.</span>
            </h1>
            <p className="cpe-hero-desc">
              Pull dominant colors from any photo or graphic using k-means++ clustering.
              Copy as HEX codes, CSS variables, or download a swatch PNG — all in your browser.
            </p>
            <div className="cpe-chip-row">
              <span className="cpe-chip cpe-chip-teal"><Layers size={11} /> Up to 12 Colors</span>
              <span className="cpe-chip cpe-chip-rose"><Zap size={11} /> Instant Results</span>
              <span className="cpe-chip cpe-chip-violet"><Lock size={11} /> Zero Uploads</span>
            </div>

            <ColorPaletteExtractorIllustration />
          </div>

          {/* Right: dropzone */}
          <div className="cpe-right">
            <div className="compressor-workspace">
              <input
                ref={fileInputRef}
                type="file"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/webp,image/gif"
              />
              <div
                className={`dropzone cpe-dropzone-modern ${isDragActive ? 'drag-active' : ''}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                role="button"
                tabIndex={0}
                aria-label="Upload image for palette extraction"
              >
                <div className="dropzone-icon-container cpe-dz-icon">
                  <UploadCloud size={30} />
                </div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop your image here</h2>
                  <p className="dropzone-desc">or click to select a file</p>
                </div>
                <button
                  className="btn cpe-dz-select-btn"
                  onClick={(e) => { e.stopPropagation(); triggerFileInput(); }}
                >
                  Select Image
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-chip" style={{ background: 'rgba(13,148,136,0.08)', color: '#0d9488', border: '1px solid rgba(13,148,136,0.15)' }}>GIF</span>
                  <span className="dz-format-limit">· Max 20 MB</span>
                </div>
              </div>
            </div>
            <div className="cpe-features-mini">
              <div className="cpe-feature-mini-card">
                <div className="cpe-feature-mini-icon cpe-icon-teal">
                  <Palette size={16} />
                </div>
                <div>
                  <div className="cpe-feature-mini-title">k-Means++ Clustering</div>
                  <div className="cpe-feature-mini-desc">
                    Finds the most representative colors using distance-weighted initialization — no blurry averages.
                  </div>
                </div>
              </div>
              <div className="cpe-feature-mini-card">
                <div className="cpe-feature-mini-icon cpe-icon-rose">
                  <Code2 size={16} />
                </div>
                <div>
                  <div className="cpe-feature-mini-title">3 Export Formats</div>
                  <div className="cpe-feature-mini-desc">
                    Copy HEX codes, CSS custom properties, or download a labeled swatch PNG ready for design tools.
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
        <ColorPaletteExtractorFaq />
      </div>
    );
  }

  /* ─── Active state ────────────────────────────────────────── */
  return (
    <div className="animate-fade-in">
      <div className="workspace-layout-grid">

        {/* Left: preview + palette */}
        <div className="workspace-main-column">

          {/* Image preview */}
          <div className="cpe-preview-card">
            <img src={sourcePreviewUrl} alt="Source" className="cpe-preview-img" />
          </div>

          {/* Palette swatches */}
          <div className="cpe-palette-section">
            <div className="cpe-palette-header">
              <span className="cpe-palette-title">Extracted Palette</span>
              {!isProcessing && palette.length > 0 && (
                <span className="cpe-palette-count">{palette.length} colors</span>
              )}
            </div>

            {isProcessing ? (
              <div className="cpe-processing">
                <div className="cpe-processing-dots">
                  <span /><span /><span />
                </div>
                <span>Extracting colors…</span>
              </div>
            ) : (
              <div className="cpe-palette-grid">
                {palette.map(color => {
                  const pct = totalCount > 0 ? Math.round((color.count / totalCount) * 100) : 0;
                  return (
                    <button
                      key={color.hex}
                      className={`cpe-swatch ${copiedHex === color.hex ? 'cpe-swatch-copied' : ''}`}
                      onClick={() => handleCopyHex(color.hex)}
                      title={`Click to copy ${color.hex.toUpperCase()}`}
                    >
                      <div className="cpe-swatch-color" style={{ background: color.hex }} />
                      <div className="cpe-swatch-footer">
                        <span className="cpe-swatch-hex">
                          {copiedHex === color.hex ? 'Copied!' : color.hex.toUpperCase()}
                        </span>
                        <span className="cpe-swatch-pct">{pct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <ColorPaletteExtractorFaq />
        </div>

        {/* Right: settings */}
        <aside className="workspace-sidebar-column" style={{ position: 'sticky', top: '92px' }}>
          <div className="control-panel cpe-settings-panel">

            {/* Header */}
            <div className="cp-panel-header cpe-panel-header">
              <Palette size={15} className="cpe-panel-icon" />
              <span className="cp-panel-title">Palette Settings</span>
              {isProcessing && <span className="up-processing-dot" title="Extracting…" />}
            </div>

            {/* Color count slider */}
            <div className="slider-group">
              <div className="slider-header">
                <span className="slider-label">Number of Colors</span>
                <span className="slider-value up-slider-value">{colorCount}</span>
              </div>
              <input
                type="range" min="4" max="12" value={colorCount}
                onChange={(e) => setColorCount(parseInt(e.target.value))}
                aria-label="Color Count Slider"
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.3rem' }}>
                6–8 works best for most photos.
              </span>
            </div>

            {/* Export options */}
            {palette.length > 0 && !isProcessing && (
              <div className="cpe-export-section">
                <span className="cpe-export-title">Export Palette</span>
                <button className="cpe-export-btn" onClick={handleCopyHexAll}>
                  <Copy size={13} />
                  Copy HEX Codes
                </button>
                <button className="cpe-export-btn" onClick={handleCopyCss}>
                  <Code2 size={13} />
                  Copy CSS Variables
                </button>
                <button className="cpe-export-btn cpe-export-btn-dl" onClick={handleDownloadSwatch}>
                  <Download size={13} />
                  Download Swatch PNG
                </button>
              </div>
            )}

            {/* Actions */}
            <div className="up-action-btns">
              <button className="btn btn-secondary" onClick={handleReset}
                style={{ width: '100%', gap: '0.5rem' }}>
                <RefreshCw size={15} /> Select Different Image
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
