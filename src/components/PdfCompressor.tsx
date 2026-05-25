import React, { useState, useRef, useCallback } from 'react';
import {
  FileText, Upload, Download, ArrowLeft, Zap,
  X, CheckCircle, AlertCircle, FileDown,
} from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { PdfCompressorFaq } from './PdfCompressorFaq';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfCompressorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type CompressionLevel = 'extreme' | 'recommended' | 'less';
type FileStatus = 'idle' | 'processing' | 'done' | 'error';

interface PdfFile {
  id: string;
  file: File;
  status: FileStatus;
  progress: number;
  resultBlob?: Blob;
  resultUrl?: string;
  compressedSize?: number;
  savingsPct?: number;
  errorMsg?: string;
}

const LEVEL_CONFIG: Record<CompressionLevel, { scale: number; quality: number; label: string; desc: string; badge: string }> = {
  extreme: {
    scale: 1.0, quality: 0.35,
    label: 'Extreme Compression',
    desc: 'Maximum file size reduction. Quality is reduced — best for uploads with strict size limits.',
    badge: '60–80% smaller',
  },
  recommended: {
    scale: 1.5, quality: 0.65,
    label: 'Recommended',
    desc: 'Best balance of file size and visual quality. Ideal for email attachments and sharing.',
    badge: '40–60% smaller',
  },
  less: {
    scale: 2.0, quality: 0.85,
    label: 'Less Compression',
    desc: 'Highest quality output with modest compression. Best for detailed charts and fine text.',
    badge: '20–40% smaller',
  },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

async function compressPdf(
  file: File,
  level: CompressionLevel,
  onProgress: (pct: number) => void,
): Promise<Blob> {
  const { scale, quality } = LEVEL_CONFIG[level];
  onProgress(5);

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;
  onProgress(10);

  const newPdf = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const w = Math.round(viewport.width);
    const h = Math.round(viewport.height);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    await page.render({ canvasContext: ctx, viewport } as any).promise;

    const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = jpegDataUrl.split(',')[1];
    const jpegBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));

    const jpegImg = await newPdf.embedJpg(jpegBytes);
    const origViewport = page.getViewport({ scale: 1.0 });
    const newPage = newPdf.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(jpegImg, { x: 0, y: 0, width: origViewport.width, height: origViewport.height });

    onProgress(10 + Math.round((pageNum / pageCount) * 82));
  }

  onProgress(95);
  const pdfBytes = await newPdf.save();
  onProgress(100);
  return new Blob([pdfBytes as any], { type: 'application/pdf' });
}

export const PdfCompressor: React.FC<PdfCompressorProps> = ({ addToast, onNavigateHome }) => {
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [dragging, setDragging] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const pdfs = Array.from(incoming).filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      addToast('error', 'No PDF files', 'Please upload PDF files only.');
      return;
    }
    const newItems: PdfFile[] = pdfs.map(f => ({
      id: Math.random().toString(36).slice(2),
      file: f,
      status: 'idle',
      progress: 0,
    }));
    setFiles(prev => [...prev, ...newItems]);
  }, [addToast]);

  const removeFile = (id: string) => {
    setFiles(prev => {
      const item = prev.find(f => f.id === id);
      if (item?.resultUrl) URL.revokeObjectURL(item.resultUrl);
      return prev.filter(f => f.id !== id);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleCompress = async () => {
    if (compressing || files.length === 0) return;
    setCompressing(true);

    // Revoke old result URLs and reset every file to idle so re-compression always runs fresh
    const freshFiles = files.map(f => {
      if (f.resultUrl) URL.revokeObjectURL(f.resultUrl);
      return { ...f, status: 'idle' as FileStatus, progress: 0, resultBlob: undefined, resultUrl: undefined, compressedSize: undefined, savingsPct: undefined, errorMsg: undefined };
    });
    setFiles(freshFiles);

    for (const item of freshFiles) {
      setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'processing', progress: 0 } : f));
      try {
        const resultBlob = await compressPdf(item.file, level, (pct) => {
          setFiles(prev => prev.map(f => f.id === item.id ? { ...f, progress: pct } : f));
        });
        const savingsPct = Math.round(((item.file.size - resultBlob.size) / item.file.size) * 100);
        const resultUrl = URL.createObjectURL(resultBlob);
        setFiles(prev => prev.map(f => f.id === item.id ? {
          ...f, status: 'done', progress: 100, resultBlob, resultUrl,
          compressedSize: resultBlob.size, savingsPct,
        } : f));
      } catch (err) {
        console.error('PDF compression error:', err);
        setFiles(prev => prev.map(f => f.id === item.id ? {
          ...f, status: 'error', errorMsg: 'Compression failed. The PDF may be encrypted or corrupted.',
        } : f));
      }
    }

    setCompressing(false);
    addToast('success', 'Compression complete', `${freshFiles.length} PDF${freshFiles.length > 1 ? 's' : ''} compressed.`);
  };

  const downloadOne = (item: PdfFile) => {
    if (!item.resultUrl) return;
    const link = document.createElement('a');
    const base = item.file.name.replace(/\.pdf$/i, '');
    link.download = `${base}_compressed.pdf`;
    link.href = item.resultUrl;
    link.click();
  };

  const downloadAll = async () => {
    const done = files.filter(f => f.status === 'done' && f.resultBlob);
    if (done.length === 0) return;
    if (done.length === 1) { downloadOne(done[0]); return; }
    const zip = new JSZip();
    done.forEach(item => {
      const base = item.file.name.replace(/\.pdf$/i, '');
      zip.file(`${base}_compressed.pdf`, item.resultBlob!);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.download = 'compressed_pdfs.zip';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };

  const resetAll = () => {
    files.forEach(f => { if (f.resultUrl) URL.revokeObjectURL(f.resultUrl); });
    setFiles([]);
  };

  const hasDone = files.some(f => f.status === 'done');
  const doneCount = files.filter(f => f.status === 'done').length;

  return (
    <div className="pdfc-page animate-fade-in">

      {/* Single shared hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }}
      />

      {/* ── Empty state: centered hero (ilovepdf style) ── */}
      {files.length === 0 && (
        <div
          className={`pdfc-center-hero ${dragging ? 'pdfc-center-hero-drag' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <h1 className="pdfc-center-title">Compress PDF files</h1>
          <p className="pdfc-center-subtitle">Reduce file size while optimizing for maximal PDF quality.</p>
          <button
            className="pdfc-select-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} /> Select PDF files
          </button>
          <p className="pdfc-drop-hint">or drop PDFs here</p>
        </div>
      )}

      {/* ── Active state: workspace ── */}
      {files.length > 0 && (
        <div className="pdfc-workspace animate-fade-in">
          <div className="pdfc-main">

            {/* Section 1 — Compression level */}
            <div className="pdfc-section">
              <div className="pdfc-section-head">
                <span className="pdfc-section-label">Compression level</span>
              </div>
              <div className="pdfc-levels">
                {(Object.keys(LEVEL_CONFIG) as CompressionLevel[]).map(key => {
                  const cfg = LEVEL_CONFIG[key];
                  return (
                    <button
                      key={key}
                      className={`pdfc-level-card ${level === key ? 'active' : ''}`}
                      onClick={() => setLevel(key)}
                      disabled={compressing}
                    >
                      <div className="pdfc-level-top">
                        <div className="pdfc-level-radio">
                          <span className={`pdfc-radio-dot ${level === key ? 'on' : ''}`} />
                        </div>
                        <span className={`pdfc-level-badge pdfc-badge-${key}`}>{cfg.badge}</span>
                      </div>
                      <div className="pdfc-level-label">{cfg.label}</div>
                      <div className="pdfc-level-desc">{cfg.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 2 — Files */}
            <div className="pdfc-section">
              <div className="pdfc-section-head">
                <span className="pdfc-section-label">
                  Selected files ({files.length})
                </span>
                <button
                  className="pdfc-add-more"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={compressing}
                >
                  <Upload size={13} /> Add more PDFs
                </button>
              </div>
              <div className="pdfc-file-list">
                {files.map(item => (
                  <div key={item.id} className={`pdfc-file-row pdfc-file-${item.status}`}>
                    <div className="pdfc-file-icon">
                      <FileText size={22} />
                    </div>
                    <div className="pdfc-file-info">
                      <span className="pdfc-file-name">{item.file.name}</span>
                      <div className="pdfc-file-meta">
                        <span className="pdfc-file-orig">{formatBytes(item.file.size)}</span>
                        {item.status === 'done' && item.compressedSize !== undefined && (
                          <>
                            <span className="pdfc-file-arrow">→</span>
                            <span className="pdfc-file-new">{formatBytes(item.compressedSize)}</span>
                            <span className={`pdfc-savings-badge ${(item.savingsPct ?? 0) > 0 ? 'good' : 'neutral'}`}>
                              {(item.savingsPct ?? 0) > 0 ? `-${item.savingsPct}%` : 'No change'}
                            </span>
                          </>
                        )}
                        {item.status === 'error' && (
                          <span className="pdfc-error-msg">{item.errorMsg}</span>
                        )}
                      </div>
                      {item.status === 'processing' && (
                        <div className="pdfc-progress-bar">
                          <div className="pdfc-progress-fill" style={{ width: `${item.progress}%` }} />
                        </div>
                      )}
                    </div>
                    <div className="pdfc-file-actions">
                      {item.status === 'done' && (
                        <button className="pdfc-dl-btn" onClick={() => downloadOne(item)} title="Download">
                          <FileDown size={16} />
                        </button>
                      )}
                      {item.status === 'done' && (
                        <CheckCircle size={18} className="pdfc-status-icon pdfc-done-icon" />
                      )}
                      {item.status === 'error' && (
                        <AlertCircle size={18} className="pdfc-status-icon pdfc-error-icon" />
                      )}
                      {item.status !== 'processing' && (
                        <button className="pdfc-remove-btn" onClick={() => removeFile(item.id)} title="Remove">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action bar */}
            <div className="pdfc-action-bar">
              <button className="pdfc-reset-btn" onClick={resetAll} disabled={compressing}>
                <X size={14} /> Clear all
              </button>
              <div className="pdfc-action-right">
                <button
                  className="pdfc-dl-all-btn"
                  onClick={downloadAll}
                  disabled={!hasDone || compressing}
                >
                  <Download size={16} />
                  {doneCount > 1 ? 'Download ZIP' : 'Download'}
                </button>
                <button
                  className="pdfc-compress-btn"
                  onClick={handleCompress}
                  disabled={compressing}
                >
                  {compressing ? <span className="pdfc-spinner" /> : <Zap size={17} />}
                  {compressing ? 'Compressing…' : `Compress PDF${files.length > 1 ? 's' : ''}`}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ── FAQ ── */}
      <PdfCompressorFaq />

      {/* ── Back ── */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
