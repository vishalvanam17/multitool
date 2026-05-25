import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, FileText, AlertCircle
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { ImagesToPdfFaq } from './ImagesToPdfFaq';

interface ImagesToPdfProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface ImageFileItem {
  id: string;
  file: File;
  previewUrl: string;
  width?: number;
  height?: number;
}

type PageSizeOption = 'fit' | 'a4' | 'letter';
type OrientationOption = 'portrait' | 'landscape';
type MarginOption = 'none' | 'small' | 'big';

function getImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      reject(new Error('Failed to load image for dimensions'));
    };
    img.src = url;
  });
}

interface ImageInfo {
  width: number;
  height: number;
  jpegBytes: Uint8Array;
}

function processImage(file: File): Promise<ImageInfo> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get 2D context'));
          return;
        }
        // Fill white background to support transparent PNG/GIF/SVG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Draw the image
        ctx.drawImage(img, 0, 0);
        // Export to JPEG blob
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('Canvas export failed'));
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (reader.result instanceof ArrayBuffer) {
              resolve({
                width: img.naturalWidth,
                height: img.naturalHeight,
                jpegBytes: new Uint8Array(reader.result),
              });
            } else {
              reject(new Error('Failed to read JPEG blob as ArrayBuffer'));
            }
          };
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(blob);
        }, 'image/jpeg', 0.90); // 90% quality is optimal for compression
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };
    img.src = objectUrl;
  });
}

export const ImagesToPdf: React.FC<ImagesToPdfProps> = ({ addToast, onNavigateHome }) => {
  const [files, setFiles] = useState<ImageFileItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('fit');
  const [orientation, setOrientation] = useState<OrientationOption>('portrait');
  const [margin, setMargin] = useState<MarginOption>('none');

  const [draggingZone, setDraggingZone] = useState(false);
  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Drag and drop card states
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const createUrl = (file: File | Blob) => {
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.add(url);
    return url;
  };

  const revokeUrl = (url: string) => {
    URL.revokeObjectURL(url);
    createdUrlsRef.current.delete(url);
  };

  // Clean up all object URLs on unmount
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
      createdUrlsRef.current.clear();
    };
  }, []);

  const getMockupAspectRatio = (item: ImageFileItem) => {
    if (pageSize === 'fit') {
      if (item.width && item.height) {
        let currentMargin = 0;
        if (margin === 'small') currentMargin = 20;
        else if (margin === 'big') currentMargin = 45;
        const pageW = item.width + 2 * currentMargin;
        const pageH = item.height + 2 * currentMargin;
        return `${pageW} / ${pageH}`;
      }
      return '1';
    }
    if (pageSize === 'a4') {
      return orientation === 'portrait' ? '595.27 / 841.89' : '841.89 / 595.27';
    }
    if (pageSize === 'letter') {
      return orientation === 'portrait' ? '612 / 792' : '792 / 612';
    }
    return '1';
  };

  const getMockupPadding = () => {
    if (margin === 'none') return '0';
    if (margin === 'small') return '5%';
    if (margin === 'big') return '11%';
    return '0';
  };

  const addFiles = useCallback(async (incoming: FileList | File[]) => {
    const images = Array.from(incoming).filter(f => {
      const type = f.type.toLowerCase();
      const name = f.name.toLowerCase();
      return type.startsWith('image/') || 
             name.endsWith('.jpg') || 
             name.endsWith('.jpeg') || 
             name.endsWith('.png') || 
             name.endsWith('.webp') || 
             name.endsWith('.gif') || 
             name.endsWith('.svg');
    });

    if (images.length === 0) {
      addToast('error', 'No images found', 'Please upload valid image files (JPG, PNG, WebP, GIF, SVG).');
      return;
    }

    // Reset previous download URL when new images are added
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }

    const newItems: ImageFileItem[] = images.map(f => {
      const url = createUrl(f);
      return {
        id: Math.random().toString(36).slice(2),
        file: f,
        previewUrl: url,
      };
    });

    setFiles(prev => [...prev, ...newItems]);

    for (const item of newItems) {
      try {
        const dimensions = await getImageDimensions(item.previewUrl);
        setFiles(prev => prev.map(f => f.id === item.id ? { ...f, width: dimensions.width, height: dimensions.height } : f));
      } catch (err) {
        console.error('Failed to load dimensions for', item.file.name, err);
      }
    }
  }, [addToast, downloadUrl]);

  const removeFile = (id: string) => {
    setFiles(prev => {
      const item = prev.find(f => f.id === id);
      if (item) {
        revokeUrl(item.previewUrl);
      }
      return prev.filter(f => f.id !== id);
    });
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }
  };

  const clearAll = () => {
    files.forEach(f => revokeUrl(f.previewUrl));
    setFiles([]);
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }
    setErrorMsg(null);
  };

  const handleDropZone = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggingZone(false);
    addFiles(e.dataTransfer.files);
  };

  // Drag and drop card handlers
  const onCardDragStart = (id: string) => setDraggedId(id);
  const onCardDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (id !== draggedId) setDragOverId(id);
  };
  const onCardDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) { setDraggedId(null); setDragOverId(null); return; }
    setFiles(prev => {
      const arr = [...prev];
      const from = arr.findIndex(f => f.id === draggedId);
      const to = arr.findIndex(f => f.id === targetId);
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      return arr;
    });
    setDraggedId(null);
    setDragOverId(null);
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }
  };
  const onCardDragEnd = () => { setDraggedId(null); setDragOverId(null); };

  const handleConvert = async () => {
    if (files.length === 0) {
      addToast('error', 'No images selected', 'Please select at least one image to convert.');
      return;
    }

    setConverting(true);
    setProgress(0);
    setProgressText('Initializing PDF Document...');
    setErrorMsg(null);

    try {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < files.length; i++) {
        const item = files[i];
        setProgressText(`Processing image ${i + 1} of ${files.length}...`);
        setProgress(Math.round((i / files.length) * 100));

        // Canvas pre-rendering to JPEG
        const imgInfo = await processImage(item.file);

        // Compute Margins in PDF points
        let currentMargin = 0;
        if (margin === 'small') currentMargin = 20;
        else if (margin === 'big') currentMargin = 45;

        let pageWidth = imgInfo.width;
        let pageHeight = imgInfo.height;

        if (pageSize === 'fit') {
          pageWidth = imgInfo.width + 2 * currentMargin;
          pageHeight = imgInfo.height + 2 * currentMargin;
        } else {
          // A4 vs Letter
          const baseW = pageSize === 'a4' ? 595.27 : 612;
          const baseH = pageSize === 'a4' ? 841.89 : 792;
          if (orientation === 'landscape') {
            pageWidth = baseH;
            pageHeight = baseW;
          } else {
            pageWidth = baseW;
            pageHeight = baseH;
          }
        }

        const page = pdfDoc.addPage([pageWidth, pageHeight]);

        // Embed the image JPEG bytes
        const pdfImage = await pdfDoc.embedJpg(imgInfo.jpegBytes);

        // Centered scaling calculation
        let scaledW = imgInfo.width;
        let scaledH = imgInfo.height;
        let x = currentMargin;
        let y = currentMargin;

        if (pageSize !== 'fit') {
          const printableW = pageWidth - 2 * currentMargin;
          const printableH = pageHeight - 2 * currentMargin;
          const scale = Math.min(printableW / imgInfo.width, printableH / imgInfo.height);
          scaledW = imgInfo.width * scale;
          scaledH = imgInfo.height * scale;
          x = currentMargin + (printableW - scaledW) / 2;
          y = currentMargin + (printableH - scaledH) / 2;
        }

        // Draw on the page (origin (0,0) is bottom-left, y is symmetric/centered)
        page.drawImage(pdfImage, {
          x,
          y,
          width: scaledW,
          height: scaledH,
        });
      }

      setProgressText('Saving PDF document...');
      setProgress(95);

      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      const url = createUrl(pdfBlob);
      setDownloadUrl(url);

      // Trigger download automatically
      const link = document.createElement('a');
      link.download = 'images_converted.pdf';
      link.href = url;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setProgress(100);
      setProgressText('Done!');
      addToast('success', 'Conversion successful', 'Your PDF has been generated and downloaded.');
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg || 'An error occurred during conversion.');
      addToast('error', 'Conversion failed', msg || 'Could not compile images into PDF.');
    } finally {
      setConverting(false);
    }
  };

  const handleDownload = () => {
    if (!downloadUrl) return;
    const link = document.createElement('a');
    link.download = 'images_converted.pdf';
    link.href = downloadUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="pdfm-page animate-fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg"
        multiple
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }}
      />

      {/* ── Empty State Dropzone ── */}
      {files.length === 0 && (
        <div
          className={`pdfc-center-hero ${draggingZone ? 'pdfc-center-hero-drag' : ''}`}
          onDragOver={e => { e.preventDefault(); setDraggingZone(true); }}
          onDragLeave={() => setDraggingZone(false)}
          onDrop={handleDropZone}
        >
          <h1 className="pdfc-center-title">Images to PDF</h1>
          <p className="pdfc-center-subtitle">
            Convert JPG, PNG, WebP, SVG, and GIF images to PDF locally in seconds.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} /> Select Image Files
          </button>
          <p className="pdfc-drop-hint">or drop images here</p>
        </div>
      )}

      {/* ── Active Workspace Layout ── */}
      {files.length > 0 && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Thumbnails grid */}
          <div className="pdfm-grid-area">
            <div className="pdfm-card-grid">
              {files.map((item, idx) => (
                <div
                  key={item.id}
                  className={`pdfm-card${draggedId === item.id ? ' dragging' : ''}${dragOverId === item.id ? ' drag-over' : ''}`}
                  draggable
                  onDragStart={() => onCardDragStart(item.id)}
                  onDragOver={e => onCardDragOver(e, item.id)}
                  onDrop={e => onCardDrop(e, item.id)}
                  onDragEnd={onCardDragEnd}
                >
                  <span className="pdfm-card-index">{idx + 1}</span>
                  <button className="pdfm-card-remove" onClick={() => removeFile(item.id)} title="Remove">
                    <X size={12} />
                  </button>
                  <div className="pdfm-card-thumb" style={{ background: 'rgba(255, 255, 255, 0.03)', position: 'relative' }}>
                    <div style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '12px',
                      boxSizing: 'border-box',
                    }}>
                      <div style={{
                        aspectRatio: getMockupAspectRatio(item),
                        backgroundColor: '#ffffff',
                        boxShadow: '0 4px 10px rgba(0, 0, 0, 0.4), 0 1px 3px rgba(0, 0, 0, 0.2)',
                        borderRadius: '2px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxSizing: 'border-box',
                        padding: getMockupPadding(),
                        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        width: 'auto',
                        height: 'auto',
                        maxWidth: '100%',
                        maxHeight: '100%',
                        overflow: 'hidden',
                      }}>
                        <img src={item.previewUrl} alt={item.file.name} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                      </div>
                    </div>
                  </div>
                  <div className="pdfm-card-name" title={item.file.name}>
                    {item.file.name}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '-4px', paddingBottom: '6px' }}>
                    {item.width && item.height ? `${item.width}×${item.height}` : 'Loading…'} • {formatSize(item.file.size)}
                  </div>
                </div>
              ))}

              {/* Add more images card */}
              <div className="pdfm-card pdfm-add-card" onClick={() => fileInputRef.current?.click()}>
                <div className="pdfm-add-card-inner">
                  <Upload size={26} />
                  <span>Add Images</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Options Sidebar */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Images to PDF</h2>

            <div className="pdfm-sidebar-info">
              <Info size={14} className="pdfm-info-icon" />
              <span>Drag cards in the grid to reorder pages. Customize settings below.</span>
            </div>

            <p className="pdfm-sidebar-count">
              {files.length} image{files.length !== 1 ? 's' : ''} selected
            </p>

            {/* Sidebar Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.5rem' }}>
              {/* Page Size */}
              <div>
                <label style={{ fontSize: '0.85rem', opacity: 0.85, display: 'block', marginBottom: '0.4rem', fontWeight: 500 }}>
                  Page Size:
                </label>
                <select
                  value={pageSize}
                  onChange={e => {
                    setPageSize(e.target.value as PageSizeOption);
                    if (downloadUrl) { revokeUrl(downloadUrl); setDownloadUrl(null); }
                  }}
                  disabled={converting}
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#fff',
                    borderRadius: '6px',
                    padding: '0.45rem',
                    fontSize: '0.85rem',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="fit" style={{ background: '#111' }}>Fit Image (Auto-dimensions)</option>
                  <option value="a4" style={{ background: '#111' }}>A4 (595 × 842 pt)</option>
                  <option value="letter" style={{ background: '#111' }}>US Letter (612 × 792 pt)</option>
                </select>
              </div>

              {/* Orientation */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', opacity: pageSize === 'fit' ? 0.4 : 0.85, fontWeight: 500 }}>
                    Orientation:
                  </label>
                  {pageSize === 'fit' && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', opacity: 0.8 }}>
                      Auto (based on image aspect)
                    </span>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    className={`pdfc-level-card ${pageSize !== 'fit' && orientation === 'portrait' ? 'active' : ''}`}
                    onClick={() => {
                      setOrientation('portrait');
                      if (downloadUrl) { revokeUrl(downloadUrl); setDownloadUrl(null); }
                    }}
                    disabled={converting || pageSize === 'fit'}
                    style={{
                      padding: '0.6rem',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      textAlign: 'center',
                      height: 'auto',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}
                  >
                    Portrait
                  </button>
                  <button
                    className={`pdfc-level-card ${pageSize !== 'fit' && orientation === 'landscape' ? 'active' : ''}`}
                    onClick={() => {
                      setOrientation('landscape');
                      if (downloadUrl) { revokeUrl(downloadUrl); setDownloadUrl(null); }
                    }}
                    disabled={converting || pageSize === 'fit'}
                    style={{
                      padding: '0.6rem',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      textAlign: 'center',
                      height: 'auto',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}
                  >
                    Landscape
                  </button>
                </div>
              </div>

              {/* Margins */}
              <div>
                <label style={{ fontSize: '0.85rem', opacity: 0.85, display: 'block', marginBottom: '0.4rem', fontWeight: 500 }}>
                  Margins:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem' }}>
                  <button
                    className={`pdfc-level-card ${margin === 'none' ? 'active' : ''}`}
                    onClick={() => {
                      setMargin('none');
                      if (downloadUrl) { revokeUrl(downloadUrl); setDownloadUrl(null); }
                    }}
                    disabled={converting}
                    style={{
                      padding: '0.6rem 0.2rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      textAlign: 'center',
                      height: 'auto',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}
                  >
                    None
                  </button>
                  <button
                    className={`pdfc-level-card ${margin === 'small' ? 'active' : ''}`}
                    onClick={() => {
                      setMargin('small');
                      if (downloadUrl) { revokeUrl(downloadUrl); setDownloadUrl(null); }
                    }}
                    disabled={converting}
                    style={{
                      padding: '0.6rem 0.2rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      textAlign: 'center',
                      height: 'auto',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}
                  >
                    Small (20pt)
                  </button>
                  <button
                    className={`pdfc-level-card ${margin === 'big' ? 'active' : ''}`}
                    onClick={() => {
                      setMargin('big');
                      if (downloadUrl) { revokeUrl(downloadUrl); setDownloadUrl(null); }
                    }}
                    disabled={converting}
                    style={{
                      padding: '0.6rem 0.2rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      textAlign: 'center',
                      height: 'auto',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}
                  >
                    Big (45pt)
                  </button>
                </div>
              </div>
            </div>

            {/* Actions Panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto' }}>
              <div className="pdfm-sidebar-btns" style={{ marginBottom: '0.5rem' }}>
                <button
                  className="pdfm-sidebar-add"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={converting}
                >
                  <Upload size={14} /> Add more Images
                </button>
                <button
                  className="pdfm-sidebar-clear"
                  onClick={clearAll}
                  disabled={converting}
                >
                  <X size={13} /> Clear all
                </button>
              </div>

              {downloadUrl && (
                <button
                  className="pdfc-dl-all-btn animate-fade-in"
                  onClick={handleDownload}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    background: 'linear-gradient(135deg, #10B981, #059669)',
                    border: 'none',
                    color: '#fff',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                    marginBottom: '0.5rem'
                  }}
                >
                  <Download size={16} /> Download PDF
                </button>
              )}

              <button
                className="pdfm-merge-btn"
                onClick={handleConvert}
                disabled={converting || files.length === 0}
                style={{
                  width: '100%',
                  margin: 0,
                  padding: '0.75rem',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'linear-gradient(135deg, #E11D48, #BE123C)',
                  boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)'
                }}
              >
                {converting ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.1rem', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'center' }}>
                      <span className="pdfc-spinner" />
                      <span style={{ fontSize: '0.85rem' }}>
                        {progressText}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>Progress: {progress}%</span>
                  </div>
                ) : (
                  <>
                    <FileText size={16} />
                    <span>Convert to PDF</span>
                  </>
                )}
              </button>
            </div>

            {errorMsg && (
              <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.6rem 0.8rem', borderRadius: '6px', marginTop: '1rem', color: '#FCA5A5', fontSize: '0.8rem', lineHeight: 1.4 }}>
                <AlertCircle size={14} style={{ marginTop: '2px', flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ── Frequently Asked Questions ── */}
      <ImagesToPdfFaq />

      {/* ── Navigation back ── */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
