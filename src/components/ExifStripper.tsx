import React, { useState, useCallback, useRef } from 'react';
import {
  Upload, Download, Trash2, CheckCircle, AlertCircle,
  Loader, Archive, ShieldX, X, MapPin, Camera, Clock, Wrench, FileText,
  UploadCloud, Zap, Lock,
} from 'lucide-react';
import JSZip from 'jszip';
import { ExifStripperFaq } from './ExifStripperFaq';
import { ExifStripperIllustration } from './ToolIllustration';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExifInfo {
  make?: string;
  model?: string;
  dateTime?: string;
  software?: string;
  gpsPresent: boolean;
  gpsLat?: string;
  gpsLng?: string;
  hasIptc: boolean;
  hasXmp: boolean;
  hasComment: boolean;
}

type Status = 'scanning' | 'ready' | 'stripping' | 'done' | 'error';

interface ExifItem {
  id: string;
  file: File;
  previewUrl: string;
  status: Status;
  exifInfo: ExifInfo | null;
  strippedBlob?: Blob;
  strippedSize?: number;
  error?: string;
}

// ─── EXIF scanner (JPEG only) ─────────────────────────────────────────────────

function readAscii(view: DataView, tiffStart: number, le: boolean, base: number, count: number): string {
  let pos: number;
  if (count <= 4) {
    pos = base + 8;
  } else {
    pos = tiffStart + view.getUint32(base + 8, le);
  }
  let str = '';
  for (let j = 0; j < Math.min(count - 1, 128); j++) {
    if (pos + j >= view.byteLength) break;
    const ch = view.getUint8(pos + j);
    if (ch === 0) break;
    str += String.fromCharCode(ch);
  }
  return str.trim();
}

function readGpsIfd(view: DataView, tiffStart: number, le: boolean, gpsOff: number, info: ExifInfo): void {
  const abs = tiffStart + gpsOff;
  if (abs + 2 > view.byteLength) return;
  const cnt = view.getUint16(abs, le);
  let latRef = 'N', lngRef = 'E';
  let lat: number | undefined, lng: number | undefined;

  for (let i = 0; i < cnt; i++) {
    const b = abs + 2 + i * 12;
    if (b + 12 > view.byteLength) break;
    const tag  = view.getUint16(b, le);
    const type = view.getUint16(b + 2, le);

    if (tag === 0x0001) latRef = String.fromCharCode(view.getUint8(b + 8));
    else if (tag === 0x0003) lngRef = String.fromCharCode(view.getUint8(b + 8));
    else if ((tag === 0x0002 || tag === 0x0004) && type === 5) {
      const vp = tiffStart + view.getUint32(b + 8, le);
      if (vp + 24 <= view.byteLength) {
        const deg = view.getUint32(vp,      le) / (view.getUint32(vp + 4,  le) || 1);
        const min = view.getUint32(vp + 8,  le) / (view.getUint32(vp + 12, le) || 1);
        const sec = view.getUint32(vp + 16, le) / (view.getUint32(vp + 20, le) || 1);
        const dec = deg + min / 60 + sec / 3600;
        if (tag === 0x0002) lat = dec;
        else lng = dec;
      }
    }
  }

  if (lat !== undefined) info.gpsLat = `${lat.toFixed(5)}°${latRef}`;
  if (lng !== undefined) info.gpsLng = `${lng.toFixed(5)}°${lngRef}`;
}

function readIfd0(view: DataView, tiffStart: number, le: boolean, ifdOff: number, info: ExifInfo): void {
  const abs = tiffStart + ifdOff;
  if (abs + 2 > view.byteLength) return;
  const cnt = view.getUint16(abs, le);

  for (let i = 0; i < cnt; i++) {
    const b = abs + 2 + i * 12;
    if (b + 12 > view.byteLength) break;
    const tag   = view.getUint16(b, le);
    const type  = view.getUint16(b + 2, le);
    const count = view.getUint32(b + 4, le);

    if (type === 2) {
      if      (tag === 0x010F) info.make     = readAscii(view, tiffStart, le, b, count);
      else if (tag === 0x0110) info.model    = readAscii(view, tiffStart, le, b, count);
      else if (tag === 0x0131) info.software = readAscii(view, tiffStart, le, b, count);
      else if ((tag === 0x0132 || tag === 0x9003) && !info.dateTime)
        info.dateTime = readAscii(view, tiffStart, le, b, count);
    } else if (tag === 0x8825 && type === 4) {
      info.gpsPresent = true;
      readGpsIfd(view, tiffStart, le, view.getUint32(b + 8, le), info);
    }
  }
}

function scanJpegExif(buffer: ArrayBuffer): ExifInfo {
  const view = new DataView(buffer);
  const info: ExifInfo = { gpsPresent: false, hasIptc: false, hasXmp: false, hasComment: false };
  if (view.byteLength < 4 || view.getUint16(0) !== 0xFFD8) return info;

  let pos = 2;
  while (pos + 4 <= view.byteLength) {
    if (view.getUint8(pos) !== 0xFF) break;
    const marker = view.getUint16(pos);
    if (marker === 0xFFDA || marker === 0xFFD9) break;
    if (marker >= 0xFFD0 && marker <= 0xFFD7) { pos += 2; continue; }

    const segLen = view.getUint16(pos + 2);

    if (marker === 0xFFE1 && segLen > 14) {
      const hdr = String.fromCharCode(
        view.getUint8(pos + 4), view.getUint8(pos + 5),
        view.getUint8(pos + 6), view.getUint8(pos + 7),
      );
      if (hdr === 'Exif') {
        const tiff = pos + 10;
        const byteOrder = view.getUint16(tiff);
        const le = byteOrder === 0x4949;
        if (view.getUint16(tiff + 2, le) === 0x002A) {
          readIfd0(view, tiff, le, view.getUint32(tiff + 4, le), info);
        }
      } else {
        // Check for XMP namespace
        let first = '';
        for (let k = 0; k < 10; k++) first += String.fromCharCode(view.getUint8(pos + 4 + k));
        if (first.includes('http://') || first.includes('<x:')) info.hasXmp = true;
      }
    } else if (marker === 0xFFED) {
      info.hasIptc = true;
    } else if (marker === 0xFFFE) {
      info.hasComment = true;
    }

    pos += 2 + segLen;
  }
  return info;
}

function scanPngChunks(buffer: ArrayBuffer): ExifInfo {
  const view = new DataView(buffer);
  const info: ExifInfo = { gpsPresent: false, hasIptc: false, hasXmp: false, hasComment: false };
  if (view.byteLength < 12) return info;

  let pos = 8;
  while (pos + 12 <= view.byteLength) {
    const len  = view.getUint32(pos);
    const type = String.fromCharCode(
      view.getUint8(pos + 4), view.getUint8(pos + 5),
      view.getUint8(pos + 6), view.getUint8(pos + 7),
    );
    if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') info.hasComment = true;
    if (type === 'eXIf') info.gpsPresent = true;
    if (type === 'IEND') break;
    pos += 4 + 4 + len + 4;
  }
  return info;
}

// ─── JPEG binary stripper ─────────────────────────────────────────────────────

const JPEG_STRIP = new Set([0xFFE1, 0xFFE2, 0xFFEC, 0xFFED, 0xFFEE, 0xFFFE]);

function stripJpeg(buffer: ArrayBuffer): ArrayBuffer {
  const view = new DataView(buffer);
  if (view.getUint16(0) !== 0xFFD8) throw new Error('Not a valid JPEG');

  const parts: Uint8Array[] = [new Uint8Array([0xFF, 0xD8])];
  let pos = 2;

  while (pos + 4 <= view.byteLength) {
    if (view.getUint8(pos) !== 0xFF) break;
    const marker = view.getUint16(pos);

    if (marker === 0xFFD9) { parts.push(new Uint8Array([0xFF, 0xD9])); break; }
    if (marker === 0xFFD8) { pos += 2; continue; }
    if (marker >= 0xFFD0 && marker <= 0xFFD7) {
      parts.push(new Uint8Array(buffer, pos, 2)); pos += 2; continue;
    }

    const segLen = view.getUint16(pos + 2);

    if (marker === 0xFFDA) {
      // SOS: copy everything from here to EOF (scan data)
      parts.push(new Uint8Array(buffer, pos)); break;
    }

    if (!JPEG_STRIP.has(marker)) {
      parts.push(new Uint8Array(buffer, pos, 2 + segLen));
    }
    pos += 2 + segLen;
  }

  const total = parts.reduce((a, p) => a + p.byteLength, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.byteLength; }
  return out.buffer;
}

// ─── PNG binary stripper ──────────────────────────────────────────────────────

const PNG_STRIP = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

function stripPng(buffer: ArrayBuffer): ArrayBuffer {
  const view = new DataView(buffer);
  const sig = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
  for (let i = 0; i < 8; i++) if (view.getUint8(i) !== sig[i]) throw new Error('Not a valid PNG');

  const parts: Uint8Array[] = [new Uint8Array(buffer, 0, 8)];
  let pos = 8;
  while (pos + 12 <= view.byteLength) {
    const len  = view.getUint32(pos);
    const type = String.fromCharCode(
      view.getUint8(pos + 4), view.getUint8(pos + 5),
      view.getUint8(pos + 6), view.getUint8(pos + 7),
    );
    const total = 4 + 4 + len + 4;
    if (!PNG_STRIP.has(type)) parts.push(new Uint8Array(buffer, pos, total));
    if (type === 'IEND') break;
    pos += total;
  }

  const totalLen = parts.reduce((a, p) => a + p.byteLength, 0);
  const out = new Uint8Array(totalLen);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.byteLength; }
  return out.buffer;
}

// ─── Canvas fallback ──────────────────────────────────────────────────────────

function stripViaCanvas(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d')!.drawImage(img, 0, 0);
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas export failed'));
      }, file.type || 'image/jpeg', 0.95);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
    img.src = url;
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

function fmtDate(dt: string): string {
  const m = dt.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}` : dt;
}

function isJpeg(file: File) {
  return file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
}
function isPng(file: File) {
  return file.type === 'image/png' || /\.png$/i.test(file.name);
}

// ─── Metadata tag display ─────────────────────────────────────────────────────

interface TagsProps { info: ExifInfo; stripped: boolean }

const MetaTags: React.FC<TagsProps> = ({ info, stripped }) => {
  const tags: { icon: React.ReactNode; text: string; warn?: boolean }[] = [];

  if (info.make || info.model)
    tags.push({ icon: <Camera size={11} />, text: [info.make, info.model].filter(Boolean).join(' ') });
  if (info.gpsPresent)
    tags.push({
      icon: <MapPin size={11} />,
      text: (info.gpsLat && info.gpsLng) ? `${info.gpsLat}, ${info.gpsLng}` : 'GPS coordinates',
      warn: true,
    });
  if (info.dateTime)
    tags.push({ icon: <Clock size={11} />, text: fmtDate(info.dateTime) });
  if (info.software)
    tags.push({ icon: <Wrench size={11} />, text: info.software.slice(0, 40) });
  if (info.hasIptc || info.hasXmp || info.hasComment)
    tags.push({ icon: <FileText size={11} />, text: [info.hasIptc && 'IPTC', info.hasXmp && 'XMP', info.hasComment && 'Comment'].filter(Boolean).join(' · ') });

  if (tags.length === 0)
    return <span className="exif-meta-none">No metadata detected</span>;

  return (
    <div className={`exif-meta-tags ${stripped ? 'exif-meta-stripped' : ''}`}>
      {tags.map((t, i) => (
        <span key={i} className={`exif-meta-tag${t.warn ? ' exif-meta-tag-gps' : ''}`}>
          {t.icon}{t.text}
        </span>
      ))}
    </div>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

interface ExifStripperProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const ExifStripper: React.FC<ExifStripperProps> = ({ addToast }) => {
  const [items, setItems]           = useState<ExifItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isZipping, setIsZipping]   = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((files: File[]) => {
    const imageFiles = files.filter(f =>
      f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|tiff?|bmp|avif)$/i.test(f.name)
    );
    if (imageFiles.length < files.length)
      addToast('info', 'Non-images skipped', 'Only image files are supported.');
    if (imageFiles.length === 0) return;

    const newItems: ExifItem[] = imageFiles.map(file => ({
      id: Math.random().toString(36).slice(2),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'scanning',
      exifInfo: null,
    }));
    setItems(prev => [...prev, ...newItems]);

    // Scan each file for metadata (fast — binary parsing only)
    newItems.forEach(async item => {
      try {
        const buf = await item.file.arrayBuffer();
        let info: ExifInfo;
        if (isJpeg(item.file)) {
          info = scanJpegExif(buf);
        } else if (isPng(item.file)) {
          info = scanPngChunks(buf);
        } else {
          info = { gpsPresent: false, hasIptc: false, hasXmp: false, hasComment: false };
        }
        setItems(prev => prev.map(i =>
          i.id === item.id ? { ...i, status: 'ready', exifInfo: info } : i
        ));
      } catch {
        setItems(prev => prev.map(i =>
          i.id === item.id ? { ...i, status: 'ready', exifInfo: null } : i
        ));
      }
    });
  }, [addToast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  }, [addFiles]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) { addFiles(Array.from(e.target.files)); e.target.value = ''; }
  };

  const removeItem = (id: string) => {
    setItems(prev => {
      URL.revokeObjectURL(prev.find(i => i.id === id)?.previewUrl ?? '');
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach(i => URL.revokeObjectURL(i.previewUrl));
    setItems([]);
  };

  const stripAll = async () => {
    const toStrip = items.filter(i => i.status === 'ready' || i.status === 'error');
    if (toStrip.length === 0) return;
    setIsProcessing(true);

    for (const item of toStrip) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'stripping' } : i));
      try {
        const buf = await item.file.arrayBuffer();
        let strippedBuf: ArrayBuffer | null = null;

        if (isJpeg(item.file)) {
          strippedBuf = stripJpeg(buf);
        } else if (isPng(item.file)) {
          strippedBuf = stripPng(buf);
        }

        let strippedBlob: Blob;
        if (strippedBuf) {
          strippedBlob = new Blob([strippedBuf], { type: item.file.type || 'image/jpeg' });
        } else {
          strippedBlob = await stripViaCanvas(item.file);
        }

        setItems(prev => prev.map(i =>
          i.id === item.id
            ? { ...i, status: 'done', strippedBlob, strippedSize: strippedBlob.size }
            : i
        ));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Strip failed';
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', error: msg } : i));
      }
    }

    setIsProcessing(false);
    addToast('success', 'Done', `${toStrip.length} photo${toStrip.length !== 1 ? 's' : ''} stripped.`);
  };

  const downloadItem = (item: ExifItem) => {
    if (!item.strippedBlob) return;
    const url = URL.createObjectURL(item.strippedBlob);
    const a = document.createElement('a');
    a.href = url; a.download = item.file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const downloadZip = async () => {
    const done = items.filter(i => i.status === 'done' && i.strippedBlob);
    if (done.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      done.forEach(item => zip.file(item.file.name, item.strippedBlob!));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = `optipress_clean_${Date.now()}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'ZIP downloaded', `${done.length} clean photos bundled.`);
    } catch {
      addToast('error', 'ZIP failed', 'Could not create ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  const doneCount    = items.filter(i => i.status === 'done').length;
  const pendingCount = items.filter(i => i.status === 'ready' || i.status === 'error').length;

  if (items.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="tool-split-hero">
          <div className="tool-hero-left">
            <span className="tool-hero-eyebrow exif-eyebrow">
              <ShieldX size={12} /> EXIF Metadata Stripper
            </span>
            <h1 className="tool-hero-h1">
              Strip Hidden<br />
              <span className="exif-gradient-text">Photo Data.</span>
            </h1>
            <p className="tool-hero-p">
              Remove GPS coordinates, camera model, timestamps, and all other embedded metadata from your photos before sharing. Lossless for JPEG and PNG — nothing uploaded.
            </p>
            <div className="tool-chip-row">
              <span className="tool-chip chip-rose"><MapPin size={11} /> GPS Removal</span>
              <span className="tool-chip chip-emerald"><Zap size={11} /> Lossless JPEG/PNG</span>
              <span className="tool-chip chip-slate"><Lock size={11} /> Zero Uploads</span>
            </div>
            <ExifStripperIllustration />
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
                aria-label="Drop photos or click to browse"
              >
                <div className="dropzone-icon-container"><UploadCloud size={30} /></div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop photos here</h2>
                  <p className="dropzone-desc">or click to browse</p>
                </div>
                <button className="btn" style={{ marginTop: '0.25rem' }} onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                  Select Photos
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                  <span className="dz-format-chip dz-fmt-png">PNG</span>
                  <span className="dz-format-chip dz-fmt-webp">WebP</span>
                  <span className="dz-format-limit">· Batch upload</span>
                </div>
              </div>
            </div>
            <div className="tool-mini-cards">
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-rose"><MapPin size={16} /></div>
                <div>
                  <div className="tool-mini-title">Location Data Removed</div>
                  <div className="tool-mini-desc">GPS coordinates embedded by smartphones are detected and stripped before export.</div>
                </div>
              </div>
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-slate"><ShieldX size={16} /></div>
                <div>
                  <div className="tool-mini-title">Camera & Device Info</div>
                  <div className="tool-mini-desc">Make, model, software, timestamps, and IPTC/XMP fields are all erased.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <ExifStripperFaq />
      </div>
    );
  }

  return (
    <div className="animate-fade-in exif-page">
      {/* Drop zone */}
      <div
        className={`exif-dropzone ${isDragging ? 'dragging' : ''} ${items.length > 0 ? 'compact' : ''}`}
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button" tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
        aria-label="Drop photos or click to browse"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />
        <Upload size={items.length > 0 ? 18 : 28} className="exif-dz-icon" />
        <div className="exif-dz-text">
          {items.length > 0 ? 'Drop more photos or click to add' : 'Drop photos here or click to browse'}
          {items.length === 0 && <span>JPEG · PNG · WebP · HEIC — any photo format</span>}
        </div>
      </div>

      {/* Workspace */}
      {items.length > 0 && (
        <div className="exif-workspace">
          {/* Action bar */}
          <div className="exif-action-bar">
            <div className="exif-stats">
              <span>{items.length} photo{items.length !== 1 ? 's' : ''}</span>
              {doneCount > 0 && <span className="exif-stat-done">{doneCount} stripped</span>}
            </div>
            <div className="exif-actions">
              {doneCount > 1 && (
                <button className="exif-btn exif-btn-zip" onClick={downloadZip} disabled={isZipping}>
                  {isZipping ? <Loader size={14} className="exif-spin" /> : <Archive size={14} />}
                  Download ZIP
                </button>
              )}
              {pendingCount > 0 && (
                <button className="exif-btn exif-btn-strip" onClick={stripAll} disabled={isProcessing}>
                  {isProcessing ? <Loader size={14} className="exif-spin" /> : <ShieldX size={14} />}
                  {isProcessing
                    ? 'Stripping…'
                    : `Strip ${pendingCount < items.length ? pendingCount + ' Remaining' : 'All'}`}
                </button>
              )}
              <button className="exif-btn exif-btn-clear" onClick={clearAll} disabled={isProcessing}>
                <Trash2 size={14} /> Clear
              </button>
            </div>
          </div>

          {/* File list */}
          <div className="exif-list">
            {items.map(item => {
              const savings = item.strippedSize !== undefined
                ? Math.max(0, ((item.file.size - item.strippedSize) / item.file.size) * 100)
                : null;
              const stripped = item.status === 'done';

              return (
                <div key={item.id} className={`exif-card exif-card-${item.status}`}>
                  {/* Thumbnail */}
                  <div className="exif-card-thumb">
                    <img src={item.previewUrl} alt={item.file.name} className="exif-thumb" />
                    {item.status === 'scanning' && (
                      <div className="exif-thumb-overlay">
                        <Loader size={16} className="exif-spin" />
                      </div>
                    )}
                    {item.status === 'stripping' && (
                      <div className="exif-thumb-overlay">
                        <Loader size={16} className="exif-spin" />
                      </div>
                    )}
                    {stripped && (
                      <div className="exif-thumb-overlay exif-overlay-done">
                        <CheckCircle size={16} />
                      </div>
                    )}
                    {item.status === 'error' && (
                      <div className="exif-thumb-overlay exif-overlay-error">
                        <AlertCircle size={16} />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="exif-card-info">
                    <div className="exif-card-top">
                      <p className="exif-card-name" title={item.file.name}>{item.file.name}</p>
                      {stripped && savings !== null && savings > 0.1 && (
                        <span className="exif-savings-badge">−{savings.toFixed(1)}%</span>
                      )}
                    </div>

                    <div className="exif-card-sizes">
                      <span>{formatBytes(item.file.size)}</span>
                      {item.strippedSize !== undefined && (
                        <>
                          <span className="exif-size-arrow">→</span>
                          <span className={item.strippedSize < item.file.size ? 'exif-size-smaller' : 'exif-size-eq'}>
                            {formatBytes(item.strippedSize)}
                          </span>
                        </>
                      )}
                    </div>

                    {item.status === 'scanning' && (
                      <span className="exif-scanning-text">Scanning metadata…</span>
                    )}
                    {(item.status === 'ready' || item.status === 'stripping' || stripped) && item.exifInfo && (
                      <MetaTags info={item.exifInfo} stripped={stripped} />
                    )}
                    {(item.status === 'ready' || stripped) && !item.exifInfo && (
                      <span className="exif-meta-none">Metadata scan unavailable for this format</span>
                    )}
                    {item.error && (
                      <p className="exif-card-error" title={item.error}>{item.error}</p>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="exif-card-btns">
                    {stripped && (
                      <button
                        className="exif-icon-btn exif-icon-btn-dl"
                        onClick={() => downloadItem(item)}
                        title="Download clean photo"
                      >
                        <Download size={14} />
                      </button>
                    )}
                    <button
                      className="exif-icon-btn exif-icon-btn-rm"
                      onClick={() => removeItem(item.id)}
                      title="Remove"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
