import React, { useState, useCallback, useRef } from 'react';
import { Upload, Download, Trash2, CheckCircle, AlertCircle, Loader, Archive, RefreshCw, X, Layers, UploadCloud, Zap, Lock } from 'lucide-react';
import JSZip from 'jszip';
import { BatchConverterFaq } from './BatchConverterFaq';
import { BatchConverterIllustration } from './ToolIllustration';

type OutputFormat = 'png' | 'jpg' | 'webp' | 'avif';
type ConversionStatus = 'idle' | 'converting' | 'done' | 'error';

interface ConvertItem {
  id: string;
  file: File;
  previewUrl: string;
  status: ConversionStatus;
  outputBlob?: Blob;
  outputUrl?: string;
  outputSize?: number;
  error?: string;
}

interface BatchConverterProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

const MIME_MAP: Record<OutputFormat, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

function getOutputFilename(originalName: string, fmt: OutputFormat): string {
  const base = originalName.replace(/\.[^.]+$/, '');
  return `${base}.${fmt}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

async function convertToFormat(file: File, format: OutputFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('Canvas not available')); return; }
      if (format === 'jpg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      const mime = MIME_MAP[format];
      const q = format === 'png' ? undefined : quality / 100;
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`${format.toUpperCase()} not supported by this browser`));
      }, mime, q);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

export const BatchConverter: React.FC<BatchConverterProps> = ({ addToast }) => {
  const [items, setItems] = useState<ConvertItem[]>([]);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('webp');
  const [quality, setQuality] = useState(85);
  const [isConverting, setIsConverting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((files: File[]) => {
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    if (imageFiles.length < files.length) {
      addToast('info', 'Non-images skipped', 'Only image files are supported.');
    }
    if (imageFiles.length === 0) return;
    const newItems: ConvertItem[] = imageFiles.map(file => ({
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

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const removeItem = (id: string) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id);
      if (item) {
        URL.revokeObjectURL(item.previewUrl);
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      }
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach(item => {
      URL.revokeObjectURL(item.previewUrl);
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    });
    setItems([]);
  };

  const convertAll = async () => {
    const toConvert = items.filter(i => i.status === 'idle' || i.status === 'error');
    if (toConvert.length === 0) return;
    setIsConverting(true);

    for (const item of toConvert) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'converting' } : i));
      try {
        const blob = await convertToFormat(item.file, outputFormat, quality);
        const outputUrl = URL.createObjectURL(blob);
        setItems(prev => prev.map(i =>
          i.id === item.id
            ? { ...i, status: 'done', outputBlob: blob, outputUrl, outputSize: blob.size }
            : i
        ));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Conversion failed';
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', error: msg } : i));
      }
    }

    setIsConverting(false);
    const succeeded = items.filter(i => i.status === 'done').length;
    addToast('success', 'Conversion complete', `${toConvert.length} image${toConvert.length !== 1 ? 's' : ''} converted.`);
    void succeeded;
  };

  const downloadItem = (item: ConvertItem) => {
    if (!item.outputUrl) return;
    const a = document.createElement('a');
    a.href = item.outputUrl;
    a.download = getOutputFilename(item.file.name, outputFormat);
    a.click();
  };

  const downloadZip = async () => {
    const done = items.filter(i => i.status === 'done' && i.outputBlob);
    if (done.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      done.forEach(item => {
        zip.file(getOutputFilename(item.file.name, outputFormat), item.outputBlob!);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `optipress_converted_${Date.now()}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'ZIP downloaded', `${done.length} converted images bundled.`);
    } catch {
      addToast('error', 'ZIP failed', 'Could not create ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  const doneCount = items.filter(i => i.status === 'done').length;
  const pendingCount = items.filter(i => i.status === 'idle' || i.status === 'error').length;
  const isLossy = outputFormat !== 'png';

  if (items.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="tool-split-hero">
          <div className="tool-hero-left">
            <span className="tool-hero-eyebrow bconv-eyebrow">
              <Layers size={12} /> Batch Image Converter
            </span>
            <h1 className="tool-hero-h1">
              Convert Images<br />
              <span className="bconv-gradient-text">in Bulk.</span>
            </h1>
            <p className="tool-hero-p">
              Drop any number of images and convert them all to PNG, JPG, WebP, or AVIF — instantly in your browser. No uploads, no limits, no watermarks.
            </p>
            <div className="tool-chip-row">
              <span className="tool-chip chip-blue"><Layers size={11} /> 4 Output Formats</span>
              <span className="tool-chip chip-teal"><Zap size={11} /> Batch Processing</span>
              <span className="tool-chip chip-slate"><Lock size={11} /> Zero Uploads</span>
            </div>
            <BatchConverterIllustration />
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
                  <span className="dz-format-chip dz-fmt-avif">AVIF</span>
                  <span className="dz-format-limit">· Batch upload</span>
                </div>
              </div>
            </div>
            <div className="tool-mini-cards">
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-blue"><Layers size={16} /></div>
                <div>
                  <div className="tool-mini-title">Four Output Formats</div>
                  <div className="tool-mini-desc">Choose WebP, PNG, JPG, or AVIF with quality control for lossy formats.</div>
                </div>
              </div>
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-teal"><Zap size={16} /></div>
                <div>
                  <div className="tool-mini-title">Parallel Processing</div>
                  <div className="tool-mini-desc">All files convert simultaneously in your browser via the Canvas API.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <BatchConverterFaq />
      </div>
    );
  }

  return (
    <div className="animate-fade-in bconv-page">
      {/* Settings card */}
      <div className="bconv-settings-card">
        <div className="bconv-settings-row">
          <div className="bconv-settings-group">
            <span className="bconv-settings-label">Output Format</span>
            <div className="bconv-format-pills">
              {(['webp', 'png', 'jpg', 'avif'] as OutputFormat[]).map(fmt => (
                <button
                  key={fmt}
                  className={`bconv-fmt-pill ${outputFormat === fmt ? 'active' : ''}`}
                  onClick={() => setOutputFormat(fmt)}
                >
                  {fmt.toUpperCase()}
                  {fmt === 'webp' && <span className="bconv-pill-tag">Recommended</span>}
                </button>
              ))}
            </div>
          </div>
          {isLossy && (
            <div className="bconv-settings-group">
              <span className="bconv-settings-label">Quality: <strong>{quality}%</strong></span>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={quality}
                onChange={e => setQuality(Number(e.target.value))}
                className="bconv-quality-slider"
              />
            </div>
          )}
          {!isLossy && (
            <div className="bconv-settings-group">
              <span className="bconv-settings-label bconv-label-muted">PNG is lossless — no quality setting needed</span>
            </div>
          )}
        </div>
      </div>

      {/* Drop zone */}
      <div
        className={`bconv-dropzone ${isDragging ? 'dragging' : ''} ${items.length > 0 ? 'compact' : ''}`}
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
        aria-label="Drop images or click to browse"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />
        <Upload size={items.length > 0 ? 18 : 28} className="bconv-dz-icon" />
        <div className="bconv-dz-text">
          {items.length > 0
            ? 'Drop more images or click to add'
            : 'Drop images here or click to browse'}
          {items.length === 0 && <span>PNG · JPG · WEBP · AVIF · GIF · BMP · TIFF — any image format</span>}
        </div>
      </div>

      {/* Workspace */}
      {items.length > 0 && (
        <div className="bconv-workspace">
          {/* Action bar */}
          <div className="bconv-action-bar">
            <div className="bconv-stats">
              <span>{items.length} image{items.length !== 1 ? 's' : ''}</span>
              {doneCount > 0 && (
                <span className="bconv-stat-done">{doneCount} converted</span>
              )}
            </div>
            <div className="bconv-actions">
              {doneCount > 0 && (
                <button className="bconv-btn bconv-btn-zip" onClick={downloadZip} disabled={isZipping}>
                  {isZipping
                    ? <Loader size={14} className="bconv-spin" />
                    : <Archive size={14} />}
                  Download ZIP
                </button>
              )}
              {pendingCount > 0 && (
                <button className="bconv-btn bconv-btn-convert" onClick={convertAll} disabled={isConverting}>
                  {isConverting
                    ? <Loader size={14} className="bconv-spin" />
                    : <RefreshCw size={14} />}
                  {isConverting
                    ? 'Converting…'
                    : `Convert ${pendingCount < items.length ? pendingCount + ' Remaining' : 'All'}`}
                </button>
              )}
              <button className="bconv-btn bconv-btn-clear" onClick={clearAll} disabled={isConverting}>
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Image grid */}
          <div className="bconv-grid">
            {items.map(item => (
              <div key={item.id} className={`bconv-card bconv-card-${item.status}`}>
                <button
                  className="bconv-card-remove"
                  onClick={e => { e.stopPropagation(); removeItem(item.id); }}
                  title="Remove"
                  aria-label="Remove image"
                >
                  <X size={12} />
                </button>

                <div className="bconv-thumb-wrap">
                  <img src={item.previewUrl} alt={item.file.name} className="bconv-thumb" />
                  {item.status === 'converting' && (
                    <div className="bconv-thumb-overlay">
                      <Loader size={18} className="bconv-spin" />
                    </div>
                  )}
                  {item.status === 'done' && (
                    <div className="bconv-thumb-overlay bconv-overlay-done">
                      <CheckCircle size={18} />
                    </div>
                  )}
                  {item.status === 'error' && (
                    <div className="bconv-thumb-overlay bconv-overlay-error">
                      <AlertCircle size={18} />
                    </div>
                  )}
                </div>

                <div className="bconv-card-body">
                  <p className="bconv-card-name" title={item.file.name}>{item.file.name}</p>
                  <p className="bconv-card-size">
                    {formatBytes(item.file.size)}
                    {item.outputSize !== undefined && (
                      <>
                        {' → '}
                        <span className={item.outputSize < item.file.size ? 'bconv-size-smaller' : 'bconv-size-larger'}>
                          {formatBytes(item.outputSize)}
                        </span>
                      </>
                    )}
                  </p>
                  {item.error && <p className="bconv-card-error" title={item.error}>{item.error}</p>}
                </div>

                {item.status === 'done' && (
                  <button
                    className="bconv-card-dl"
                    onClick={() => downloadItem(item)}
                    title={`Download as ${outputFormat.toUpperCase()}`}
                    aria-label="Download converted image"
                  >
                    <Download size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
