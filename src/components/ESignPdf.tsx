import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, Trash2, Plus, PenTool, Type, FileImage, ShieldCheck
} from 'lucide-react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { ESignPdfFaq } from './ESignPdfFaq';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

interface ESignPdfProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface PdfPage {
  pageNum: number;
  width: number; // PDF points
  height: number; // PDF points
  imgUrl: string; // page JPEG rendering
}

interface SignatureItem {
  id: string;
  dataUrl: string; // transparent PNG representation
  type: 'draw' | 'type' | 'upload';
}

interface PlacedSignature {
  id: string;
  signatureId: string;
  dataUrl: string;
  pageNum: number;
  x: number; // PDF points relative to top-left of page
  y: number; // PDF points relative to top-left of page
  width: number; // PDF points
  height: number; // PDF points
}

const CURSIVE_FONTS = [
  { id: 'Dancing Script', name: 'Dancing Script' },
  { id: 'Alex Brush', name: 'Alex Brush' },
  { id: 'Great Vibes', name: 'Great Vibes' },
  { id: 'Sacramento', name: 'Sacramento' },
];

function getSigDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || 150, height: img.naturalHeight || 50 });
    };
    img.onerror = () => {
      resolve({ width: 150, height: 50 });
    };
    img.src = dataUrl;
  });
}

function makeWhiteTransparent(imgUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);

      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // If pixel is near white, set alpha to 0 (transparent)
          if (r > 220 && g > 220 && b > 220) {
            data[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (e) {
        resolve(imgUrl); // fallback
      }
    };
    img.onerror = () => reject(new Error('Failed to load image for transparent filter'));
    img.src = imgUrl;
  });
}

function renderTypedSignatureToPng(text: string, font: string, color: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = color;
  ctx.font = `italic 700 68px "${font}", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  return canvas.toDataURL('image/png');
}

export const ESignPdf: React.FC<ESignPdfProps> = ({ addToast, onNavigateHome }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [signatures, setSignatures] = useState<SignatureItem[]>([]);
  const [placedSignatures, setPlacedSignatures] = useState<PlacedSignature[]>([]);

  // Workflow states
  const [status, setStatus] = useState<'idle' | 'loading' | 'signing' | 'error'>('idle');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadName, setDownloadName] = useState('signed.pdf');

  // Modal creation states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [signColor, setSignColor] = useState('#000000');
  const [typedName, setTypedName] = useState('');
  const [selectedFont, setSelectedFont] = useState('Dancing Script');
  const [removeBg, setRemoveBg] = useState(true);
  const [uploadedImgUrl, setUploadedImgUrl] = useState<string | null>(null);

  const [canvasIsDirty, setCanvasIsDirty] = useState(false);
  const [draggingZone, setDraggingZone] = useState(false);
  const [boxHover, setBoxHover] = useState(false);

  // Dragging and Resizing gestures
  const [activeGesture, setActiveGesture] = useState<{
    type: 'move' | 'resize';
    sigId: string;
    initialX: number;
    initialY: number;
    initialW: number;
    initialH: number;
    initialPointerX: number;
    initialPointerY: number;
    pageWidth: number;
    pageHeight: number;
    uiScale: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigImageInputRef = useRef<HTMLInputElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  // Drawing refs
  const isDrawingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);

  const createUrl = (file: File | Blob) => {
    const url = URL.createObjectURL(file);
    createdUrlsRef.current.add(url);
    return url;
  };

  const revokeUrl = (url: string) => {
    URL.revokeObjectURL(url);
    createdUrlsRef.current.delete(url);
  };

  // Load Google cursive fonts dynamically
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Alex+Brush&family=Dancing+Script:wght@700&family=Great+Vibes&family=Sacramento&display=swap';
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  // Window gesture binding
  useEffect(() => {
    if (!activeGesture) return;

    const handlePointerMove = (e: PointerEvent) => {
      const { type, sigId, initialX, initialY, initialW, initialH, initialPointerX, initialPointerY, pageWidth, pageHeight, uiScale } = activeGesture;

      const dx = e.clientX - initialPointerX;
      const dy = e.clientY - initialPointerY;

      const pointDx = dx / uiScale;
      const pointDy = dy / uiScale;

      if (type === 'move') {
        const newX = Math.max(0, Math.min(pageWidth - initialW, initialX + pointDx));
        const newY = Math.max(0, Math.min(pageHeight - initialH, initialY + pointDy));
        setPlacedSignatures(prev => prev.map(s => s.id === sigId ? { ...s, x: newX, y: newY } : s));
      } else if (type === 'resize') {
        const ratio = initialW / initialH;
        const newW = Math.max(35, Math.min(pageWidth - initialX, initialW + pointDx));
        const newH = newW / ratio;

        if (initialY + newH <= pageHeight) {
          setPlacedSignatures(prev => prev.map(s => s.id === sigId ? { ...s, width: newW, height: newH } : s));
        }
      }
    };

    const handlePointerUp = () => {
      setActiveGesture(null);
    };

    window.addEventListener('pointermove', handleMoveWrapper);
    window.addEventListener('pointerup', handleUpWrapper);

    function handleMoveWrapper(e: PointerEvent) { handlePointerMove(e); }
    function handleUpWrapper() { handlePointerUp(); }

    return () => {
      window.removeEventListener('pointermove', handleMoveWrapper);
      window.removeEventListener('pointerup', handleUpWrapper);
    };
  }, [activeGesture]);

  // Clean up Object URLs on unmount
  useEffect(() => {
    return () => {
      createdUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
      createdUrlsRef.current.clear();
    };
  }, []);

  const handleFile = async (incomingFile: File) => {
    if (incomingFile.type !== 'application/pdf' && !incomingFile.name.toLowerCase().endsWith('.pdf')) {
      addToast('error', 'Invalid File Type', 'Please upload a PDF document only.');
      return;
    }

    setFile(incomingFile);
    setStatus('loading');
    setLoadingProgress(10);
    setErrorMsg(null);
    setPlacedSignatures([]);
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }

    try {
      const arrayBuffer = await incomingFile.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
      const pdfDoc = await loadingTask.promise;
      const count = pdfDoc.numPages;

      const loadedPages: PdfPage[] = [];

      for (let i = 1; i <= count; i++) {
        const page = await pdfDoc.getPage(i);
        const origVp = page.getViewport({ scale: 1.0 });

        // Render at high display resolution (800px width scale)
        const scale = 800 / origVp.width;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d')!;

        await page.render({ canvasContext: ctx, viewport } as any).promise;
        const imgUrl = canvas.toDataURL('image/jpeg', 0.88);

        loadedPages.push({
          pageNum: i,
          width: origVp.width,
          height: origVp.height,
          imgUrl,
        });

        setLoadingProgress(10 + Math.round((i / count) * 90));
      }

      setPages(loadedPages);
      setDownloadName(incomingFile.name.replace(/\.pdf$/i, '_signed.pdf'));
      setStatus('idle');
      addToast('success', 'PDF loaded', `Document containing ${count} pages loaded successfully.`);
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMsg('Could not parse PDF. The file may be password protected or corrupted.');
      addToast('error', 'Parse failed', 'Failed to load PDF document.');
    }
  };

  const clearAll = () => {
    setFile(null);
    setPages([]);
    setPlacedSignatures([]);
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }
    setStatus('idle');
    setErrorMsg(null);
  };

  // Drawing pad handlers
  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ctx = canvas.getContext('2d')!;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = signColor;

    isDrawingRef.current = true;
    lastXRef.current = x;
    lastYRef.current = y;

    canvas.setPointerCapture(e.pointerId);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = e.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ctx = canvas.getContext('2d')!;
    ctx.lineTo(x, y);
    ctx.stroke();

    lastXRef.current = x;
    lastYRef.current = y;
    setCanvasIsDirty(true);
  };

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const clearCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setCanvasIsDirty(false);
    }
  };

  const handleUploadSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setUploadedImgUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(files[0]);
    }
  };

  const handleSaveSignature = async () => {
    let dataUrl = '';

    if (activeTab === 'draw') {
      const canvas = drawCanvasRef.current;
      if (!canvas || !canvasIsDirty) {
        addToast('error', 'Canvas is empty', 'Please draw a signature first.');
        return;
      }
      dataUrl = canvas.toDataURL('image/png');
    } else if (activeTab === 'type') {
      if (!typedName.trim()) {
        addToast('error', 'Name is required', 'Please enter your name.');
        return;
      }
      dataUrl = renderTypedSignatureToPng(typedName, selectedFont, signColor);
    } else if (activeTab === 'upload') {
      if (!uploadedImgUrl) {
        addToast('error', 'No image uploaded', 'Please select a signature image file.');
        return;
      }
      if (removeBg) {
        try {
          dataUrl = await makeWhiteTransparent(uploadedImgUrl);
        } catch {
          dataUrl = uploadedImgUrl;
        }
      } else {
        dataUrl = uploadedImgUrl;
      }
    }

    const newSig: SignatureItem = {
      id: Math.random().toString(36).slice(2),
      dataUrl,
      type: activeTab,
    };

    setSignatures(prev => [...prev, newSig]);
    setIsModalOpen(false);

    // Reset modals
    setTypedName('');
    setUploadedImgUrl(null);
    setCanvasIsDirty(false);
  };

  const placeSignature = async (sig: SignatureItem, pageNum: number) => {
    const page = pages[pageNum - 1];
    if (!page) return;

    const dims = await getSigDimensions(sig.dataUrl);
    const ratio = dims.width / dims.height;

    // Default sizing
    const width = 140;
    const height = 140 / ratio;

    // Center coordinates
    const x = (page.width - width) / 2;
    const y = (page.height - height) / 2;

    const newPlaced: PlacedSignature = {
      id: Math.random().toString(36).slice(2),
      signatureId: sig.id,
      dataUrl: sig.dataUrl,
      pageNum,
      x,
      y,
      width,
      height,
    };

    setPlacedSignatures(prev => [...prev, newPlaced]);
    addToast('success', 'Signature placed', `Placed onto Page ${pageNum}. Drag and resize to align.`);
  };

  const removePlaced = (id: string) => {
    setPlacedSignatures(prev => prev.filter(s => s.id !== id));
    if (downloadUrl) {
      revokeUrl(downloadUrl);
      setDownloadUrl(null);
    }
  };

  const handleSignPdf = async () => {
    if (!file || pages.length === 0) return;
    if (placedSignatures.length === 0) {
      addToast('error', 'No signatures placed', 'Please place at least one signature on the document first.');
      return;
    }

    setStatus('signing');
    setErrorMsg(null);

    try {
      const fileBytes = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(new Uint8Array(fileBytes), { ignoreEncryption: true });

      for (const sig of placedSignatures) {
        const page = pdfDoc.getPage(sig.pageNum - 1);
        const { height } = page.getSize();

        // Convert base64 dataUrl to bytes
        const base64Data = sig.dataUrl.split(',')[1];
        const rawBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        const embeddedPng = await pdfDoc.embedPng(rawBytes);

        // Map UI top-left to PDF bottom-left
        const pdfY = height - sig.y - sig.height;

        page.drawImage(embeddedPng, {
          x: sig.x,
          y: pdfY,
          width: sig.width,
          height: sig.height,
        });
      }

      // Flatten interactive fields if any to secure signing overlays
      try {
        pdfDoc.getForm().flatten();
      } catch {
        // Safe to ignore if document has no fields
      }

      const signedBytes = await pdfDoc.save();
      const signedBlob = new Blob([signedBytes as any], { type: 'application/pdf' });
      const url = createUrl(signedBlob);
      setDownloadUrl(url);

      // Auto trigger download
      const link = document.createElement('a');
      link.download = downloadName;
      link.href = url;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setStatus('idle');
      addToast('success', 'Document signed successfully', 'Your signed PDF has been generated.');
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      setStatus('error');
      setErrorMsg(msg || 'Failed to compile signed PDF.');
      addToast('error', 'Signing failed', msg || 'Could not compile and sign document.');
    }
  };

  const triggerDownload = () => {
    if (!downloadUrl) return;
    const link = document.createElement('a');
    link.download = downloadName;
    link.href = downloadUrl;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Drag overlays
  const handleMoveStart = (e: React.PointerEvent, sig: PlacedSignature, page: PdfPage, uiScale: number) => {
    e.preventDefault();
    setActiveGesture({
      type: 'move',
      sigId: sig.id,
      initialX: sig.x,
      initialY: sig.y,
      initialW: sig.width,
      initialH: sig.height,
      initialPointerX: e.clientX,
      initialPointerY: e.clientY,
      pageWidth: page.width,
      pageHeight: page.height,
      uiScale,
    });
  };

  const handleResizeStart = (e: React.PointerEvent, sig: PlacedSignature, page: PdfPage, uiScale: number) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveGesture({
      type: 'resize',
      sigId: sig.id,
      initialX: sig.x,
      initialY: sig.y,
      initialW: sig.width,
      initialH: sig.height,
      initialPointerX: e.clientX,
      initialPointerY: e.clientY,
      pageWidth: page.width,
      pageHeight: page.height,
      uiScale,
    });
  };

  return (
    <div className="pdfm-page animate-fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); e.target.value = ''; }}
      />

      {/* ── Dropzone Empty State ── */}
      {status !== 'loading' && pages.length === 0 && (
        <div
          className={`pdfc-center-hero ${draggingZone ? 'pdfc-center-hero-drag' : ''}`}
          onDragOver={e => { e.preventDefault(); setDraggingZone(true); }}
          onDragLeave={() => setDraggingZone(false)}
          onDrop={e => { e.preventDefault(); setDraggingZone(false); if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]); }}
        >
          <h1 className="pdfc-center-title">E-Sign PDF</h1>
          <p className="pdfc-center-subtitle">
            Sign documents client-side. Draw signatures, type cursive, or upload images offline.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} /> Select PDF Document
          </button>
          <p className="pdfc-drop-hint">or drop PDF here</p>
        </div>
      )}

      {/* ── Sequenced Loading State ── */}
      {status === 'loading' && (
        <div className="pdfc-center-hero" style={{ pointerEvents: 'none' }}>
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Rendering PDF Document</h2>
          <div className="pdfc-progress-bar" style={{ width: '280px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${loadingProgress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.2s ease' }} />
          </div>
          <p className="pdfc-drop-hint" style={{ marginTop: 0 }}>Rendering preview canvases… {loadingProgress}%</p>
        </div>
      )}

      {/* ── Active Visual signing workspace ── */}
      {pages.length > 0 && status !== 'loading' && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Scrollable PDF viewer (left) */}
          <div className="pdfm-grid-area" style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 160px)', padding: '1.5rem 1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem', margin: '0 auto', maxWidth: '820px' }}>
              {pages.map((page) => {
                const displayWidth = 720;
                const uiScale = displayWidth / page.width;
                const displayHeight = page.height * uiScale;
                const pageSigs = placedSignatures.filter(s => s.pageNum === page.pageNum);

                return (
                  <div
                    key={page.pageNum}
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: `${displayWidth}px` }}
                  >
                    {/* Page header bar */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <span>Page {page.pageNum} of {pages.length}</span>
                      {signatures.length > 0 ? (
                        <button
                          onClick={() => placeSignature(signatures[0], page.pageNum)}
                          style={{
                            background: 'rgba(225,29,72,0.1)',
                            border: '1px solid rgba(225,29,72,0.25)',
                            borderRadius: '4px',
                            color: '#E11D48',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '0.2rem 0.6rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                        >
                          <Plus size={10} /> Place Signature
                        </button>
                      ) : (
                        <button
                          onClick={() => setIsModalOpen(true)}
                          style={{
                            background: 'rgba(225,29,72,0.08)',
                            border: '1px solid rgba(225,29,72,0.2)',
                            borderRadius: '4px',
                            color: '#E11D48',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '0.2rem 0.6rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                          }}
                        >
                          <Plus size={10} /> Create Signature
                        </button>
                      )}
                    </div>

                    {/* Rendered canvas sheet container */}
                    <div
                      style={{
                        position: 'relative',
                        width: `${displayWidth}px`,
                        height: `${displayHeight}px`,
                        background: '#ffffff',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), 0 2px 6px rgba(0, 0, 0, 0.2)',
                        borderRadius: '4px',
                        overflow: 'hidden',
                      }}
                    >
                      <img src={page.imgUrl} alt={`Page ${page.pageNum}`} style={{ width: '100%', height: '100%', display: 'block' }} />

                      {/* Signature overlay layer */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          pointerEvents: 'none',
                        }}
                      >
                        {pageSigs.map((sig) => (
                          <div
                            key={sig.id}
                            style={{
                              position: 'absolute',
                              left: `${sig.x * uiScale}px`,
                              top: `${sig.y * uiScale}px`,
                              width: `${sig.width * uiScale}px`,
                              height: `${sig.height * uiScale}px`,
                              border: '2px dashed #E11D48',
                              background: 'rgba(225, 29, 72, 0.05)',
                              cursor: 'move',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              pointerEvents: 'auto',
                              touchAction: 'none',
                              boxSizing: 'border-box',
                            }}
                            onPointerDown={e => handleMoveStart(e, sig, page, uiScale)}
                          >
                            <img src={sig.dataUrl} alt="Signature Placement" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />

                            {/* Remove button */}
                            <button
                              onClick={(e) => { e.stopPropagation(); removePlaced(sig.id); }}
                              style={{
                                position: 'absolute',
                                top: '-10px',
                                right: '-10px',
                                width: '20px',
                                height: '20px',
                                borderRadius: '50%',
                                background: '#EF4444',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: 'none',
                                cursor: 'pointer',
                                zIndex: 10,
                                boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                              }}
                              title="Delete"
                            >
                              <X size={10} />
                            </button>

                            {/* Resize handle */}
                            <div
                              style={{
                                position: 'absolute',
                                bottom: '-4px',
                                right: '-4px',
                                width: '10px',
                                height: '10px',
                                border: '2px solid #E11D48',
                                background: '#fff',
                                cursor: 'se-resize',
                                zIndex: 10,
                                borderRadius: '2px',
                              }}
                              onPointerDown={e => handleResizeStart(e, sig, page, uiScale)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sticky Options Sidebar (right) */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Digital Signature</h2>

            <div className="pdfm-sidebar-info">
              <Info size={14} className="pdfm-info-icon" />
              <span>Create signature stamps and place them onto the PDF document.</span>
            </div>

            <p className="pdfm-sidebar-count">
              {placedSignatures.length} stamp{placedSignatures.length !== 1 ? 's' : ''} placed
            </p>

            {/* Created signatures list */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem', overflowY: 'auto' }}>
              <label style={{ fontSize: '0.85rem', opacity: 0.85, fontWeight: 500 }}>My Signatures:</label>

              {signatures.length === 0 ? (
                <div
                  onClick={() => setIsModalOpen(true)}
                  onMouseEnter={() => setBoxHover(true)}
                  onMouseLeave={() => setBoxHover(false)}
                  style={{
                    padding: '2rem 1rem',
                    border: boxHover ? '1px dashed #E11D48' : '1px dashed var(--border-medium)',
                    borderRadius: '8px',
                    textAlign: 'center',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    background: boxHover ? 'rgba(225,29,72,0.03)' : 'var(--bg-hover)',
                    transition: 'all 0.15s ease',
                    color: boxHover ? '#E11D48' : 'var(--text-primary)',
                  }}
                  title="Click to add new signature"
                >
                  <Plus size={16} style={{ margin: '0 auto 0.4rem', display: 'block', opacity: 0.8, color: '#E11D48' }} />
                  <span>No signatures created yet.</span>
                  <div style={{ fontSize: '0.68rem', opacity: 0.7, marginTop: '0.25rem', color: boxHover ? '#E11D48' : 'var(--text-muted)' }}>Click here to create one</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {signatures.map((sig) => (
                    <div
                      key={sig.id}
                      onClick={() => placeSignature(sig, 1)}
                      style={{
                        padding: '0.5rem',
                        background: '#ffffff',
                        border: '1px solid var(--border-medium)',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '64px',
                        position: 'relative',
                        transition: 'all 0.15s ease',
                      }}
                      className="esign-palette-item"
                    >
                      <img src={sig.dataUrl} alt="Signature stamp" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                      <div
                        style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          display: 'flex',
                          gap: '2px',
                        }}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSignatures(prev => prev.filter(s => s.id !== sig.id));
                            setPlacedSignatures(prev => prev.filter(p => p.signatureId !== sig.id));
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#EF4444',
                            opacity: 0.6,
                            cursor: 'pointer',
                            padding: '2px',
                          }}
                          title="Remove signature stamp"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() => setIsModalOpen(true)}
                className="pdfm-sidebar-add"
                style={{ marginTop: '0.25rem' }}
              >
                <Plus size={14} /> Add New Signature
              </button>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div className="pdfm-sidebar-btns" style={{ marginBottom: '0.5rem' }}>
                <button className="pdfm-sidebar-clear" onClick={clearAll} disabled={status === 'signing'}>
                  <X size={13} /> Clear PDF
                </button>
              </div>

              {downloadUrl && (
                <button
                  className="pdfc-dl-all-btn animate-fade-in"
                  onClick={triggerDownload}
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
                    marginBottom: '0.5rem',
                  }}
                >
                  <Download size={16} /> Download Signed PDF
                </button>
              )}

              <button
                className="pdfm-merge-btn"
                onClick={handleSignPdf}
                disabled={status === 'signing' || placedSignatures.length === 0}
                style={{
                  width: '100%',
                  margin: 0,
                  padding: '0.75rem',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'linear-gradient(135deg, #E11D48, #BE123C)',
                  boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)',
                }}
              >
                {status === 'signing' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span className="pdfc-spinner" />
                    <span>Signing PDF…</span>
                  </div>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>Sign PDF Document</span>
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

      {/* ── Creation Modal Backdrop ── */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
            boxSizing: 'border-box',
          }}
          className="animate-fade-in"
        >
          {/* Modal Box */}
          <div
            style={{
              width: '100%',
              maxWidth: '650px',
              background: '#FFFFFF',
              border: '1px solid rgba(0,0,0,0.1)',
              borderRadius: '12px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#1F2937' }}>Create Signature</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#4B5563', opacity: 0.7, cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Navigation tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid rgba(0,0,0,0.08)', background: '#F3F4F6' }}>
              <button
                onClick={() => setActiveTab('draw')}
                style={{
                  flex: 1,
                  padding: '1rem',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: activeTab === 'draw' ? '2px solid #E11D48' : '2px solid transparent',
                  color: activeTab === 'draw' ? '#111827' : 'rgba(0,0,0,0.45)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <PenTool size={15} /> Draw
              </button>
              <button
                onClick={() => setActiveTab('type')}
                style={{
                  flex: 1,
                  padding: '1rem',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: activeTab === 'type' ? '2px solid #E11D48' : '2px solid transparent',
                  color: activeTab === 'type' ? '#111827' : 'rgba(0,0,0,0.45)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <Type size={15} /> Type
              </button>
              <button
                onClick={() => setActiveTab('upload')}
                style={{
                  flex: 1,
                  padding: '1rem',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: activeTab === 'upload' ? '2px solid #E11D48' : '2px solid transparent',
                  color: activeTab === 'upload' ? '#111827' : 'rgba(0,0,0,0.45)',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <FileImage size={15} /> Upload
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Color picker circle row (only for draw and type) */}
              {(activeTab === 'draw' || activeTab === 'type') && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.85rem', color: '#374151', fontWeight: 500 }}>Pen Ink Color:</span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {[
                      { hex: '#000000', name: 'Black' },
                      { hex: '#0B57D0', name: 'Blue' },
                      { hex: '#D93025', name: 'Red' },
                    ].map(col => (
                      <button
                        key={col.hex}
                        onClick={() => {
                          setSignColor(col.hex);
                        }}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: col.hex,
                          border: signColor === col.hex ? '2px solid #E11D48' : '2px solid rgba(0,0,0,0.12)',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                          cursor: 'pointer',
                          position: 'relative',
                        }}
                        title={col.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Tab Content: DRAW */}
              {activeTab === 'draw' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', color: '#4B5563' }}>Use your cursor, trackpad, or screen to sign:</span>
                    <button
                      onClick={clearCanvas}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#E11D48',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: '0.2rem 0.5rem',
                      }}
                    >
                      Clear Pad
                    </button>
                  </div>

                  <div
                    style={{
                      background: '#ffffff',
                      borderRadius: '8px',
                      border: '1px solid rgba(0,0,0,0.12)',
                      overflow: 'hidden',
                      height: '200px',
                      display: 'flex',
                    }}
                  >
                    <canvas
                      ref={drawCanvasRef}
                      width={600}
                      height={200}
                      style={{ width: '100%', height: '100%', touchAction: 'none', background: '#ffffff', cursor: 'crosshair' }}
                      onPointerDown={startDrawing}
                      onPointerMove={draw}
                      onPointerUp={stopDrawing}
                      onPointerLeave={stopDrawing}
                    />
                  </div>
                </div>
              )}

              {/* Tab Content: TYPE */}
              {activeTab === 'type' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.4rem', color: '#374151', fontWeight: 500 }}>Type your name:</label>
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={typedName}
                      onChange={e => setTypedName(e.target.value)}
                      maxLength={32}
                      style={{
                        width: '100%',
                        background: '#FFFFFF',
                        border: '1px solid rgba(0,0,0,0.2)',
                        borderRadius: '6px',
                        padding: '0.6rem 0.75rem',
                        color: '#111827',
                        fontSize: '0.95rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  {/* Fonts selector grid */}
                  <div>
                    <label style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.6rem', color: '#374151', fontWeight: 500 }}>Choose a cursive calligraphy font:</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      {CURSIVE_FONTS.map(f => (
                        <div
                          key={f.id}
                          onClick={() => setSelectedFont(f.id)}
                          style={{
                            padding: '1.25rem 0.75rem',
                            background: selectedFont === f.id ? 'rgba(225,29,72,0.05)' : '#F9FAFB',
                            border: selectedFont === f.id ? '2px solid #E11D48' : '1px solid rgba(0,0,0,0.08)',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div
                            style={{
                              fontFamily: `"${f.id}", cursive`,
                              fontSize: '1.8rem',
                              color: signColor,
                              marginBottom: '0.3rem',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              padding: '0 0.5rem',
                            }}
                          >
                            {typedName.trim() || 'Signature'}
                          </div>
                          <span style={{ fontSize: '0.68rem', color: '#4B5563' }}>{f.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab Content: UPLOAD */}
              {activeTab === 'upload' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <input
                    ref={sigImageInputRef}
                    type="file"
                    accept="image/png, image/jpeg"
                    style={{ display: 'none' }}
                    onChange={handleUploadSignature}
                  />

                  {/* Image upload area */}
                  {!uploadedImgUrl ? (
                    <div
                      onClick={() => sigImageInputRef.current?.click()}
                      style={{
                        height: '160px',
                        border: '2px dashed rgba(0,0,0,0.15)',
                        borderRadius: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        background: '#F9FAFB',
                      }}
                      className="esign-upload-zone"
                    >
                      <Upload size={24} style={{ color: '#4B5563', opacity: 0.7 }} />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>Select signature image</span>
                      <span style={{ fontSize: '0.72rem', color: '#4B5563' }}>Accepts PNG or JPG formats</span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div
                        style={{
                          height: '160px',
                          background: '#F9FAFB',
                          border: '1px solid rgba(0,0,0,0.08)',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '1rem',
                          position: 'relative',
                        }}
                      >
                        <img src={uploadedImgUrl} alt="Signature Upload Preview" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                        <button
                          onClick={() => setUploadedImgUrl(null)}
                          style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'rgba(0,0,0,0.6)',
                            border: 'none',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>

                      {/* BG Remove filter checkbox */}
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', color: '#374151' }}>
                        <input
                          type="checkbox"
                          checked={removeBg}
                          onChange={e => setRemoveBg(e.target.checked)}
                          style={{ accentColor: '#E11D48' }}
                        />
                        <span>Automatically remove white background (make transparent)</span>
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1rem 1.25rem', borderTop: '1px solid rgba(0,0,0,0.08)', background: '#F3F4F6' }}>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: '1px solid rgba(0,0,0,0.15)',
                  color: '#374151',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSignature}
                style={{
                  padding: '0.5rem 1.25rem',
                  borderRadius: '6px',
                  background: '#E11D48',
                  border: 'none',
                  color: '#fff',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(225, 29, 72, 0.2)',
                }}
              >
                Create Signature
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Frequently Asked Questions ── */}
      <ESignPdfFaq />

      {/* ── Navigation back row ── */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
