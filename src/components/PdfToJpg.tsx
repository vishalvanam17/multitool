import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  FileText, Upload, Download, ArrowLeft,
  AlertCircle, Info, FileImage
} from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { PdfToJpgFaq } from './PdfToJpgFaq';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfToJpgProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type ConvMode = 'page' | 'extract';
type QualityPreset = 'normal' | 'high' | 'max';
type ProcessStatus = 'idle' | 'loading' | 'converting' | 'done' | 'error';

interface PagePreview {
  pageNum: number;
  thumbnail: string | null;
}

export const PdfToJpg: React.FC<PdfToJpgProps> = ({ addToast, onNavigateHome }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [pages, setPages] = useState<PagePreview[]>([]);
  const [status, setStatus] = useState<ProcessStatus>('idle');

  // Progress states
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [convProgress, setConvProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Conversion options
  const [convMode, setConvMode] = useState<ConvMode>('page');
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('high');

  // Results
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState<string>('');
  const [extractedCount, setExtractedCount] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const resetAll = useCallback(() => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFile(null);
    setPageCount(0);
    setPages([]);
    setStatus('idle');
    setLoadingProgress(0);
    setCurrentPageIndex(0);
    setConvProgress(0);
    setErrorMsg('');
    setDownloadUrl(null);
    setDownloadName('');
    setExtractedCount(0);
  }, [downloadUrl]);

  // Load and parse PDF pages
  const loadPdfFile = async (selectedFile: File) => {
    resetAll();
    setFile(selectedFile);
    setStatus('loading');
    setLoadingProgress(5);

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
      const pdfDoc = await loadingTask.promise;
      const count = pdfDoc.numPages;

      setPageCount(count);

      const items: PagePreview[] = [];
      for (let i = 1; i <= count; i++) {
        items.push({ pageNum: i, thumbnail: null });
      }
      setPages(items);

      // Render previews sequentially
      for (let i = 1; i <= count; i++) {
        const page = await pdfDoc.getPage(i);
        const origVp = page.getViewport({ scale: 1.0 });
        const scale = 180 / origVp.width; // thumb scale width
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;

        await page.render({ canvasContext: ctx, viewport } as any).promise;
        const thumb = canvas.toDataURL('image/jpeg', 0.85);

        setPages(prev => prev.map(p => p.pageNum === i ? { ...p, thumbnail: thumb } : p));
        setLoadingProgress(10 + Math.round((i / count) * 90));
      }

      setStatus('idle');
      addToast('success', 'PDF loaded successfully', `Document contains ${count} pages.`);
    } catch (err) {
      console.error('Error parsing PDF document:', err);
      setStatus('error');
      setErrorMsg('Could not parse PDF. The file may be password protected or corrupted.');
      addToast('error', 'Parsing failed', 'The PDF file could not be parsed.');
    }
  };

  // Conversion process
  const handleConvertToJpg = async () => {
    if (!file || pageCount === 0 || status === 'converting') return;

    setStatus('converting');
    setConvProgress(0);
    setCurrentPageIndex(1);
    setErrorMsg('');

    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
      setDownloadName('');
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
      const pdfDoc = await loadingTask.promise;
      const baseName = file.name.replace(/\.pdf$/i, '');

      if (convMode === 'page') {
        // Mode A: Convert entire pages to JPG images
        let scale = 2.2;
        let quality = 0.90;

        if (qualityPreset === 'normal') {
          scale = 1.5;
          quality = 0.80;
        } else if (qualityPreset === 'max') {
          scale = 3.0;
          quality = 0.95;
        }

        if (pageCount === 1) {
          // Single page PDF: output JPG directly
          const page = await pdfDoc.getPage(1);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d')!;

          await page.render({ canvasContext: ctx, viewport } as any).promise;

          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(b => {
              if (b) resolve(b);
              else reject(new Error('Canvas export failed'));
            }, 'image/jpeg', quality);
          });

          const url = URL.createObjectURL(blob);
          setDownloadUrl(url);
          setDownloadName(`${baseName}_page1.jpg`);
          setExtractedCount(1);
          setConvProgress(100);
        } else {
          // Multi-page PDF: bundle into a ZIP archive
          const zip = new JSZip();

          for (let i = 1; i <= pageCount; i++) {
            setCurrentPageIndex(i);
            const page = await pdfDoc.getPage(i);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext('2d')!;

            await page.render({ canvasContext: ctx, viewport } as any).promise;

            const blob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob(b => {
                if (b) resolve(b);
                else reject(new Error(`Page ${i} export failed`));
              }, 'image/jpeg', quality);
            });

            zip.file(`${baseName}_page_${i}.jpg`, blob);
            setConvProgress(Math.round((i / pageCount) * 100));

            // yield to event loop briefly
            await new Promise(r => setTimeout(r, 0));
          }

          const zipBlob = await zip.generateAsync({ type: 'blob' });
          const url = URL.createObjectURL(zipBlob);
          setDownloadUrl(url);
          setDownloadName(`${baseName}_pages.zip`);
          setExtractedCount(pageCount);
        }
      } else {
        // Mode B: Extract embedded images
        const zip = new JSZip();
        const extractedBlobs: { name: string; blob: Blob }[] = [];

        for (let i = 1; i <= pageCount; i++) {
          setCurrentPageIndex(i);
          const page = await pdfDoc.getPage(i);

          // Force PDFJS to load common resources by rendering in 1x1 dummy canvas
          const dummyCanvas = document.createElement('canvas');
          dummyCanvas.width = 1;
          dummyCanvas.height = 1;
          const dummyCtx = dummyCanvas.getContext('2d')!;
          const dummyVp = page.getViewport({ scale: 0.01 });
          await page.render({ canvasContext: dummyCtx, viewport: dummyVp } as any).promise;

          const operatorList = await page.getOperatorList();
          const fnArray = operatorList.fnArray;
          const argsArray = operatorList.argsArray;
          let imageIndexOnPage = 1;

          for (let j = 0; j < fnArray.length; j++) {
            const fn = fnArray[j];
            // Match paintImageXObject or paintJpegXObject
            if (fn === (pdfjs as any).OPS?.paintImageXObject || fn === (pdfjs as any).OPS?.paintJpegXObject) {
              const imgName = argsArray[j][0];
              const img = page.objs.get(imgName) || page.commonObjs.get(imgName);

              if (img && img.width && img.height) {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d')!;

                if (img.data) {
                  const clamped = new Uint8ClampedArray(img.data.buffer || img.data);
                  let imgData: ImageData;

                  if (clamped.length === img.width * img.height * 3) {
                    // RGB
                    const rgba = new Uint8ClampedArray(img.width * img.height * 4);
                    for (let k = 0, l = 0; k < clamped.length; k += 3, l += 4) {
                      rgba[l] = clamped[k];
                      rgba[l + 1] = clamped[k + 1];
                      rgba[l + 2] = clamped[k + 2];
                      rgba[l + 3] = 255;
                    }
                    imgData = new ImageData(rgba, img.width, img.height);
                  } else if (clamped.length === img.width * img.height * 4) {
                    // RGBA
                    imgData = new ImageData(clamped, img.width, img.height);
                  } else if (clamped.length === img.width * img.height) {
                    // Grayscale
                    const rgba = new Uint8ClampedArray(img.width * img.height * 4);
                    for (let k = 0, l = 0; k < clamped.length; k++, l += 4) {
                      rgba[l] = clamped[k];
                      rgba[l + 1] = clamped[k];
                      rgba[l + 2] = clamped[k];
                      rgba[l + 3] = 255;
                    }
                    imgData = new ImageData(rgba, img.width, img.height);
                  } else {
                    imgData = new ImageData(clamped, img.width, img.height);
                  }
                  ctx.putImageData(imgData, 0, 0);
                } else if (img instanceof ImageBitmap || (typeof ImageBitmap !== 'undefined' && img.constructor === ImageBitmap)) {
                  ctx.drawImage(img, 0, 0);
                } else if (img.tagName === 'IMG' || img instanceof HTMLImageElement) {
                  ctx.drawImage(img, 0, 0);
                } else {
                  continue;
                }

                const blob = await new Promise<Blob>((resolve, reject) => {
                  canvas.toBlob(b => {
                    if (b) resolve(b);
                    else reject(new Error(`Extraction image ${imageIndexOnPage} on Page ${i} failed`));
                  }, 'image/jpeg', 0.90);
                });

                extractedBlobs.push({
                  name: `${baseName}_extract_page_${i}_img_${imageIndexOnPage}.jpg`,
                  blob
                });
                imageIndexOnPage++;
              }
            }
          }

          setConvProgress(Math.round((i / pageCount) * 100));
          await new Promise(r => setTimeout(r, 0));
        }

        if (extractedBlobs.length === 0) {
          throw new Error('No embedded images (photos) were found in this document. Please use "Page to JPG" mode instead.');
        } else if (extractedBlobs.length === 1) {
          const url = URL.createObjectURL(extractedBlobs[0].blob);
          setDownloadUrl(url);
          setDownloadName(extractedBlobs[0].name);
          setExtractedCount(1);
        } else {
          extractedBlobs.forEach(item => {
            zip.file(item.name, item.blob);
          });
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          const url = URL.createObjectURL(zipBlob);
          setDownloadUrl(url);
          setDownloadName(`${baseName}_extracted_images.zip`);
          setExtractedCount(extractedBlobs.length);
        }
      }

      setStatus('done');
      addToast('success', 'Conversion complete', `Successfully generated ${extractedCount || pageCount} JPEG images.`);
    } catch (err) {
      console.error('PDF to JPG Conversion error:', err);
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred during JPEG conversion.');
      addToast('error', 'Conversion failed', err instanceof Error ? err.message : 'The document could not be converted.');
    }
  };

  const handleDownload = () => {
    if (!downloadUrl || !downloadName) return;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = downloadName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Download started', `Saving ${downloadName}`);
  };

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  // Handle Drag and Drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };
  const handleDragLeave = () => setDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const f = e.dataTransfer.files[0];
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        loadPdfFile(f);
      } else {
        addToast('error', 'Invalid file type', 'Please select a PDF file.');
      }
    }
  };

  return (
    <div className="pdfc-page animate-fade-in" id="pdf-to-jpg-tool">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: 'none' }}
        onChange={e => {
          if (e.target.files && e.target.files[0]) {
            loadPdfFile(e.target.files[0]);
          }
          e.target.value = '';
        }}
      />

      {/* ── Empty State: Dropzone ── */}
      {!file && (
        <div
          className={`pdfc-center-hero ${dragging ? 'pdfc-center-hero-drag' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
          aria-label="Upload PDF file"
        >
          <h1 className="pdfc-center-title">PDF to JPG</h1>
          <p className="pdfc-center-subtitle">Convert PDF pages into JPEG images or extract embedded images locally.</p>
          <button className="pdfc-select-btn" onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
            <Upload size={18} /> Select PDF file
          </button>
          <p className="pdfc-drop-hint">or drop PDF here</p>
        </div>
      )}

      {/* ── Visual Loading State ── */}
      {status === 'loading' && (
        <div className="pdfc-center-hero" style={{ pointerEvents: 'none' }}>
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Parsing PDF Document</h2>
          <div className="pdfc-progress-bar" style={{ width: '280px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${loadingProgress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.2s ease' }} />
          </div>
          <p className="pdfc-drop-hint" style={{ marginTop: 0 }}>Rendering preview thumbnails… {loadingProgress}%</p>
        </div>
      )}

      {/* ── Active Workspace Layout ── */}
      {file && status !== 'loading' && (
        <div className="pdfm-workspace animate-fade-in">

          {/* Main Content Area (Previews Grid) */}
          <div className="pdfm-grid-area" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="pdfc-section" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div className="pdfc-section-head" style={{ marginBottom: '1.25rem' }}>
                <span className="pdfc-section-label">
                  Page Preview Panel ({pageCount} page{pageCount !== 1 ? 's' : ''})
                </span>
              </div>

              {/* Grid cards */}
              <div className="pdfm-grid-area" style={{ flex: 1, overflowY: 'auto' }}>
                <div className="pdfm-card-grid">
                  {pages.map(p => (
                    <div
                      key={p.pageNum}
                      className="pdfm-card"
                      style={{ border: '1px solid rgba(255, 255, 255, 0.08)', cursor: 'default' }}
                    >
                      <span className="pdfm-card-index">{p.pageNum}</span>
                      <div className="pdfm-card-thumb">
                        {p.thumbnail ? (
                          <img src={p.thumbnail} alt={`Page ${p.pageNum}`} />
                        ) : (
                          <div className="pdfm-card-thumb-placeholder">
                            <FileText size={30} />
                          </div>
                        )}
                      </div>
                      <div className="pdfm-card-name" style={{ textAlign: 'center', fontWeight: 500 }}>Page {p.pageNum}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Configuration Sidebar */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>PDF to JPG Options</h2>

            {/* Split Mode Tabs */}
            <div className="pdfc-levels" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <button
                className={`pdfc-level-card ${convMode === 'page' ? 'active' : ''}`}
                onClick={() => setConvMode('page')}
                disabled={status === 'converting'}
                style={{ padding: '0.75rem', borderRadius: '8px', fontSize: '0.9rem', textAlign: 'center', height: 'auto' }}
              >
                Page to JPG
              </button>
              <button
                className={`pdfc-level-card ${convMode === 'extract' ? 'active' : ''}`}
                onClick={() => setConvMode('extract')}
                disabled={status === 'converting'}
                style={{ padding: '0.75rem', borderRadius: '8px', fontSize: '0.9rem', textAlign: 'center', height: 'auto' }}
              >
                Extract Images
              </button>
            </div>

            {/* Config details */}
            <div className="animate-fade-in" style={{ marginBottom: '1.25rem' }}>
              {convMode === 'page' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.45rem', background: 'rgba(59,130,246,0.06)', padding: '0.75rem', borderRadius: '6px', border: '1px solid rgba(59,130,246,0.12)' }}>
                    <Info size={14} style={{ marginTop: '2px', flexShrink: 0, color: '#3B82F6' }} />
                    <p style={{ fontSize: '0.78rem', margin: 0, lineHeight: 1.4, color: 'var(--text-secondary)' }}>
                      Converts every page of the PDF into a separate JPEG image. Choose your resolution preset below.
                    </p>
                  </div>

                  {/* Quality selector */}
                  <div>
                    <label style={{ fontSize: '0.85rem', opacity: 0.8, display: 'block', marginBottom: '0.4rem' }}>Image Resolution:</label>
                    <select
                      value={qualityPreset}
                      onChange={e => setQualityPreset(e.target.value as QualityPreset)}
                      disabled={status === 'converting'}
                      style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '6px', padding: '0.45rem', fontSize: '0.85rem', outline: 'none' }}
                    >
                      <option value="normal" style={{ background: '#111' }}>Normal (108 DPI - Fast)</option>
                      <option value="high" style={{ background: '#111' }}>High (158 DPI - Sharp)</option>
                      <option value="max" style={{ background: '#111' }}>Maximum (216 DPI - Ultra-sharp)</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.45rem', background: 'rgba(139,92,246,0.06)', padding: '0.75rem', borderRadius: '6px', border: '1px solid rgba(139,92,246,0.12)' }}>
                  <Info size={14} style={{ marginTop: '2px', flexShrink: 0, color: '#8B5CF6' }} />
                  <p style={{ fontSize: '0.78rem', margin: 0, lineHeight: 1.4, color: 'var(--text-secondary)' }}>
                    Scans the PDF and extracts only the embedded photos/images at their original dimensions. Margins and text will be ignored.
                  </p>
                </div>
              )}
            </div>

            {/* Sidebar Buttons and Actions */}
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', flexDirection: 'column' }}>
              <button
                className="pdfm-sidebar-add"
                onClick={() => fileInputRef.current?.click()}
                disabled={status === 'converting'}
                style={{ marginBottom: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.35rem' }}
              >
                Choose another file
              </button>

              {status === 'done' && downloadUrl && (
                <button
                  className="pdfc-dl-all-btn animate-fade-in"
                  onClick={handleDownload}
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: 600, background: 'linear-gradient(135deg, #10B981, #059669)', border: 'none', color: '#fff', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)', marginBottom: '0.5rem' }}
                >
                  <Download size={16} /> Download {downloadName.endsWith('.zip') ? 'ZIP Archive' : 'JPEG Image'}
                </button>
              )}

              <button
                className="pdfm-merge-btn"
                onClick={handleConvertToJpg}
                disabled={status === 'converting'}
                style={{ width: '100%', margin: 0, padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' }}
              >
                {status === 'converting' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'center' }}>
                      <span className="pdfc-spinner" />
                      <span style={{ fontSize: '0.9rem' }}>
                        {convMode === 'page' ? 'Rendering' : 'Extracting'} Page {currentPageIndex}/{pageCount}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>Progress: {convProgress}%</span>
                  </div>
                ) : (
                  <>
                    <FileImage size={16} />
                    <span>Convert to JPG</span>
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

      {/* FAQ Section */}
      <PdfToJpgFaq />

      {/* Back to Home row */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
