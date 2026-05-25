import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud, Sparkles, RefreshCw, Download, ArrowLeft,
  Sliders, HelpCircle, Maximize2, Zap, Lock,
} from 'lucide-react';
import { upscaleImageFile } from '../utils/upscale';
import { CompareSlider } from './CompareSlider';
import { UpscalerIllustration } from './UpscalerIllustration';
import { UpscalerFaq } from './UpscalerFaq';

interface ImageUpscalerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const ImageUpscaler: React.FC<ImageUpscalerProps> = ({ addToast, onNavigateHome }) => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string>('');
  const [sourceDimensions, setSourceDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  const [factor, setFactor] = useState<2 | 4>(2);
  const [preset, setPreset] = useState<'standard' | 'vivid' | 'hdr'>('vivid');
  const [sharpen, setSharpen] = useState<number>(40);

  const [resultUrl, setResultUrl] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [sourcePreviewUrl, resultUrl]);

  useEffect(() => {
    if (!sourceFile) return;
    let active = true;
    const process = async () => {
      setIsProcessing(true);
      try {
        const result = await upscaleImageFile(sourceFile, { factor, preset, sharpen });
        if (active) {
          if (resultUrl) URL.revokeObjectURL(resultUrl);
          setResultUrl(result.url);
        }
      } catch (err) {
        console.error('Upscaling error:', err);
        if (active) addToast('error', 'Upscale Failed', 'An error occurred while enhancing the image.');
      } finally {
        if (active) setIsProcessing(false);
      }
    };
    const timer = setTimeout(process, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [sourceFile, factor, preset, sharpen]);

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
      addToast('success', 'Image Loaded', `${file.name} is ready for enhancement.`);
    };
    img.onerror = () => { URL.revokeObjectURL(previewUrl); addToast('error', 'Load Failed', 'Could not open the selected image.'); };
    img.src = previewUrl;
  };

  const triggerFileInput = () => fileInputRef.current?.click();

  const handleDownload = () => {
    if (!resultUrl || !sourceFile) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    const dot = sourceFile.name.lastIndexOf('.');
    const base = dot !== -1 ? sourceFile.name.slice(0, dot) : sourceFile.name;
    const ext  = dot !== -1 ? sourceFile.name.slice(dot) : '.png';
    link.download = `${base}-${factor}x-enhanced${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Image Downloaded', 'Enhanced image successfully saved.');
  };

  const handleReset = () => {
    if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setSourceFile(null); setSourcePreviewUrl('');
    setSourceDimensions({ width: 0, height: 0 }); setResultUrl('');
  };

  /* ─── Empty state ─────────────────────────────────────────── */
  if (sourceFile === null) {
    return (
      <div className="animate-fade-in">
        <div className="upscaler-split-layout">

          {/* Left: headline + chips + illustration */}
          <div className="usl-left">
            <span className="up-eyebrow">
              <Sparkles size={12} /> Free Image Upscaler
            </span>
            <h1 className="up-hero-title">
              Upscale Images.<br />
              <span className="up-gradient-text">Crystal Clear.</span>
            </h1>
            <p className="up-hero-desc">
              Increase photo resolution 2× or 4× entirely in your browser.
              Edge sharpening, color optimization, and detail recovery — zero uploads, 100% private.
            </p>
            <div className="up-chip-row">
              <span className="up-chip up-chip-violet"><Maximize2 size={11} /> 2× &amp; 4× Scale</span>
              <span className="up-chip up-chip-rose"><Zap size={11} /> Edge Sharpening</span>
              <span className="up-chip up-chip-teal"><Lock size={11} /> Zero Uploads</span>
            </div>
            <div className="usl-illus">
              <UpscalerIllustration />
            </div>
          </div>

          {/* Right: dropzone + feature mini-cards */}
          <div className="usl-right">
            <div className="compressor-workspace">
              <input
                ref={fileInputRef}
                type="file"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/webp"
              />
              <div
                className={`dropzone up-dropzone-modern ${isDragActive ? 'drag-active' : ''}`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
                role="button"
                tabIndex={0}
                aria-label="Upload image for upscaling"
              >
                <div className="dropzone-icon-container up-dz-icon">
                  <UploadCloud size={30} />
                </div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop your image here</h2>
                  <p className="dropzone-desc">or click to select a file</p>
                </div>
                <button
                  className="btn up-dz-select-btn"
                  onClick={(e) => { e.stopPropagation(); triggerFileInput(); }}
                >
                  Select Image
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-limit">· Max 100 MB</span>
                </div>
              </div>
            </div>

            {/* Feature mini-cards */}
            <div className="up-features-mini">
              <div className="up-feature-mini-card">
                <div className="up-feature-mini-icon up-icon-violet">
                  <Sparkles size={16} />
                </div>
                <div>
                  <div className="up-feature-mini-title">Detail Enhancement</div>
                  <div className="up-feature-mini-desc">
                    Unsharp masking recovers edge sharpness and fine textures without pixelation.
                  </div>
                </div>
              </div>
              <div className="up-feature-mini-card">
                <div className="up-feature-mini-icon up-icon-rose">
                  <Sliders size={16} />
                </div>
                <div>
                  <div className="up-feature-mini-title">Color Optimization</div>
                  <div className="up-feature-mini-desc">
                    S-curve contrast and HDR midtone profiles boost saturation and visual depth.
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
        <UpscalerFaq />
      </div>
    );
  }

  /* ─── Active state ────────────────────────────────────────── */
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
            upscaledWidth={sourceDimensions.width * factor}
            upscaledHeight={sourceDimensions.height * factor}
            isLoading={isProcessing}
          />
        </div>

        {/* Right: settings panel */}
        <aside className="workspace-sidebar-column" style={{ position: 'sticky', top: '92px' }}>
          <div className="control-panel up-settings-panel">

            {/* Header */}
            <div className="cp-panel-header up-panel-header">
              <Sparkles size={15} className="up-panel-icon" />
              <span className="cp-panel-title">Enhance Settings</span>
              {isProcessing && (
                <span className="up-processing-dot" title="Processing…" />
              )}
            </div>

            {/* Scale factor */}
            <div className="option-group">
              <span className="options-title">Upscale Factor</span>
              <div className="up-factor-row">
                <button
                  className={`up-factor-btn ${factor === 2 ? 'active' : ''}`}
                  onClick={() => setFactor(2)}
                >
                  <span className="up-factor-num">2×</span>
                  <span className="up-factor-label">Web &amp; Social</span>
                </button>
                <button
                  className={`up-factor-btn ${factor === 4 ? 'active' : ''}`}
                  onClick={() => setFactor(4)}
                >
                  <span className="up-factor-num">4×</span>
                  <span className="up-factor-label">Print &amp; Display</span>
                </button>
              </div>
            </div>

            {/* Color profile */}
            <div className="option-group">
              <span className="options-title">Color Profile</span>
              <div className="options-row">
                <button
                  className={`format-pill up-preset-standard ${preset === 'standard' ? 'active' : ''}`}
                  onClick={() => setPreset('standard')}
                >Standard</button>
                <button
                  className={`format-pill up-preset-vivid ${preset === 'vivid' ? 'active' : ''}`}
                  onClick={() => setPreset('vivid')}
                >Vivid</button>
                <button
                  className={`format-pill up-preset-hdr ${preset === 'hdr' ? 'active' : ''}`}
                  onClick={() => setPreset('hdr')}
                >HDR Plus</button>
              </div>
            </div>

            {/* Sharpening */}
            <div className="slider-group">
              <div className="slider-header">
                <span className="slider-label">Detail Sharpening</span>
                <span className="slider-value up-slider-value">{sharpen}%</span>
              </div>
              <input
                type="range" min="0" max="100" value={sharpen}
                onChange={(e) => setSharpen(parseInt(e.target.value))}
                aria-label="Detail Sharpening Slider"
              />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                <HelpCircle size={10} />
                Higher values draw crisper borders around objects.
              </span>
            </div>

            {/* Output info */}
            {sourceDimensions.width > 0 && (
              <div className="up-output-info">
                <span className="up-output-label">Output size</span>
                <span className="up-output-val">
                  {sourceDimensions.width * factor} × {sourceDimensions.height * factor}px
                </span>
              </div>
            )}

            {/* Action buttons */}
            <div className="up-action-btns">
              <button
                className="btn up-btn-download"
                onClick={handleDownload}
                disabled={isProcessing || !resultUrl}
              >
                <Download size={16} />
                {isProcessing ? 'Enhancing…' : `Download ${factor}× Image`}
              </button>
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
