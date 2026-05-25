import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud, Wand2, RefreshCw, Download, ArrowLeft,
  HelpCircle, Zap, Lock, Layers,
} from 'lucide-react';
import { denoiseImageFile } from '../utils/denoise';
import type { DenoiseOptions } from '../utils/denoise';
import { CompareSlider } from './CompareSlider';
import { PhotoDenoiserFaq } from './PhotoDenoiserFaq';
import { PhotoDenoiserIllustration } from './ToolIllustration';

interface PhotoDenoiserProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type Strength = 'light' | 'medium' | 'strong' | 'jpeg';

const STRENGTH_LABELS: Record<Strength, string> = {
  light:  'Light',
  medium: 'Medium',
  strong: 'Strong',
  jpeg:   'JPEG Artifacts',
};

export const PhotoDenoiser: React.FC<PhotoDenoiserProps> = ({ addToast, onNavigateHome }) => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string>('');
  const [sourceDimensions, setSourceDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  const [strength, setStrength] = useState<Strength>('medium');
  const [sharpen, setSharpen] = useState<number>(35);

  const [resultUrl, setResultUrl] = useState<string>('');
  const [resultDimensions, setResultDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const [hasProcessed, setHasProcessed] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [sourcePreviewUrl, resultUrl]);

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
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      addToast('error', 'Unsupported File Type', 'Please upload a JPG, PNG, or WebP image.');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSourceDimensions({ width: img.width, height: img.height });
      setSourceFile(file);
      setSourcePreviewUrl(previewUrl);
      if (resultUrl) { URL.revokeObjectURL(resultUrl); setResultUrl(''); }
      setResultDimensions({ width: 0, height: 0 });
      setHasProcessed(false);
      setProgress(0);
      addToast('success', 'Image Loaded', `${file.name} is ready for denoising.`);
    };
    img.onerror = () => { URL.revokeObjectURL(previewUrl); addToast('error', 'Load Failed', 'Could not open the selected image.'); };
    img.src = previewUrl;
  };

  const triggerFileInput = () => fileInputRef.current?.click();

  const handleDenoise = async () => {
    if (!sourceFile || isProcessing) return;
    setIsProcessing(true);
    setProgress(0);
    if (resultUrl) { URL.revokeObjectURL(resultUrl); setResultUrl(''); }

    try {
      const opts: DenoiseOptions = {
        strength,
        sharpen,
        onProgress: (pct) => setProgress(pct),
      };
      const result = await denoiseImageFile(sourceFile, opts);
      setResultUrl(result.url);
      setResultDimensions({ width: result.width, height: result.height });
      setHasProcessed(true);
      addToast('success', 'Denoising Complete', 'Your photo has been cleaned up successfully.');
    } catch (err) {
      console.error('Denoising error:', err);
      addToast('error', 'Denoising Failed', 'An error occurred while processing the image.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const handleDownload = () => {
    if (!resultUrl || !sourceFile) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    const dot = sourceFile.name.lastIndexOf('.');
    const base = dot !== -1 ? sourceFile.name.slice(0, dot) : sourceFile.name;
    const ext  = dot !== -1 ? sourceFile.name.slice(dot) : '.jpg';
    link.download = `${base}-denoised${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Image Downloaded', 'Denoised image saved successfully.');
  };

  const handleReset = () => {
    if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setSourceFile(null); setSourcePreviewUrl('');
    setSourceDimensions({ width: 0, height: 0 });
    setResultUrl(''); setResultDimensions({ width: 0, height: 0 });
    setHasProcessed(false); setProgress(0);
  };

  /* ─── Empty state ─────────────────────────────────────────── */
  if (sourceFile === null) {
    return (
      <div className="animate-fade-in">
        <div className="dn-split-layout">

          {/* Left: headline + chips */}
          <div className="dn-left">
            <span className="dn-eyebrow">
              <Wand2 size={12} /> AI Photo Denoiser
            </span>
            <h1 className="dn-hero-title">
              Remove Noise.<br />
              <span className="dn-gradient-text">Stay Sharp.</span>
            </h1>
            <p className="dn-hero-desc">
              Eliminate grain, sensor noise, and JPEG artifacts from photos using a
              bilateral edge-preserving filter — entirely in your browser.
              Four strength presets, adjustable sharpening, zero uploads.
            </p>
            <div className="dn-chip-row">
              <span className="dn-chip dn-chip-violet"><Layers size={11} /> 4 Strength Presets</span>
              <span className="dn-chip dn-chip-rose"><Zap size={11} /> Edge-Preserving</span>
              <span className="dn-chip dn-chip-teal"><Lock size={11} /> Zero Uploads</span>
            </div>

            {/* Feature mini-cards */}
            <PhotoDenoiserIllustration />
          </div>

          {/* Right: dropzone */}
          <div className="dn-right">
            <div className="compressor-workspace">
              <input
                ref={fileInputRef}
                type="file"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/webp"
              />
              <div
                className={`dropzone dn-dropzone-modern ${isDragActive ? 'drag-active' : ''}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                role="button"
                tabIndex={0}
                aria-label="Upload image for denoising"
              >
                <div className="dropzone-icon-container dn-dz-icon">
                  <UploadCloud size={30} />
                </div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop your photo here</h2>
                  <p className="dropzone-desc">or click to select a file</p>
                </div>
                <button
                  className="btn dn-dz-select-btn"
                  onClick={(e) => { e.stopPropagation(); triggerFileInput(); }}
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
            <div className="dn-features-mini">
              <div className="dn-feature-mini-card">
                <div className="dn-feature-mini-icon dn-icon-violet">
                  <Wand2 size={16} />
                </div>
                <div>
                  <div className="dn-feature-mini-title">Bilateral Filtering</div>
                  <div className="dn-feature-mini-desc">
                    Smooths noise only in flat regions; hard edges and fine textures are left untouched.
                  </div>
                </div>
              </div>
              <div className="dn-feature-mini-card">
                <div className="dn-feature-mini-icon dn-icon-rose">
                  <Zap size={16} />
                </div>
                <div>
                  <div className="dn-feature-mini-title">Unsharp Mask Recovery</div>
                  <div className="dn-feature-mini-desc">
                    Optional sharpening pass restores edge clarity lost during denoising.
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
        <PhotoDenoiserFaq />
      </div>
    );
  }

  /* ─── Active state ────────────────────────────────────────── */
  const outW = resultDimensions.width || sourceDimensions.width;
  const outH = resultDimensions.height || sourceDimensions.height;

  return (
    <div className="animate-fade-in">
      <div className="workspace-layout-grid">

        {/* Left: comparison slider */}
        <div className="workspace-main-column">
          <CompareSlider
            originalUrl={sourcePreviewUrl}
            upscaledUrl={resultUrl || sourcePreviewUrl}
            originalWidth={sourceDimensions.width}
            originalHeight={sourceDimensions.height}
            upscaledWidth={outW}
            upscaledHeight={outH}
            isLoading={isProcessing}
            loadingText={`Denoising… ${progress > 0 ? `${progress}%` : ''}`}
            beforeLabel="Before"
            afterLabel="Denoised"
          />
        </div>

        {/* Right: settings panel */}
        <aside className="workspace-sidebar-column" style={{ position: 'sticky', top: '92px' }}>
          <div className="control-panel dn-settings-panel">

            {/* Header */}
            <div className="cp-panel-header dn-panel-header">
              <Wand2 size={15} className="dn-panel-icon" />
              <span className="cp-panel-title">Denoiser Settings</span>
              {isProcessing && (
                <span className="up-processing-dot" title="Processing…" />
              )}
            </div>

            {/* Strength preset */}
            <div className="option-group">
              <span className="options-title">Noise Strength</span>
              <div className="dn-strength-grid">
                {(Object.keys(STRENGTH_LABELS) as Strength[]).map(s => (
                  <button
                    key={s}
                    className={`dn-strength-btn ${strength === s ? 'active' : ''}`}
                    onClick={() => setStrength(s)}
                    disabled={isProcessing}
                  >
                    {STRENGTH_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Sharpening */}
            <div className="slider-group">
              <div className="slider-header">
                <span className="slider-label">Post-Denoise Sharpening</span>
                <span className="slider-value up-slider-value">{sharpen}%</span>
              </div>
              <input
                type="range" min="0" max="100" value={sharpen}
                onChange={(e) => setSharpen(parseInt(e.target.value))}
                disabled={isProcessing}
                aria-label="Sharpening Slider"
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                <HelpCircle size={10} />
                Applies unsharp mask to restore edge clarity after denoising.
              </span>
            </div>

            {/* Output info */}
            {hasProcessed && resultDimensions.width > 0 && (
              <div className="up-output-info">
                <span className="up-output-label">Output size</span>
                <span className="up-output-val">
                  {resultDimensions.width} × {resultDimensions.height}px
                </span>
              </div>
            )}

            {/* Denoise button */}
            <div className="up-action-btns">
              <button
                className="btn dn-btn-denoise"
                onClick={handleDenoise}
                disabled={isProcessing}
              >
                <Wand2 size={16} />
                {isProcessing
                  ? `Denoising… ${progress > 0 ? `${progress}%` : ''}`
                  : hasProcessed
                    ? 'Re-denoise with New Settings'
                    : 'Denoise Image'}
              </button>

              {hasProcessed && resultUrl && (
                <button
                  className="btn dn-btn-download"
                  onClick={handleDownload}
                  disabled={isProcessing}
                >
                  <Download size={16} />
                  Download Denoised Image
                </button>
              )}

              <button className="btn btn-secondary" onClick={handleReset} disabled={isProcessing}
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
