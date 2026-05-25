import React, { useState, useRef, useCallback } from 'react';
import {
  UploadCloud, Scissors, Download, RefreshCw, ArrowLeft,
  Zap, Lock, ImageOff, HelpCircle, ScanLine,
} from 'lucide-react';
import { removeImageBackground } from '../utils/bgRemoval';
import { BgRemoverIllustration } from './BgRemoverIllustration';
import { BgRemoverFaq } from './BgRemoverFaq';

interface BackgroundRemoverProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type BgColorId = 'transparent' | '#FFFFFF' | '#000000' | '#F1F5F9' | 'custom';

const BG_PRESETS: { id: BgColorId; label: string }[] = [
  { id: 'transparent', label: 'Transparent' },
  { id: '#FFFFFF', label: 'White' },
  { id: '#000000', label: 'Black' },
  { id: '#F1F5F9', label: 'Light' },
];

const CHECKER = 'repeating-conic-gradient(#CBD5E1 0% 25%, #F8FAFC 0% 50%) 0 0 / 20px 20px';

export const BackgroundRemover: React.FC<BackgroundRemoverProps> = ({ addToast, onNavigateHome }) => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState('');
  const [sourceDimensions, setSourceDimensions] = useState({ width: 0, height: 0 });

  const [resultUrl, setResultUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [processingProgress, setProcessingProgress] = useState(0);

  const [isDragActive, setIsDragActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const [bgColor, setBgColor] = useState<BgColorId>('transparent');
  const [customColor, setCustomColor] = useState('#3B82F6');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveBg = bgColor === 'custom' ? customColor : bgColor;
  const previewBackground = showOriginal ? '#F1F5F9' : (effectiveBg === 'transparent' ? CHECKER : effectiveBg);

  const loadSourceImage = useCallback((file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      addToast('error', 'Unsupported Format', 'Please upload a JPG, PNG, or WebP image.');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSourceDimensions({ width: img.width, height: img.height });
      setSourceFile(file);
      setSourcePreviewUrl(url);
      setResultUrl('');
      setShowOriginal(false);
      addToast('info', 'Image Loaded', `Processing ${file.name}…`);
      processImage(file, url);
    };
    img.onerror = () => { URL.revokeObjectURL(url); addToast('error', 'Load Failed', 'Could not open this image.'); };
    img.src = url;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const processImage = async (file: File, previewUrl: string) => {
    setIsProcessing(true);
    setProcessingProgress(0);
    try {
      const { url } = await removeImageBackground(file, (stage, pct) => {
        setProcessingStage(stage);
        setProcessingProgress(pct);
      });
      setResultUrl(url);
      addToast('success', 'Background Removed!', 'Your image is ready to download.');
    } catch (err) {
      console.error('BG removal error:', err);
      addToast('error', 'Processing Failed', 'Could not remove background. Try a different image.');
    } finally {
      setIsProcessing(false);
      // suppress previewUrl from lint — it's only used as a dependency guard
      void previewUrl;
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setIsDragActive(true);
    else setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files?.[0]) loadSourceImage(e.dataTransfer.files[0]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) loadSourceImage(e.target.files[0]);
  };

  const handleDownload = async () => {
    if (!resultUrl || !sourceFile) return;
    const baseName = sourceFile.name.replace(/\.[^.]+$/, '');

    if (effectiveBg === 'transparent') {
      const link = document.createElement('a');
      link.href = resultUrl;
      link.download = `${baseName}-bg-removed.png`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      addToast('success', 'Downloaded', 'Transparent PNG saved.');
      return;
    }

    const img = new Image();
    img.src = resultUrl;
    await new Promise<void>((res) => { img.onload = () => res(); });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = effectiveBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) { addToast('error', 'Export Failed', 'Could not create image file.'); return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `${baseName}-bg-removed.png`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      addToast('success', 'Downloaded', 'Image with background saved.');
    }, 'image/png');
  };

  const handleReset = () => {
    if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setSourceFile(null); setSourcePreviewUrl('');
    setSourceDimensions({ width: 0, height: 0 }); setResultUrl('');
    setIsProcessing(false); setProcessingProgress(0);
  };

  /* ─── Empty state ─────────────────────────────────────────── */
  if (sourceFile === null) {
    return (
      <div className="animate-fade-in">
        <div className="bg-remover-split-layout">

          {/* Left: headline + chips + illustration */}
          <div className="bgrl-left">
            <span className="bgr-eyebrow">
              <Scissors size={12} /> Free Background Remover
            </span>
            <h1 className="bgr-hero-title">
              Remove Backgrounds.<br />
              <span className="bgr-gradient-text">In Seconds.</span>
            </h1>
            <p className="bgr-hero-desc">
              Erase backgrounds from portraits, products, and photos entirely in your browser.
              AI-powered precision — zero uploads, 100% private.
            </p>
            <div className="bgr-chip-row">
              <span className="bgr-chip bgr-chip-emerald"><ImageOff size={11} /> Object Detection</span>
              <span className="bgr-chip bgr-chip-sky"><Zap size={11} /> Instant Preview</span>
              <span className="bgr-chip bgr-chip-teal"><Lock size={11} /> Zero Uploads</span>
            </div>
            <div className="bgrl-illus">
              <BgRemoverIllustration />
            </div>
          </div>

          {/* Right: dropzone + feature mini-cards */}
          <div className="bgrl-right">
            <div className="compressor-workspace">
              <input
                ref={fileInputRef}
                type="file"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/webp"
              />
              <div
                className={`dropzone bgr-dropzone-modern ${isDragActive ? 'drag-active' : ''}`}
                onDragEnter={handleDrag} onDragOver={handleDrag}
                onDragLeave={handleDrag} onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button" tabIndex={0}
                aria-label="Upload image to remove background"
              >
                <div className="dropzone-icon-container bgr-dz-icon">
                  <UploadCloud size={30} />
                </div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop your image here</h2>
                  <p className="dropzone-desc">or click to select a file</p>
                </div>
                <button
                  className="btn bgr-dz-select-btn"
                  onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                >
                  Select Image
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-limit">· Max 20 MB</span>
                </div>
              </div>
            </div>

            <div className="up-features-mini">
              <div className="up-feature-mini-card">
                <div className="up-feature-mini-icon bgr-icon-emerald">
                  <ScanLine size={16} />
                </div>
                <div>
                  <div className="up-feature-mini-title">AI Precision Segmentation</div>
                  <div className="up-feature-mini-desc">
                    On-device ONNX model detects edges with pixel-level accuracy, preserving hair and fine details.
                  </div>
                </div>
              </div>
              <div className="up-feature-mini-card">
                <div className="up-feature-mini-icon bgr-icon-sky">
                  <Scissors size={16} />
                </div>
                <div>
                  <div className="up-feature-mini-title">Flexible Backgrounds</div>
                  <div className="up-feature-mini-desc">
                    Replace with transparent PNG, solid white, black, or any custom hex color for any use case.
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
        <BgRemoverFaq />
      </div>
    );
  }

  /* ─── Active state ────────────────────────────────────────── */
  return (
    <div className="animate-fade-in">
      <div className="workspace-layout-grid">

        {/* Left: result preview */}
        <div className="workspace-main-column">
          {isProcessing ? (
            /* ── Loading card ── */
            <div className="bgr-processing-card">
              <div className="bgr-processing-icon">
                <Scissors size={28} />
              </div>
              <h3 className="bgr-processing-title">Removing Background…</h3>
              <p className="bgr-processing-stage">{processingStage}</p>
              <div className="bgr-progress-track">
                <div className="bgr-progress-fill" style={{ width: `${processingProgress}%` }} />
              </div>
              <span className="bgr-processing-pct">{processingProgress}%</span>
              {processingProgress < 78 && (
                <p className="bgr-processing-note">
                  <HelpCircle size={12} />
                  First use downloads the AI model (~15 MB). Subsequent uses are instant.
                </p>
              )}
            </div>
          ) : (
            /* ── Result card ── */
            <div className="bgr-result-card">
              <div className="bgr-result-header">
                <div className="bgr-view-toggle">
                  <button
                    className={`bgr-view-btn ${!showOriginal ? 'active' : ''}`}
                    onClick={() => setShowOriginal(false)}
                  >Result</button>
                  <button
                    className={`bgr-view-btn ${showOriginal ? 'active' : ''}`}
                    onClick={() => setShowOriginal(true)}
                  >Original</button>
                </div>
                <span className="bgr-dim-badge">
                  {sourceDimensions.width} × {sourceDimensions.height}px
                </span>
              </div>

              <div
                className="bgr-result-preview"
                style={{ background: previewBackground }}
              >
                <img
                  src={showOriginal ? sourcePreviewUrl : (resultUrl || sourcePreviewUrl)}
                  alt={showOriginal ? 'Original photo' : 'Background removed'}
                  className="bgr-result-img"
                />
              </div>

              <div className="bgr-result-footer">
                {showOriginal ? 'Original image' : 'Background removed — drag the toggle to compare'}
              </div>
            </div>
          )}
        </div>

        {/* Right: settings panel */}
        <aside className="workspace-sidebar-column" style={{ position: 'sticky', top: '92px' }}>
          <div className="control-panel bgr-settings-panel">

            {/* Header */}
            <div className="cp-panel-header bgr-panel-header">
              <Scissors size={15} className="bgr-panel-icon" />
              <span className="cp-panel-title">Background Options</span>
              {isProcessing && <span className="up-processing-dot bgr-processing-dot" title="Processing…" />}
            </div>

            {/* Background color picker */}
            <div className="option-group">
              <span className="options-title">Background Color</span>
              <div className="bgr-swatch-row">
                {BG_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    className={`bgr-swatch ${bgColor === p.id ? 'active' : ''}`}
                    onClick={() => setBgColor(p.id)}
                    title={p.label}
                    style={{
                      background: p.id === 'transparent' ? CHECKER : p.id,
                      border: bgColor === p.id ? '2px solid #059669' : '2px solid var(--border-medium)',
                    }}
                  >
                    {bgColor === p.id && p.id !== 'transparent' && (
                      <span className="bgr-swatch-check" style={{ color: p.id === '#000000' ? '#fff' : '#059669' }}>✓</span>
                    )}
                    {bgColor === p.id && p.id === 'transparent' && (
                      <span className="bgr-swatch-check" style={{ color: '#059669', textShadow: '0 0 3px white' }}>✓</span>
                    )}
                  </button>
                ))}
              </div>
              <div className="bgr-custom-row">
                <label className="bgr-custom-label">Custom color</label>
                <div className="bgr-custom-input-wrap">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => { setCustomColor(e.target.value); setBgColor('custom'); }}
                    className="bgr-color-input"
                    title="Pick a custom background color"
                  />
                  <span
                    className={`bgr-custom-hex ${bgColor === 'custom' ? 'active' : ''}`}
                    onClick={() => setBgColor('custom')}
                  >{customColor.toUpperCase()}</span>
                </div>
              </div>
            </div>

            {/* Output info */}
            {sourceDimensions.width > 0 && (
              <div className="up-output-info bgr-output-info">
                <span className="up-output-label">Output</span>
                <span className="up-output-val" style={{ color: '#059669' }}>
                  {sourceDimensions.width} × {sourceDimensions.height}px PNG
                </span>
              </div>
            )}

            {/* Action buttons */}
            <div className="up-action-btns">
              <button
                className="btn bgr-download-btn"
                onClick={handleDownload}
                disabled={isProcessing || !resultUrl}
              >
                <Download size={16} />
                {isProcessing ? 'Processing…' : 'Download PNG'}
              </button>
              <button className="btn btn-secondary" onClick={handleReset} disabled={isProcessing}
                style={{ width: '100%', gap: '0.5rem' }}>
                <RefreshCw size={15} /> Select New Image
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
