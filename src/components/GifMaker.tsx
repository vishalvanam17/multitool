import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Upload, Download, Trash2, X, ImagePlus, Play, RefreshCw, ChevronUp, ChevronDown, Film, UploadCloud, Zap, Lock } from 'lucide-react';
import { encodeGif } from '../utils/gifEncoder';
import type { GifFrameInput } from '../utils/gifEncoder';
import { GifMakerFaq } from './GifMakerFaq';
import { GifMakerIllustration } from './ToolIllustration';

interface GifMakerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface FrameItem {
  id: string;
  file: File;
  previewUrl: string;
  img: HTMLImageElement | null;
  loaded: boolean;
}

const DELAY_PRESETS = [
  { label: '20 fps', ms: 50 },
  { label: '10 fps', ms: 100 },
  { label: '5 fps',  ms: 200 },
  { label: '2 fps',  ms: 500 },
  { label: '1 fps',  ms: 1000 },
];

const SIZE_PRESETS = [
  { label: '240px', val: 240 },
  { label: '320px', val: 320 },
  { label: '480px', val: 480 },
  { label: '640px', val: 640 },
  { label: 'Original', val: 0 },
];

// ── Transition types ─────────────────────────────────────────────────────

type TransitionType =
  | 'none' | 'crossfade'
  | 'slide-l' | 'slide-r' | 'slide-u' | 'slide-d'
  | 'zoom-in' | 'zoom-out'
  | 'wipe-l'  | 'wipe-r'  | 'wipe-u'  | 'wipe-d'
  | 'dissolve' | 'blinds-h' | 'blinds-v'
  | 'flip-h'   | 'flip-v'
  | 'rotate-cw' | 'iris' | 'checkerboard';

const TRANSITIONS: { id: TransitionType; icon: string; label: string }[] = [
  { id: 'none',        icon: '—',  label: 'Cut'       },
  { id: 'crossfade',   icon: '◎',  label: 'Crossfade' },
  { id: 'slide-l',     icon: '◀',  label: '← Slide'   },
  { id: 'slide-r',     icon: '▶',  label: 'Slide →'   },
  { id: 'slide-u',     icon: '▲',  label: '↑ Slide'   },
  { id: 'slide-d',     icon: '▼',  label: 'Slide ↓'   },
  { id: 'zoom-in',     icon: '⊕',  label: 'Zoom In'   },
  { id: 'zoom-out',    icon: '⊖',  label: 'Zoom Out'  },
  { id: 'wipe-l',      icon: '◧',  label: '← Wipe'    },
  { id: 'wipe-r',      icon: '◨',  label: 'Wipe →'    },
  { id: 'wipe-u',      icon: '⬓',  label: '↑ Wipe'    },
  { id: 'wipe-d',      icon: '⬒',  label: 'Wipe ↓'    },
  { id: 'dissolve',    icon: '▦',  label: 'Dissolve'  },
  { id: 'blinds-h',    icon: '≡',  label: 'Blinds H'  },
  { id: 'blinds-v',    icon: '⦀',  label: 'Blinds V'  },
  { id: 'flip-h',      icon: '↔',  label: 'Flip H'    },
  { id: 'flip-v',      icon: '↕',  label: 'Flip V'    },
  { id: 'rotate-cw',   icon: '↻',  label: 'Rotate'    },
  { id: 'iris',        icon: '◉',  label: 'Iris'      },
  { id: 'checkerboard',icon: '▪',  label: 'Checker'   },
];

function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function renderTransition(
  ctx: CanvasRenderingContext2D,
  a: HTMLImageElement, b: HTMLImageElement,
  t: number, type: TransitionType, w: number, h: number,
): void {
  const e = ease(t);
  ctx.clearRect(0, 0, w, h);

  switch (type) {
    case 'crossfade':
      ctx.drawImage(a, 0, 0, w, h);
      ctx.globalAlpha = e;
      ctx.drawImage(b, 0, 0, w, h);
      ctx.globalAlpha = 1;
      break;

    case 'slide-l':
      ctx.drawImage(a, -e * w, 0, w, h);
      ctx.drawImage(b, (1 - e) * w, 0, w, h);
      break;

    case 'slide-r':
      ctx.drawImage(a, e * w, 0, w, h);
      ctx.drawImage(b, (e - 1) * w, 0, w, h);
      break;

    case 'slide-u':
      ctx.drawImage(a, 0, -e * h, w, h);
      ctx.drawImage(b, 0, (1 - e) * h, w, h);
      break;

    case 'slide-d':
      ctx.drawImage(a, 0, e * h, w, h);
      ctx.drawImage(b, 0, (e - 1) * h, w, h);
      break;

    case 'zoom-in':
      ctx.drawImage(a, 0, 0, w, h);
      if (e > 0) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(e, e);
        ctx.translate(-w / 2, -h / 2);
        ctx.drawImage(b, 0, 0, w, h);
        ctx.restore();
      }
      break;

    case 'zoom-out':
      ctx.drawImage(b, 0, 0, w, h);
      if (e < 1) {
        const s = 1 - e;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(s, s);
        ctx.translate(-w / 2, -h / 2);
        ctx.drawImage(a, 0, 0, w, h);
        ctx.restore();
      }
      break;

    case 'wipe-l':
      ctx.drawImage(a, 0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, e * w, h); ctx.clip();
      ctx.drawImage(b, 0, 0, w, h); ctx.restore();
      break;

    case 'wipe-r':
      ctx.drawImage(a, 0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect((1 - e) * w, 0, e * w, h); ctx.clip();
      ctx.drawImage(b, 0, 0, w, h); ctx.restore();
      break;

    case 'wipe-u':
      ctx.drawImage(a, 0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, e * h); ctx.clip();
      ctx.drawImage(b, 0, 0, w, h); ctx.restore();
      break;

    case 'wipe-d':
      ctx.drawImage(a, 0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect(0, (1 - e) * h, w, e * h); ctx.clip();
      ctx.drawImage(b, 0, 0, w, h); ctx.restore();
      break;

    case 'dissolve': {
      ctx.drawImage(a, 0, 0, w, h);
      const bsz = Math.max(3, Math.floor(Math.min(w, h) / 24));
      for (let bx = 0; bx < w; bx += bsz) {
        for (let by = 0; by < h; by += bsz) {
          const n = Math.sin(bx * 127.1 + by * 311.7) * 43758.5453;
          if (n - Math.floor(n) < e) ctx.drawImage(b, bx, by, bsz, bsz, bx, by, bsz, bsz);
        }
      }
      break;
    }

    case 'blinds-h': {
      ctx.drawImage(a, 0, 0, w, h);
      const sh = h / 8;
      for (let i = 0; i < 8; i++) {
        const rh = sh * e;
        if (rh <= 0) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(0, i * sh, w, rh); ctx.clip();
        ctx.drawImage(b, 0, 0, w, h); ctx.restore();
      }
      break;
    }

    case 'blinds-v': {
      ctx.drawImage(a, 0, 0, w, h);
      const sw = w / 8;
      for (let i = 0; i < 8; i++) {
        const rw = sw * e;
        if (rw <= 0) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(i * sw, 0, rw, h); ctx.clip();
        ctx.drawImage(b, 0, 0, w, h); ctx.restore();
      }
      break;
    }

    case 'flip-h': {
      const sx = Math.abs(1 - 2 * e);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(Math.max(0.001, sx), 1);
      ctx.translate(-w / 2, -h / 2);
      ctx.drawImage(e < 0.5 ? a : b, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'flip-v': {
      const sy = Math.abs(1 - 2 * e);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(1, Math.max(0.001, sy));
      ctx.translate(-w / 2, -h / 2);
      ctx.drawImage(e < 0.5 ? a : b, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'rotate-cw': {
      const angle = e * Math.PI / 2;
      const scale = 1 + 0.3 * Math.sin(Math.PI * e);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      ctx.translate(-w / 2, -h / 2);
      ctx.globalAlpha = 1 - e;
      ctx.drawImage(a, 0, 0, w, h);
      ctx.globalAlpha = e;
      ctx.drawImage(b, 0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.restore();
      break;
    }

    case 'iris': {
      ctx.drawImage(a, 0, 0, w, h);
      const maxR = Math.sqrt(w * w + h * h) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, maxR * e, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(b, 0, 0, w, h);
      ctx.restore();
      break;
    }

    case 'checkerboard': {
      ctx.drawImage(a, 0, 0, w, h);
      const csz = Math.max(8, Math.floor(Math.min(w, h) / 10));
      for (let cx = 0; cx < w; cx += csz) {
        for (let cy = 0; cy < h; cy += csz) {
          const odd = (Math.floor(cx / csz) + Math.floor(cy / csz)) % 2 === 0;
          const threshold = odd ? e : Math.max(0, e - 0.5) * 2;
          if (threshold > 0) {
            const revW = Math.min(csz, csz * threshold * 2);
            if (revW > 0) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(cx, cy, revW, csz);
              ctx.clip();
              ctx.drawImage(b, 0, 0, w, h);
              ctx.restore();
            }
          }
        }
      }
      break;
    }

    default:
      ctx.drawImage(b, 0, 0, w, h);
  }
}

function formatBytes(n: number) {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1048576).toFixed(2) + ' MB';
}

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = url;
  });
}

export const GifMaker: React.FC<GifMakerProps> = ({ addToast }) => {
  const [frames, setFrames] = useState<FrameItem[]>([]);
  const [delay, setDelay] = useState(100);       // ms
  const [maxWidth, setMaxWidth] = useState(480);  // 0 = original
  const [loopForever, setLoopForever] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [gifUrl, setGifUrl] = useState<string | null>(null);
  const [transition, setTransition] = useState<TransitionType>('none');
  const [transitionSteps, setTransitionSteps] = useState(8);
  const [maxColors, setMaxColors] = useState(256);
  const [isExportingVideo, setIsExportingVideo] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // ── Load images ───────────────────────────────────────────────────────

  const addFiles = useCallback(async (files: File[]) => {
    const imgs = files.filter(f => f.type.startsWith('image/'));
    if (imgs.length < files.length) addToast('info', 'Non-images skipped', 'Only image files are accepted.');
    if (!imgs.length) return;

    const newFrames: FrameItem[] = imgs.map(file => ({
      id: Math.random().toString(36).slice(2),
      file,
      previewUrl: URL.createObjectURL(file),
      img: null,
      loaded: false,
    }));

    setFrames(prev => [...prev, ...newFrames]);

    // Load each img element and update state
    for (const frame of newFrames) {
      loadImg(frame.previewUrl).then(img => {
        setFrames(prev => prev.map(f =>
          f.id === frame.id ? { ...f, img, loaded: true } : f
        ));
      }).catch(() => {
        setFrames(prev => prev.map(f =>
          f.id === frame.id ? { ...f, loaded: true } : f
        ));
      });
    }
    // Reset any previous GIF when frames change
    setGifBlob(null);
    if (gifUrl) { URL.revokeObjectURL(gifUrl); setGifUrl(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addToast]);

  // ── Canvas preview animation (RAF-based, shows transitions) ─────────────

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const loaded = frames.filter(f => f.img);
    if (!loaded.length) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const first = loaded[0].img!;
    let outW = first.naturalWidth, outH = first.naturalHeight;
    if (maxWidth > 0 && outW > maxWidth) {
      outH = Math.round(outH * (maxWidth / outW));
      outW = maxWidth;
    }
    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d')!;

    if (loaded.length === 1) {
      ctx.drawImage(loaded[0].img!, 0, 0, outW, outH);
      return;
    }

    const n = loaded.length;
    const holdMs = delay;
    const transMs = transition !== 'none' ? Math.max(150, Math.min(600, delay)) : 0;
    const segMs = holdMs + transMs;

    let startTime: number | null = null;
    let rafId: number;

    const draw = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = (now - startTime) % (n * segMs);
      const segIdx = Math.floor(elapsed / segMs);
      const segPos = elapsed % segMs;

      const curr = loaded[segIdx % n];
      const next = loaded[(segIdx + 1) % n];

      if (transMs === 0 || segPos < holdMs) {
        ctx.clearRect(0, 0, outW, outH);
        ctx.drawImage(curr.img!, 0, 0, outW, outH);
      } else {
        const t = (segPos - holdMs) / transMs;
        renderTransition(ctx, curr.img!, next.img!, t, transition, outW, outH);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [frames, delay, maxWidth, transition]);

  // ── File input / drag-and-drop ────────────────────────────────────────

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, [addFiles]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) { addFiles(Array.from(e.target.files)); e.target.value = ''; }
  };

  // ── Frame management ──────────────────────────────────────────────────

  const removeFrame = (id: string) => {
    setFrames(prev => {
      const item = prev.find(f => f.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter(f => f.id !== id);
    });
    setGifBlob(null);
    if (gifUrl) { URL.revokeObjectURL(gifUrl); setGifUrl(null); }
  };

  const clearAll = () => {
    frames.forEach(f => URL.revokeObjectURL(f.previewUrl));
    setFrames([]);
    setGifBlob(null);
    if (gifUrl) { URL.revokeObjectURL(gifUrl); setGifUrl(null); }
  };

  const moveFrame = (id: string, dir: -1 | 1) => {
    setFrames(prev => {
      const idx = prev.findIndex(f => f.id === id);
      if (idx < 0) return prev;
      const next = idx + dir;
      if (next < 0 || next >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[next]] = [arr[next], arr[idx]];
      return arr;
    });
  };

  // Drag-reorder
  const onFrameDragStart = (e: React.DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const onFrameDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverId(id);
  };
  const onFrameDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) { setDragId(null); setDragOverId(null); return; }
    setFrames(prev => {
      const arr = [...prev];
      const fi = arr.findIndex(f => f.id === dragId);
      const ti = arr.findIndex(f => f.id === targetId);
      const [item] = arr.splice(fi, 1);
      arr.splice(ti, 0, item);
      return arr;
    });
    setDragId(null);
    setDragOverId(null);
  };
  const onFrameDragEnd = () => { setDragId(null); setDragOverId(null); };

  // ── Generate GIF ──────────────────────────────────────────────────────

  const generate = async () => {
    const ready = frames.filter(f => f.img);
    if (!ready.length) { addToast('error', 'No images', 'Add at least one image first.'); return; }

    setIsGenerating(true);
    if (gifUrl) { URL.revokeObjectURL(gifUrl); setGifUrl(null); setGifBlob(null); }

    try {
      const offscreen = document.createElement('canvas');
      const ctx = offscreen.getContext('2d')!;
      const first = ready[0].img!;
      let outW = first.naturalWidth, outH = first.naturalHeight;
      if (maxWidth > 0 && outW > maxWidth) {
        outH = Math.round(outH * (maxWidth / outW));
        outW = maxWidth;
      }
      offscreen.width = outW;
      offscreen.height = outH;

      const delayCentiseconds = Math.max(2, Math.round(delay / 10));
      const transDelay = Math.max(2, Math.round(delayCentiseconds / (transitionSteps + 1)));
      const gifFrames: GifFrameInput[] = [];

      for (let i = 0; i < ready.length; i++) {
        // Key frame
        ctx.clearRect(0, 0, outW, outH);
        ctx.drawImage(ready[i].img!, 0, 0, outW, outH);
        gifFrames.push({ imageData: ctx.getImageData(0, 0, outW, outH), delay: delayCentiseconds });
        await new Promise(r => setTimeout(r, 0));

        // Transition to next frame (or back to first when looping)
        if (transition !== 'none') {
          const hasNext = i + 1 < ready.length;
          const nextImg = hasNext
            ? ready[i + 1].img!
            : (loopForever && ready.length > 1 ? ready[0].img! : null);
          if (nextImg) {
            for (let step = 1; step <= transitionSteps; step++) {
              renderTransition(ctx, ready[i].img!, nextImg, step / (transitionSteps + 1), transition, outW, outH);
              gifFrames.push({ imageData: ctx.getImageData(0, 0, outW, outH), delay: transDelay });
            }
            await new Promise(r => setTimeout(r, 0));
          }
        }
      }

      const bytes = encodeGif(gifFrames, loopForever ? 0 : 1, maxColors);
      const blob = new Blob([bytes as any], { type: 'image/gif' });
      const url = URL.createObjectURL(blob);
      setGifBlob(blob);
      setGifUrl(url);
      addToast('success', 'GIF ready!', `${formatBytes(blob.size)} · ${gifFrames.length} frame${gifFrames.length !== 1 ? 's' : ''} · ${outW}×${outH}px`);
    } catch (err) {
      addToast('error', 'Generation failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsGenerating(false);
    }
  };

  const download = () => {
    if (!gifUrl || !gifBlob) return;
    const a = document.createElement('a');
    a.href = gifUrl;
    a.download = `animation_${Date.now()}.gif`;
    a.click();
  };

  const downloadVideo = useCallback(async () => {
    const loaded = frames.filter(f => f.img);
    if (!loaded.length) { addToast('error', 'No frames', 'Add images first.'); return; }

    setIsExportingVideo(true);
    try {
      const offscreen = document.createElement('canvas');
      const ctx = offscreen.getContext('2d')!;
      const first = loaded[0].img!;
      let outW = first.naturalWidth, outH = first.naturalHeight;
      if (maxWidth > 0 && outW > maxWidth) {
        outH = Math.round(outH * (maxWidth / outW));
        outW = maxWidth;
      }
      offscreen.width = outW;
      offscreen.height = outH;

      const stream = (offscreen as any).captureStream(30) as MediaStream;
      const mimeType = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
      const ext = mimeType === 'video/mp4' ? 'mp4' : 'webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };

      const holdMs = delay;
      const transMs = transition !== 'none' ? Math.max(150, Math.min(600, delay)) : 0;
      const segMs = holdMs + transMs;
      const totalMs = loaded.length * segMs;

      recorder.start();

      await new Promise<void>(resolve => {
        let startTime: number | null = null;
        let rafId: number;

        const draw = (now: number) => {
          if (startTime === null) startTime = now;
          const elapsed = now - startTime;

          if (elapsed >= totalMs) {
            ctx.clearRect(0, 0, outW, outH);
            ctx.drawImage(loaded[loaded.length - 1].img!, 0, 0, outW, outH);
            cancelAnimationFrame(rafId);
            recorder.stop();
            resolve();
            return;
          }

          const segIdx = Math.floor(elapsed / segMs);
          const segPos = elapsed % segMs;
          const curr = loaded[segIdx % loaded.length];
          const next = loaded[(segIdx + 1) % loaded.length];

          if (transMs === 0 || segPos < holdMs) {
            ctx.clearRect(0, 0, outW, outH);
            ctx.drawImage(curr.img!, 0, 0, outW, outH);
          } else {
            const t = (segPos - holdMs) / transMs;
            renderTransition(ctx, curr.img!, next.img!, t, transition, outW, outH);
          }

          rafId = requestAnimationFrame(draw);
        };

        rafId = requestAnimationFrame(draw);
      });

      await new Promise<void>(resolve => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `animation_${Date.now()}.${ext}`;
          a.click();
          URL.revokeObjectURL(url);
          addToast('success', 'Video exported!', `${formatBytes(blob.size)} · ${ext.toUpperCase()}`);
          resolve();
        };
      });
    } catch (err) {
      addToast('error', 'Export failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsExportingVideo(false);
    }
  }, [frames, delay, maxWidth, transition, addToast]);

  const loadedCount = frames.filter(f => f.loaded).length;

  if (frames.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="tool-split-hero">
          <div className="tool-hero-left">
            <span className="tool-hero-eyebrow gif-eyebrow">
              <ImagePlus size={12} /> GIF Maker
            </span>
            <h1 className="tool-hero-h1">
              Animate Your<br />
              <span className="gif-gradient-text">Images.</span>
            </h1>
            <p className="tool-hero-p">
              Drop a sequence of images, set frame delay and transition type, then download a looping animated GIF — 100% in your browser.
            </p>
            <div className="tool-chip-row">
              <span className="tool-chip chip-orange"><Play size={11} /> 19 Transitions</span>
              <span className="tool-chip chip-amber"><Film size={11} /> Custom Frame Delay</span>
              <span className="tool-chip chip-slate"><Lock size={11} /> Browser-Only</span>
            </div>
            <GifMakerIllustration />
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
                  <h2 className="dropzone-title">Drop frames here</h2>
                  <p className="dropzone-desc">or click to browse</p>
                </div>
                <button className="btn" style={{ marginTop: '0.25rem' }} onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                  Select Images
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-limit">· Multiple frames</span>
                </div>
              </div>
            </div>
            <div className="tool-mini-cards">
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-orange"><Play size={16} /></div>
                <div>
                  <div className="tool-mini-title">Smart Transitions</div>
                  <div className="tool-mini-desc">19 transition styles including fade, slide, zoom, wipe, and flip effects.</div>
                </div>
              </div>
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-amber"><Zap size={16} /></div>
                <div>
                  <div className="tool-mini-title">Frame-by-Frame Control</div>
                  <div className="tool-mini-desc">Set delay per-frame or globally, reorder frames, and preview in real time.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <GifMakerFaq />
      </div>
    );
  }

  return (
    <div className="gif-page animate-fade-in">
      <div className="gif-layout">
        {/* ── Sidebar ── */}
        <aside className="gif-sidebar">

          <div className="gif-card">
            <h3 className="gif-card-title">Frame Delay</h3>
            <div className="gif-delay-presets">
              {DELAY_PRESETS.map(p => (
                <button
                  key={p.ms}
                  className={`gif-delay-btn ${delay === p.ms ? 'active' : ''}`}
                  onClick={() => setDelay(p.ms)}
                >
                  <span className="gif-delay-fps">{p.label}</span>
                  <span className="gif-delay-ms">{p.ms}ms</span>
                </button>
              ))}
            </div>
            <div className="gif-custom-delay">
              <label className="gif-label">Custom (ms)</label>
              <input
                type="number"
                min={20}
                max={10000}
                value={delay}
                onChange={e => setDelay(Math.max(20, Number(e.target.value) || 100))}
                className="gif-input"
              />
            </div>
          </div>

          <div className="gif-card">
            <h3 className="gif-card-title">Max Width</h3>
            <div className="gif-size-pills">
              {SIZE_PRESETS.map(p => (
                <button
                  key={p.val}
                  className={`gif-size-pill ${maxWidth === p.val ? 'active' : ''}`}
                  onClick={() => setMaxWidth(p.val)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="gif-hint">Smaller width = smaller file size. Height scales proportionally.</p>
          </div>

          <div className="gif-card">
            <h3 className="gif-card-title">Loop</h3>
            <div className="gif-loop-row">
              <button
                className={`gif-loop-btn ${loopForever ? 'active' : ''}`}
                onClick={() => setLoopForever(true)}
              >
                ∞ Loop forever
              </button>
              <button
                className={`gif-loop-btn ${!loopForever ? 'active' : ''}`}
                onClick={() => setLoopForever(false)}
              >
                Play once
              </button>
            </div>
          </div>

          {/* Transition type */}
          <div className="gif-card">
            <h3 className="gif-card-title">Transition Type</h3>
            <div className="gif-trans-grid">
              {TRANSITIONS.map(tr => (
                <button
                  key={tr.id}
                  className={`gif-trans-btn ${transition === tr.id ? 'active' : ''}`}
                  onClick={() => setTransition(tr.id)}
                  title={tr.label}
                >
                  <span className="gif-trans-icon">{tr.icon}</span>
                  <span className="gif-trans-label">{tr.label}</span>
                </button>
              ))}
            </div>
            {transition !== 'none' && (
              <div className="gif-trans-steps">
                <span className="gif-card-title">Blend Steps</span>
                <div className="gif-size-pills" style={{ marginBottom: '0.35rem' }}>
                  {[4, 6, 8, 12].map(n => (
                    <button
                      key={n}
                      className={`gif-size-pill ${transitionSteps === n ? 'active' : ''}`}
                      onClick={() => setTransitionSteps(n)}
                    >{n}</button>
                  ))}
                </div>
                <p className="gif-hint">More steps = smoother but larger file</p>
              </div>
            )}
          </div>

          {/* Color Palette */}
          <div className="gif-card">
            <h3 className="gif-card-title">Color Palette</h3>
            <div className="gif-size-pills">
              {[256, 128, 64, 32].map(n => (
                <button
                  key={n}
                  className={`gif-size-pill ${maxColors === n ? 'active' : ''}`}
                  onClick={() => setMaxColors(n)}
                >{n}</button>
              ))}
            </div>
            <p className="gif-hint">Fewer colors = smaller file</p>
          </div>

          {/* Generate / Download */}
          <div className="gif-actions-card">
            {gifBlob && (
              <div className="gif-output-info">
                <span className="gif-output-size">{formatBytes(gifBlob.size)}</span>
                <span className="gif-output-label">GIF ready</span>
              </div>
            )}
            <button
              className="gif-generate-btn"
              onClick={generate}
              disabled={isGenerating || frames.length === 0}
            >
              {isGenerating
                ? <><span className="gif-spin" /> Generating…</>
                : <><Play size={14} /> Generate GIF</>}
            </button>
            {gifUrl && (
              <button className="gif-download-btn" onClick={download}>
                <Download size={14} /> Download .gif
              </button>
            )}
            <button
              className="gif-video-btn"
              onClick={downloadVideo}
              disabled={isExportingVideo || frames.length === 0}
            >
              {isExportingVideo
                ? <><span className="gif-spin gif-spin-sm" style={{ borderTopColor: '#7C3AED' }} /> Exporting…</>
                : <><Film size={14} /> Download .mp4</>}
            </button>
          </div>
        </aside>

        {/* ── Main ── */}
        <div className="gif-main">
          {/* Drop zone */}
          <div
            className={`gif-dropzone ${isDragging ? 'dragging' : ''} ${frames.length > 0 ? 'compact' : ''}`}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
          >
            <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFilePick} />
            <Upload size={frames.length > 0 ? 16 : 26} className="gif-dz-icon" />
            <div className="gif-dz-text">
              {frames.length > 0 ? 'Add more frames' : 'Drop images here or click to browse'}
              {frames.length === 0 && <span>Each image becomes one frame · JPG, PNG, WebP, GIF…</span>}
            </div>
          </div>

          {/* Frame count + clear */}
          {frames.length > 0 && (
            <div className="gif-frame-bar">
              <span className="gif-frame-count">
                {frames.length} frame{frames.length !== 1 ? 's' : ''}
                {loadedCount < frames.length && (
                  <span className="gif-loading-badge"> · loading {frames.length - loadedCount}…</span>
                )}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="gif-drag-hint">drag to reorder</span>
                <button className="gif-clear-btn" onClick={clearAll}>
                  <Trash2 size={13} /> Clear all
                </button>
              </div>
            </div>
          )}

          {/* Frame grid */}
          {frames.length > 0 && (
            <div className="gif-frame-grid">
              {frames.map((frame, idx) => (
                <div
                  key={frame.id}
                  className={`gif-frame-card ${dragId === frame.id ? 'dragging' : ''} ${dragOverId === frame.id ? 'drag-over' : ''}`}
                  draggable
                  onDragStart={e => onFrameDragStart(e, frame.id)}
                  onDragOver={e => onFrameDragOver(e, frame.id)}
                  onDrop={e => onFrameDrop(e, frame.id)}
                  onDragEnd={onFrameDragEnd}
                >
                  <div className="gif-frame-num">{idx + 1}</div>
                  <div className="gif-frame-thumb-wrap">
                    <img src={frame.previewUrl} alt={frame.file.name} className="gif-frame-thumb" />
                    {!frame.loaded && <div className="gif-frame-loading"><span className="gif-spin gif-spin-sm" /></div>}
                  </div>
                  <p className="gif-frame-name" title={frame.file.name}>{frame.file.name}</p>
                  <div className="gif-frame-btns">
                    <button
                      className="gif-fb-btn"
                      onClick={() => moveFrame(frame.id, -1)}
                      disabled={idx === 0}
                      title="Move up"
                    >
                      <ChevronUp size={11} />
                    </button>
                    <button
                      className="gif-fb-btn"
                      onClick={() => moveFrame(frame.id, 1)}
                      disabled={idx === frames.length - 1}
                      title="Move down"
                    >
                      <ChevronDown size={11} />
                    </button>
                    <button
                      className="gif-fb-btn gif-fb-remove"
                      onClick={() => removeFrame(frame.id)}
                      title="Remove frame"
                    >
                      <X size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Preview canvas */}
          {frames.length > 0 && (
            <div className="gif-preview-section">
              <div className="gif-preview-label">
                <RefreshCw size={12} /> Live preview
              </div>
              <div className="gif-canvas-wrap">
                <canvas ref={previewCanvasRef} className="gif-canvas" />
              </div>
              {gifBlob && (
                <p className="gif-preview-size">Generated: {formatBytes(gifBlob.size)}</p>
              )}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
