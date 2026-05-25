import React, { useState, useRef, useCallback } from 'react';
import {
  FileText, Upload, Download, ArrowLeft, X, Info,
} from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { MergePdfFaq } from './MergePdfFaq';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

interface MergePdfProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface PdfMergeFile {
  id: string;
  file: File;
  thumbnail: string | null;
}

async function generateThumbnail(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(1);
  const origVp = page.getViewport({ scale: 1.0 });
  const scale = 240 / origVp.width;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d')!;
  await page.render({ canvasContext: ctx, viewport } as any).promise;
  return canvas.toDataURL('image/jpeg', 0.85);
}

async function mergeFiles(files: PdfMergeFile[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const item of files) {
    const arrayBuffer = await item.file.arrayBuffer();
    // Use Uint8Array — more reliable than passing ArrayBuffer directly
    const src = await PDFDocument.load(new Uint8Array(arrayBuffer), { ignoreEncryption: true });
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    copied.forEach(page => merged.addPage(page));
  }
  const pdfBytes = await merged.save();
  return new Blob([pdfBytes as any], { type: 'application/pdf' });
}

export const MergePdf: React.FC<MergePdfProps> = ({ addToast, onNavigateHome }) => {
  const [files, setFiles] = useState<PdfMergeFile[]>([]);
  const [draggingZone, setDraggingZone] = useState(false);
  const [merging, setMerging] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback(async (incoming: FileList | File[]) => {
    const pdfs = Array.from(incoming).filter(
      f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (pdfs.length === 0) {
      addToast('error', 'No PDF files', 'Please upload PDF files only.');
      return;
    }
    const newItems: PdfMergeFile[] = pdfs.map(f => ({
      id: Math.random().toString(36).slice(2),
      file: f,
      thumbnail: null,
    }));
    setFiles(prev => [...prev, ...newItems]);

    for (const item of newItems) {
      try {
        const thumb = await generateThumbnail(item.file);
        setFiles(prev => prev.map(f => f.id === item.id ? { ...f, thumbnail: thumb } : f));
      } catch {
        // thumbnail stays null — shows placeholder icon
      }
    }
  }, [addToast]);

  const removeFile = (id: string) => setFiles(prev => prev.filter(f => f.id !== id));

  const handleDropZone = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggingZone(false);
    addFiles(e.dataTransfer.files);
  };

  // Card drag-to-reorder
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
  };
  const onCardDragEnd = () => { setDraggedId(null); setDragOverId(null); };

  const handleMerge = async () => {
    if (files.length < 2) {
      addToast('error', 'Need at least 2 PDFs', 'Add at least 2 PDF files to merge.');
      return;
    }
    setMerging(true);
    try {
      const blob = await mergeFiles(files);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = 'merged.pdf';
      link.href = url;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'Merge complete', 'Your merged PDF is downloading.');
    } catch (err) {
      console.error('Merge error:', err);
      const msg = err instanceof Error ? err.message : String(err);
      addToast('error', 'Merge failed', msg || 'One or more PDFs could not be merged.');
    } finally {
      setMerging(false);
    }
  };

  return (
    <div className="pdfm-page animate-fade-in">

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }}
      />

      {/* ── Empty state ── */}
      {files.length === 0 && (
        <div
          className={`pdfc-center-hero ${draggingZone ? 'pdfc-center-hero-drag' : ''}`}
          onDragOver={e => { e.preventDefault(); setDraggingZone(true); }}
          onDragLeave={() => setDraggingZone(false)}
          onDrop={handleDropZone}
        >
          <h1 className="pdfc-center-title">Merge PDF files</h1>
          <p className="pdfc-center-subtitle">
            Combine PDFs in the order you want with our easy PDF merger.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} /> Select PDF files
          </button>
          <p className="pdfc-drop-hint">or drop PDFs here</p>
        </div>
      )}

      {/* ── Active state: grid + sidebar ── */}
      {files.length > 0 && (
        <div className="pdfm-workspace animate-fade-in">

          {/* Thumbnail grid */}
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
                  <div className="pdfm-card-thumb">
                    {item.thumbnail ? (
                      <img src={item.thumbnail} alt={item.file.name} />
                    ) : (
                      <div className="pdfm-card-thumb-placeholder">
                        <FileText size={34} />
                      </div>
                    )}
                  </div>
                  <div className="pdfm-card-name" title={item.file.name}>{item.file.name}</div>
                </div>
              ))}

              {/* Add more card */}
              <div className="pdfm-card pdfm-add-card" onClick={() => fileInputRef.current?.click()}>
                <div className="pdfm-add-card-inner">
                  <Upload size={26} />
                  <span>Add PDF</span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title">Merge PDF</h2>

            <div className="pdfm-sidebar-info">
              <Info size={14} className="pdfm-info-icon" />
              <span>Drag and drop the cards to change the order of your PDFs before merging.</span>
            </div>

            <p className="pdfm-sidebar-count">
              {files.length} file{files.length !== 1 ? 's' : ''} selected
            </p>

            <div className="pdfm-sidebar-btns">
              <button className="pdfm-sidebar-add" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} /> Add more PDFs
              </button>
              <button className="pdfm-sidebar-clear" onClick={() => setFiles([])}>
                <X size={13} /> Clear all
              </button>
            </div>

            <button
              className="pdfm-merge-btn"
              onClick={handleMerge}
              disabled={merging || files.length < 2}
            >
              {merging ? <span className="pdfc-spinner" /> : <Download size={18} />}
              {merging ? 'Merging…' : 'Merge PDF'}
            </button>

            {files.length < 2 && (
              <p className="pdfm-merge-hint">Add at least 2 PDFs to merge.</p>
            )}
          </aside>
        </div>
      )}

      {/* ── FAQ ── */}
      <MergePdfFaq />

      {/* ── Back ── */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
