import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  FileText, Upload, Download, ArrowLeft, Zap,
  AlertCircle, Plus, Trash2, Info
} from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { SplitPdfFaq } from './SplitPdfFaq';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

interface SplitPdfProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type SplitMode = 'range' | 'extract';
type RangeType = 'custom' | 'fixed';
type ExtractType = 'all' | 'custom';
type ProcessStatus = 'idle' | 'loading' | 'processing' | 'done' | 'error';

interface PageRange {
  id: string;
  from: number;
  to: number;
}

interface PdfPagePreview {
  pageNum: number;
  thumbnail: string | null;
}

export const SplitPdf: React.FC<SplitPdfProps> = ({ addToast, onNavigateHome }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [pages, setPages] = useState<PdfPagePreview[]>([]);
  const [status, setStatus] = useState<ProcessStatus>('idle');
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [processingProgress, setProcessingProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Mode Selection
  const [splitMode, setSplitMode] = useState<SplitMode>('range');

  // Split by Range Options
  const [rangeType, setRangeType] = useState<RangeType>('custom');
  const [customRanges, setCustomRanges] = useState<PageRange[]>([
    { id: '1', from: 1, to: 1 }
  ]);
  const [fixedRangeSize, setFixedRangeSize] = useState<number>(1);
  const [mergeRanges, setMergeRanges] = useState<boolean>(false);

  // Extract Pages Options
  const [extractType, setExtractType] = useState<ExtractType>('custom');
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set([1]));
  const [rangeInput, setRangeInput] = useState<string>('1');
  const [mergeExtracted, setMergeExtracted] = useState<boolean>(true);

  // Results
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // Reset all states
  const resetAll = useCallback(() => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFile(null);
    setPageCount(0);
    setPages([]);
    setStatus('idle');
    setLoadingProgress(0);
    setProcessingProgress(0);
    setErrorMsg('');
    setCustomRanges([{ id: Math.random().toString(36).slice(2), from: 1, to: 1 }]);
    setFixedRangeSize(1);
    setSelectedPages(new Set([1]));
    setRangeInput('1');
    setDownloadUrl(null);
    setDownloadName('');
  }, [downloadUrl]);

  // Parse page range input string (e.g. "1, 3, 5-8") into a Set of numbers
  const parseRangeString = (input: string, maxPages: number): Set<number> => {
    const pagesSet = new Set<number>();
    const parts = input.split(',');
    
    for (const part of parts) {
      const cleanPart = part.trim();
      if (!cleanPart) continue;

      if (cleanPart.includes('-')) {
        const [startStr, endStr] = cleanPart.split('-');
        const start = parseInt(startStr.trim(), 10);
        const end = parseInt(endStr.trim(), 10);

        if (!isNaN(start) && !isNaN(end) && start <= end) {
          const from = Math.max(1, Math.min(start, maxPages));
          const to = Math.max(1, Math.min(end, maxPages));
          for (let p = from; p <= to; p++) {
            pagesSet.add(p);
          }
        }
      } else {
        const page = parseInt(cleanPart, 10);
        if (!isNaN(page)) {
          const p = Math.max(1, Math.min(page, maxPages));
          pagesSet.add(p);
        }
      }
    }
    return pagesSet;
  };

  // Convert Set of page numbers back to a range string (e.g. [1, 3, 5, 6, 7] -> "1, 3, 5-7")
  const formatRangeString = (pagesSet: Set<number>): string => {
    const sortedPages = Array.from(pagesSet).sort((a, b) => a - b);
    if (sortedPages.length === 0) return '';

    const ranges: string[] = [];
    let start = sortedPages[0];
    let prev = sortedPages[0];

    for (let i = 1; i <= sortedPages.length; i++) {
      const curr = sortedPages[i];
      if (curr === prev + 1) {
        prev = curr;
      } else {
        if (start === prev) {
          ranges.push(`${start}`);
        } else {
          ranges.push(`${start}-${prev}`);
        }
        start = curr;
        prev = curr;
      }
    }
    return ranges.join(', ');
  };

  // Two-way synchronization: Update visual grid selection when text input changes
  const handleRangeInputChange = (val: string) => {
    setRangeInput(val);
    if (pageCount > 0) {
      const parsed = parseRangeString(val, pageCount);
      setSelectedPages(parsed);
    }
  };

  // Toggle page selection inside the visual grid
  const handlePageClick = (pageNum: number) => {
    if (splitMode !== 'extract' || extractType !== 'custom') return;

    setSelectedPages(prev => {
      const next = new Set(prev);
      if (next.has(pageNum)) {
        next.delete(pageNum);
      } else {
        next.add(pageNum);
      }
      // Update range input box
      setRangeInput(formatRangeString(next));
      return next;
    });
  };

  // Select all or deselect all pages
  const handleSelectAll = (select: boolean) => {
    if (pageCount === 0) return;
    const next = new Set<number>();
    if (select) {
      for (let p = 1; p <= pageCount; p++) next.add(p);
    }
    setSelectedPages(next);
    setRangeInput(formatRangeString(next));
  };

  // Handle PDF file load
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
      setCustomRanges([{ id: Math.random().toString(36).slice(2), from: 1, to: count }]);
      setSelectedPages(new Set([1]));
      setRangeInput('1');

      const loadedPages: PdfPagePreview[] = [];
      for (let i = 1; i <= count; i++) {
        loadedPages.push({ pageNum: i, thumbnail: null });
      }
      setPages(loadedPages);

      // Render page thumbnails sequentially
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
      console.error('Error loading PDF:', err);
      setStatus('error');
      setErrorMsg('Could not parse PDF. The file may be password protected or corrupted.');
      addToast('error', 'Load failed', 'This PDF file could not be parsed.');
    }
  };

  // Custom Range management
  const addCustomRange = () => {
    if (pageCount === 0) return;
    const lastRange = customRanges[customRanges.length - 1];
    const from = lastRange ? Math.min(lastRange.to + 1, pageCount) : 1;
    const to = pageCount;
    setCustomRanges(prev => [
      ...prev,
      { id: Math.random().toString(36).slice(2), from, to }
    ]);
  };

  const removeCustomRange = (id: string) => {
    if (customRanges.length <= 1) return;
    setCustomRanges(prev => prev.filter(r => r.id !== id));
  };

  const updateCustomRange = (id: string, field: 'from' | 'to', value: number) => {
    setCustomRanges(prev => prev.map(r => {
      if (r.id !== id) return r;
      const val = Math.max(1, Math.min(value, pageCount));
      return { ...r, [field]: val };
    }));
  };

  // Perform split processing
  const handleSplitPdf = async () => {
    if (!file || pageCount === 0 || status === 'processing') return;

    setStatus('processing');
    setProcessingProgress(10);
    setErrorMsg('');

    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
      setDownloadName('');
    }

    try {
      const fileBuffer = await file.arrayBuffer();
      const originalDoc = await PDFDocument.load(new Uint8Array(fileBuffer), { ignoreEncryption: true });
      const baseName = file.name.replace(/\.pdf$/i, '');

      // ────────────────── MODE 1: SPLIT BY RANGE ──────────────────
      if (splitMode === 'range') {
        const rangesToProcess: { from: number; to: number }[] = [];

        if (rangeType === 'custom') {
          // Validate and collect custom ranges
          for (const rng of customRanges) {
            const f = Math.min(rng.from, rng.to);
            const t = Math.max(rng.from, rng.to);
            rangesToProcess.push({ from: f, to: t });
          }
        } else {
          // fixed size ranges
          const size = Math.max(1, fixedRangeSize);
          for (let p = 1; p <= pageCount; p += size) {
            const toPage = Math.min(p + size - 1, pageCount);
            rangesToProcess.push({ from: p, to: toPage });
          }
        }

        setProcessingProgress(30);

        if (mergeRanges) {
          // Merge all ranges into a single PDF
          const mergedDoc = await PDFDocument.create();
          for (const rng of rangesToProcess) {
            const rangeIndices = [];
            for (let i = rng.from - 1; i < rng.to; i++) {
              rangeIndices.push(i);
            }
            const copied = await mergedDoc.copyPages(originalDoc, rangeIndices);
            copied.forEach(p => mergedDoc.addPage(p));
          }
          
          const bytes = await mergedDoc.save();
          const blob = new Blob([bytes as any], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);

          setDownloadUrl(url);
          setDownloadName(`${baseName}_split_ranges.pdf`);
          setProcessingProgress(100);
          setStatus('done');
          addToast('success', 'PDF split complete', 'Ranges combined into a single PDF.');
        } else {
          // Export multiple ranges
          if (rangesToProcess.length === 1) {
            // Only 1 range, download as direct PDF
            const rng = rangesToProcess[0];
            const newDoc = await PDFDocument.create();
            const indices = [];
            for (let i = rng.from - 1; i < rng.to; i++) indices.push(i);
            const copied = await newDoc.copyPages(originalDoc, indices);
            copied.forEach(p => newDoc.addPage(p));

            const bytes = await newDoc.save();
            const blob = new Blob([bytes as any], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            setDownloadUrl(url);
            setDownloadName(`${baseName}_page_${rng.from}_to_${rng.to}.pdf`);
            setProcessingProgress(100);
            setStatus('done');
            addToast('success', 'PDF split complete', 'Split range generated successfully.');
          } else {
            // Multiple ranges, pack to ZIP
            const zip = new JSZip();
            let idx = 1;
            for (const rng of rangesToProcess) {
              const newDoc = await PDFDocument.create();
              const indices = [];
              for (let i = rng.from - 1; i < rng.to; i++) indices.push(i);
              const copied = await newDoc.copyPages(originalDoc, indices);
              copied.forEach(p => newDoc.addPage(p));

              const bytes = await newDoc.save();
              zip.file(`${baseName}_range_${idx}_(pages_${rng.from}-${rng.to}).pdf`, bytes);
              idx++;
              setProcessingProgress(30 + Math.round((idx / rangesToProcess.length) * 60));
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipBlob);

            setDownloadUrl(url);
            setDownloadName(`${baseName}_split_ranges.zip`);
            setProcessingProgress(100);
            setStatus('done');
            addToast('success', 'PDF split complete', `Created ZIP archive with ${rangesToProcess.length} range files.`);
          }
        }
      }

      // ────────────────── MODE 2: EXTRACT PAGES ──────────────────
      else {
        let pagesToExtract: number[] = [];

        if (extractType === 'all') {
          for (let p = 1; p <= pageCount; p++) pagesToExtract.push(p);
        } else {
          // Custom extraction list from user text or grid selections
          pagesToExtract = Array.from(selectedPages).sort((a, b) => a - b);
        }

        if (pagesToExtract.length === 0) {
          throw new Error('No pages selected for extraction.');
        }

        setProcessingProgress(40);

        if (mergeExtracted) {
          // Extract and merge all into a single PDF
          const newDoc = await PDFDocument.create();
          const indices = pagesToExtract.map(p => p - 1);
          const copied = await newDoc.copyPages(originalDoc, indices);
          copied.forEach(p => newDoc.addPage(p));

          const bytes = await newDoc.save();
          const blob = new Blob([bytes as any], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);

          setDownloadUrl(url);
          setDownloadName(`${baseName}_extracted.pdf`);
          setProcessingProgress(100);
          setStatus('done');
          addToast('success', 'Extraction complete', 'Selected pages extracted into a combined PDF.');
        } else {
          // Extract each page as a separate PDF, pack into a ZIP
          if (pagesToExtract.length === 1) {
            const pNum = pagesToExtract[0];
            const newDoc = await PDFDocument.create();
            const copied = await newDoc.copyPages(originalDoc, [pNum - 1]);
            copied.forEach(p => newDoc.addPage(p));

            const bytes = await newDoc.save();
            const blob = new Blob([bytes as any], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);

            setDownloadUrl(url);
            setDownloadName(`${baseName}_page_${pNum}.pdf`);
            setProcessingProgress(100);
            setStatus('done');
            addToast('success', 'Extraction complete', `Page ${pNum} extracted successfully.`);
          } else {
            const zip = new JSZip();
            let count = 0;
            for (const pNum of pagesToExtract) {
              const newDoc = await PDFDocument.create();
              const copied = await newDoc.copyPages(originalDoc, [pNum - 1]);
              copied.forEach(p => newDoc.addPage(p));

              const bytes = await newDoc.save();
              zip.file(`${baseName}_page_${pNum}.pdf`, bytes);
              count++;
              setProcessingProgress(40 + Math.round((count / pagesToExtract.length) * 55));
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipBlob);

            setDownloadUrl(url);
            setDownloadName(`${baseName}_extracted_pages.zip`);
            setProcessingProgress(100);
            setStatus('done');
            addToast('success', 'Extraction complete', `Packed ${pagesToExtract.length} single-page PDFs into a ZIP.`);
          }
        }
      }
    } catch (err) {
      console.error('PDF Splitting error:', err);
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred during PDF compilation.');
      addToast('error', 'Operation failed', 'The PDF document could not be split.');
    }
  };

  // Triggers browser download
  const handleDownload = () => {
    if (!downloadUrl || !downloadName) return;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = downloadName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', 'Download started', `Downloading ${downloadName}`);
  };

  // Clean up URL object on unmount
  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  // Handle Drag & Drop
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
    <div className="pdfc-page animate-fade-in" id="split-pdf-tool">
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
          <h1 className="pdfc-center-title">Split PDF file</h1>
          <p className="pdfc-center-subtitle">Extract page ranges or split every page into separate PDF files locally.</p>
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
            <div className="pdfc-progress-fill" style={{ width: `${loadingProgress}%`, height: '100%', background: 'linear-gradient(90deg, #3B82F6, #8B5CF6)', transition: 'width 0.2s ease' }} />
          </div>
          <p className="pdfc-drop-hint" style={{ marginTop: 0 }}>Rendering preview thumbnails… {loadingProgress}%</p>
        </div>
      )}

      {file && status !== 'loading' && (
        <div className="pdfm-workspace animate-fade-in">
          
          {/* Main Content Area (Previews Grid) */}
          <div className="pdfm-grid-area" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="pdfc-section" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div className="pdfc-section-head" style={{ marginBottom: '1.25rem' }}>
                <span className="pdfc-section-label">
                  Page Preview Panel ({pageCount} page{pageCount !== 1 ? 's' : ''})
                </span>
                {splitMode === 'extract' && extractType === 'custom' && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="pdfc-add-more" style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem' }} onClick={() => handleSelectAll(true)}>
                      Select All
                    </button>
                    <button className="pdfc-add-more" style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem' }} onClick={() => handleSelectAll(false)}>
                      Deselect All
                    </button>
                  </div>
                )}
              </div>

              {/* Grid cards */}
              <div className="pdfm-grid-area" style={{ flex: 1, overflowY: 'auto' }}>
                <div className="pdfm-card-grid">
                  {pages.map(p => {
                    const isSelected = splitMode === 'extract' && extractType === 'custom' && selectedPages.has(p.pageNum);
                    
                    return (
                      <div
                        key={p.pageNum}
                        className={`pdfm-card ${isSelected ? 'active' : ''} ${splitMode === 'extract' && extractType === 'custom' ? 'interactive-card' : ''}`}
                        onClick={() => handlePageClick(p.pageNum)}
                        style={{
                          cursor: (splitMode === 'extract' && extractType === 'custom') ? 'pointer' : 'default',
                          border: isSelected ? '2px solid #8B5CF6' : '1px solid rgba(255, 255, 255, 0.08)',
                          boxShadow: isSelected ? '0 0 16px rgba(139, 92, 246, 0.25)' : 'none',
                          transform: isSelected ? 'scale(1.02)' : 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <span className="pdfm-card-index" style={{
                          background: isSelected ? '#8B5CF6' : 'rgba(255, 255, 255, 0.1)'
                        }}>{p.pageNum}</span>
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
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Configuration Sidebar */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Split Options</h2>

            {/* Split Mode Tabs */}
            <div className="pdfc-levels" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <button
                className={`pdfc-level-card ${splitMode === 'range' ? 'active' : ''}`}
                onClick={() => setSplitMode('range')}
                disabled={status === 'processing'}
                style={{ padding: '0.75rem', borderRadius: '8px', fontSize: '0.9rem', textAlign: 'center', height: 'auto' }}
              >
                Split by Range
              </button>
              <button
                className={`pdfc-level-card ${splitMode === 'extract' ? 'active' : ''}`}
                onClick={() => setSplitMode('extract')}
                disabled={status === 'processing'}
                style={{ padding: '0.75rem', borderRadius: '8px', fontSize: '0.9rem', textAlign: 'center', height: 'auto' }}
              >
                Extract Pages
              </button>
            </div>

            {/* ────────── SECTION 1: SPLIT BY RANGE CONTROLS ────────── */}
            {splitMode === 'range' && (
              <div className="animate-fade-in">
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
                  <button
                    className={`pdfc-add-more ${rangeType === 'custom' ? 'active-tab' : ''}`}
                    onClick={() => setRangeType('custom')}
                    style={{ flex: 1, padding: '0.4rem', borderRadius: '6px', fontSize: '0.85rem', background: rangeType === 'custom' ? 'rgba(59, 130, 246, 0.15)' : 'transparent', border: rangeType === 'custom' ? '1px solid #3B82F6' : '1px solid rgba(255,255,255,0.08)' }}
                  >
                    Custom Ranges
                  </button>
                  <button
                    className={`pdfc-add-more ${rangeType === 'fixed' ? 'active-tab' : ''}`}
                    onClick={() => setRangeType('fixed')}
                    style={{ flex: 1, padding: '0.4rem', borderRadius: '6px', fontSize: '0.85rem', background: rangeType === 'fixed' ? 'rgba(59, 130, 246, 0.15)' : 'transparent', border: rangeType === 'fixed' ? '1px solid #3B82F6' : '1px solid rgba(255,255,255,0.08)' }}
                  >
                    Fixed Ranges
                  </button>
                </div>

                {/* Custom Range Sliders list */}
                {rangeType === 'custom' && (
                  <div className="pdfc-file-list" style={{ maxHeight: '220px', overflowY: 'auto', marginBottom: '1rem', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '8px', padding: '0.5rem' }}>
                    {customRanges.map((rng, index) => (
                      <div key={rng.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', background: 'rgba(255,255,255,0.03)', padding: '0.4rem 0.6rem', borderRadius: '6px' }}>
                        <span style={{ fontSize: '0.8rem', opacity: 0.8, minWidth: '42px' }}>R{index + 1}:</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flex: 1 }}>
                          <input
                            type="number"
                            min={1}
                            max={pageCount}
                            value={rng.from}
                            onChange={e => updateCustomRange(rng.id, 'from', parseInt(e.target.value, 10) || 1)}
                            style={{ width: '50px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', padding: '0.2rem', textAlign: 'center', fontSize: '0.85rem' }}
                          />
                          <span style={{ opacity: 0.5 }}>to</span>
                          <input
                            type="number"
                            min={1}
                            max={pageCount}
                            value={rng.to}
                            onChange={e => updateCustomRange(rng.id, 'to', parseInt(e.target.value, 10) || pageCount)}
                            style={{ width: '50px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', padding: '0.2rem', textAlign: 'center', fontSize: '0.85rem' }}
                          />
                        </div>
                        {customRanges.length > 1 && (
                          <button
                            className="pdfc-remove-btn"
                            onClick={() => removeCustomRange(rng.id)}
                            style={{ color: '#EF4444', padding: '0.2rem' }}
                            title="Delete range"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      className="pdfc-add-more"
                      onClick={addCustomRange}
                      style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', padding: '0.4rem', borderStyle: 'dashed' }}
                    >
                      <Plus size={12} /> Add Range
                    </button>
                  </div>
                )}

                {/* Fixed Range Selector */}
                {rangeType === 'fixed' && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.8rem', borderRadius: '8px', marginBottom: '1.25rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <label style={{ fontSize: '0.85rem', opacity: 0.8, display: 'block', marginBottom: '0.5rem' }}>Split in groups of:</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="number"
                        min={1}
                        max={pageCount}
                        value={fixedRangeSize}
                        onChange={e => setFixedRangeSize(Math.max(1, Math.min(parseInt(e.target.value, 10) || 1, pageCount)))}
                        style={{ width: '70px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '4px', padding: '0.35rem', textAlign: 'center', fontSize: '0.9rem' }}
                      />
                      <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>pages per PDF</span>
                    </div>
                  </div>
                )}

                {/* Merge toggle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', background: 'rgba(255,255,255,0.02)', padding: '0.6rem 0.8rem', borderRadius: '6px' }}>
                  <input
                    type="checkbox"
                    id="merge-ranges-chk"
                    checked={mergeRanges}
                    onChange={e => setMergeRanges(e.target.checked)}
                    style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <label htmlFor="merge-ranges-chk" style={{ fontSize: '0.85rem', cursor: 'pointer', opacity: 0.9 }}>
                    Merge all ranges into one PDF file
                  </label>
                </div>
              </div>
            )}

            {/* ────────── SECTION 2: EXTRACT PAGES CONTROLS ────────── */}
            {splitMode === 'extract' && (
              <div className="animate-fade-in">
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
                  <button
                    className={`pdfc-add-more ${extractType === 'all' ? 'active-tab' : ''}`}
                    onClick={() => setExtractType('all')}
                    style={{ flex: 1, padding: '0.4rem', borderRadius: '6px', fontSize: '0.85rem', background: extractType === 'all' ? 'rgba(139, 92, 246, 0.15)' : 'transparent', border: extractType === 'all' ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.08)' }}
                  >
                    Extract all pages
                  </button>
                  <button
                    className={`pdfc-add-more ${extractType === 'custom' ? 'active-tab' : ''}`}
                    onClick={() => setExtractType('custom')}
                    style={{ flex: 1, padding: '0.4rem', borderRadius: '6px', fontSize: '0.85rem', background: extractType === 'custom' ? 'rgba(139, 92, 246, 0.15)' : 'transparent', border: extractType === 'custom' ? '1px solid #8B5CF6' : '1px solid rgba(255,255,255,0.08)' }}
                  >
                    Select pages
                  </button>
                </div>

                {/* Extract Info or Custom Selection sync */}
                {extractType === 'all' ? (
                  <p style={{ fontSize: '0.8rem', opacity: 0.7, lineHeight: 1.5, background: 'rgba(139,92,246,0.05)', padding: '0.75rem', borderRadius: '6px', border: '1px solid rgba(139,92,246,0.1)', marginBottom: '1.25rem' }}>
                    All pages will be extracted as individual PDF files. They will be bundled and downloaded in a single ZIP file.
                  </p>
                ) : (
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ fontSize: '0.85rem', opacity: 0.8, display: 'block', marginBottom: '0.4rem' }}>Pages to extract:</label>
                    <input
                      type="text"
                      value={rangeInput}
                      onChange={e => handleRangeInputChange(e.target.value)}
                      placeholder="e.g. 1, 3, 5-8"
                      style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '6px', padding: '0.5rem', fontSize: '0.9rem', marginBottom: '0.5rem' }}
                    />
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'flex-start', opacity: 0.6 }}>
                      <Info size={12} style={{ marginTop: '2px', flexShrink: 0 }} />
                      <p style={{ fontSize: '0.75rem', margin: 0, lineHeight: 1.3 }}>
                        Click on the page cards in the panel to visually select/deselect pages.
                      </p>
                    </div>
                  </div>
                )}

                {/* Merge option for extraction */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', background: 'rgba(255,255,255,0.02)', padding: '0.6rem 0.8rem', borderRadius: '6px' }}>
                  <input
                    type="checkbox"
                    id="merge-extracted-chk"
                    checked={mergeExtracted}
                    onChange={e => setMergeExtracted(e.target.checked)}
                    disabled={extractType === 'all'}
                    style={{ width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <label htmlFor="merge-extracted-chk" style={{ fontSize: '0.85rem', cursor: 'pointer', opacity: extractType === 'all' ? 0.4 : 0.9 }}>
                    Merge extracted pages in one PDF file
                  </label>
                </div>
              </div>
            )}

            {/* Sidebar Buttons and Actions */}
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', flexDirection: 'column' }}>
              <button
                className="pdfm-sidebar-add"
                onClick={() => fileInputRef.current?.click()}
                disabled={status === 'processing'}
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
                  <Download size={16} /> Download Split PDF
                </button>
              )}

              <button
                className="pdfm-merge-btn"
                onClick={handleSplitPdf}
                disabled={status === 'processing'}
                style={{ width: '100%', margin: 0, padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.25)' }}
              >
                {status === 'processing' ? (
                  <>
                    <span className="pdfc-spinner" />
                    <span>Processing ({processingProgress}%)</span>
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    <span>Split PDF</span>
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
      <SplitPdfFaq />

      {/* Back to Home row */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
