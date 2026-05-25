import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  FileText, Upload, Download, ArrowLeft,
  AlertCircle, Info, FileCode2
} from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Tesseract from 'tesseract.js';
import { PdfToWordFaq } from './PdfToWordFaq';
import { createDocx } from '../utils/docxBuilder';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfToWordProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type OcrLang = 'eng' | 'spa' | 'fra' | 'deu';
type ProcessStatus = 'idle' | 'loading' | 'converting' | 'done' | 'error';

interface PagePreview {
  pageNum: number;
  thumbnail: string | null;
}

export const PdfToWord: React.FC<PdfToWordProps> = ({ addToast, onNavigateHome }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [pages, setPages] = useState<PagePreview[]>([]);
  const [status, setStatus] = useState<ProcessStatus>('idle');
  
  // Progress states
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [ocrLang, setOcrLang] = useState<OcrLang>('eng');

  // Results
  const [docxUrl, setDocxUrl] = useState<string | null>(null);
  const [docxName, setDocxName] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const resetAll = useCallback(() => {
    if (docxUrl) URL.revokeObjectURL(docxUrl);
    setFile(null);
    setPageCount(0);
    setPages([]);
    setStatus('idle');
    setLoadingProgress(0);
    setCurrentPageIndex(0);
    setOcrProgress(0);
    setErrorMsg('');
    setDocxUrl(null);
    setDocxName('');
  }, [docxUrl]);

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
  const handleConvertToWord = async () => {
    if (!file || pageCount === 0 || status === 'converting') return;

    setStatus('converting');
    setOcrProgress(0);
    setCurrentPageIndex(1);
    setErrorMsg('');

    if (docxUrl) {
      URL.revokeObjectURL(docxUrl);
      setDocxUrl(null);
      setDocxName('');
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
      const pdfDoc = await loadingTask.promise;

      const paragraphs: string[] = [];
      const baseName = file.name.replace(/\.pdf$/i, '');

      // Initialize Tesseract worker as null; it will be created on-demand if a scanned page is encountered
      let worker: any = null;

      // Loop through all pages and perform conversion
      for (let i = 1; i <= pageCount; i++) {
        setCurrentPageIndex(i);
        setOcrProgress(0);
        const page = await pdfDoc.getPage(i);

        // 1. Try standard digital text extraction first
        const textContent = await page.getTextContent();
        const items = textContent.items as any[];
        let digitalText = '';

        if (items.length > 0) {
          // Reconstruct text lines by coordinates Y (top to bottom) and X (left to right)
          const linesMap: { [y: number]: any[] } = {};
          for (const item of items) {
            if (!item.str || !item.str.trim()) continue;
            const y = item.transform[5];
            const foundY = Object.keys(linesMap).find(ly => Math.abs(parseFloat(ly) - y) < 4);
            if (foundY === undefined) {
              linesMap[y] = [item];
            } else {
              linesMap[parseFloat(foundY)].push(item);
            }
          }

          const sortedYs = Object.keys(linesMap)
            .map(parseFloat)
            .sort((a, b) => b - a);

          const lines: string[] = [];
          for (const y of sortedYs) {
            const lineItems = linesMap[y].sort((a, b) => a.transform[4] - b.transform[4]);
            const lineStr = lineItems.map(item => item.str).join(' ');
            lines.push(lineStr);
          }
          digitalText = lines.join('\n');
        }

        // 2. Auto-Detect Page Type:
        // If digital text has meaningful content, use it. Otherwise, run high-DPI preprocessed OCR.
        if (digitalText.trim().length > 40) {
          const digitalParas = digitalText.split('\n').filter(p => p.trim().length > 0);
          paragraphs.push(...digitalParas);
          setOcrProgress(100);
        } else {
          // Scanned page detected! Trigger OCR fallback.
          if (!worker) {
            worker = await Tesseract.createWorker(ocrLang, undefined, {
              logger: m => {
                if (m.status === 'recognizing text') {
                  setOcrProgress(Math.round(m.progress * 100));
                }
              }
            });
          }

          // Render canvas at a high resolution (target width of 2000px) for crisp characters
          const originalViewport = page.getViewport({ scale: 1.0 });
          const targetWidth = 2000;
          const scale = Math.max(2.0, targetWidth / originalViewport.width);
          const hiresViewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(hiresViewport.width);
          canvas.height = Math.round(hiresViewport.height);
          const ctx = canvas.getContext('2d')!;

          await page.render({ canvasContext: ctx, viewport: hiresViewport } as any).promise;

          // Contrast binarization: Convert grayscale and threshold at 185 to remove noise/shadows
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;
          for (let j = 0; j < data.length; j += 4) {
            const r = data[j];
            const g = data[j + 1];
            const b = data[j + 2];
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            const val = gray > 185 ? 255 : 0;
            data[j] = val;
            data[j + 1] = val;
            data[j + 2] = val;
          }
          ctx.putImageData(imgData, 0, 0);

          const result = await worker.recognize(canvas);
          const ocrText = (result.data.text || '') as string;
          const ocrParas = ocrText.split('\n').filter((p: string) => p.trim().length > 0);
          paragraphs.push(...ocrParas);
        }

        // yield to event loop briefly
        await new Promise(r => setTimeout(r, 0));
      }

      // Cleanup worker if instantiated
      if (worker) {
        await worker.terminate();
      }

      // Pack paragraphs into docx zip blob
      const compiledBlob = await createDocx(paragraphs);
      const url = URL.createObjectURL(compiledBlob);

      setDocxUrl(url);
      setDocxName(`${baseName}_converted.docx`);
      setStatus('done');
      addToast('success', 'Conversion complete', 'PDF converted to Microsoft Word (.docx).');
    } catch (err) {
      console.error('PDF to Word Conversion error:', err);
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred during Word document compilation.');
      addToast('error', 'Conversion failed', 'The document could not be converted to Word.');
    }
  };

  const handleDownload = () => {
    if (!docxUrl || !docxName) return;
    const link = document.createElement('a');
    link.href = docxUrl;
    link.download = docxName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Download started', `Saving ${docxName}`);
  };

  useEffect(() => {
    return () => {
      if (docxUrl) URL.revokeObjectURL(docxUrl);
    };
  }, [docxUrl]);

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
    <div className="pdfc-page animate-fade-in" id="pdf-to-word-tool">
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
          <h1 className="pdfc-center-title">PDF to Word converter</h1>
          <p className="pdfc-center-subtitle">Extract text from PDF pages or perform OCR on scanned files locally.</p>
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
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Word Settings</h2>

            {/* Config details */}
            <div className="animate-fade-in" style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.45rem', background: 'rgba(59,130,246,0.06)', padding: '0.75rem', borderRadius: '6px', border: '1px solid rgba(59,130,246,0.12)' }}>
                  <Info size={14} style={{ marginTop: '2px', flexShrink: 0, color: '#3B82F6' }} />
                  <p style={{ fontSize: '0.78rem', margin: 0, lineHeight: 1.4, color: 'var(--text-secondary)' }}>
                    Auto-detects page type. Uses high-fidelity digital text extraction when available, and falls back to Optical Character Recognition (OCR) for scanned content.
                  </p>
                </div>
                
                {/* Lang selection */}
                <div>
                  <label style={{ fontSize: '0.85rem', opacity: 0.8, display: 'block', marginBottom: '0.4rem' }}>OCR Language (if scanned):</label>
                  <select
                    value={ocrLang}
                    onChange={e => setOcrLang(e.target.value as OcrLang)}
                    disabled={status === 'converting'}
                    style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '6px', padding: '0.45rem', fontSize: '0.85rem', outline: 'none' }}
                  >
                    <option value="eng" style={{ background: '#111' }}>English</option>
                    <option value="spa" style={{ background: '#111' }}>Spanish (Español)</option>
                    <option value="fra" style={{ background: '#111' }}>French (Français)</option>
                    <option value="deu" style={{ background: '#111' }}>German (Deutsch)</option>
                  </select>
                </div>
              </div>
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

              {status === 'done' && docxUrl && (
                <button
                  className="pdfc-dl-all-btn animate-fade-in"
                  onClick={handleDownload}
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: 600, background: 'linear-gradient(135deg, #10B981, #059669)', border: 'none', color: '#fff', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)', marginBottom: '0.5rem' }}
                >
                  <Download size={16} /> Download Word Document
                </button>
              )}

              <button
                className="pdfm-merge-btn"
                onClick={handleConvertToWord}
                disabled={status === 'converting'}
                style={{ width: '100%', margin: 0, padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' }}
              >
                {status === 'converting' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem', width: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'center' }}>
                      <span className="pdfc-spinner" />
                      <span style={{ fontSize: '0.9rem' }}>Converting Page {currentPageIndex}/{pageCount}</span>
                    </div>
                    {ocrProgress > 0 && (
                      <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>OCR Progress: {ocrProgress}%</span>
                    )}
                  </div>
                ) : (
                  <>
                    <FileCode2 size={16} />
                    <span>Convert to Word</span>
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
      <PdfToWordFaq />

      {/* Back to Home row */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
