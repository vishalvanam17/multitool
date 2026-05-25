import React, { useState, useCallback, useRef } from 'react';
import {
  Upload, Download, Trash2, CheckCircle, AlertCircle,
  Loader, Archive, Wand2, X, Copy, Check,
  UploadCloud, Zap, Lock, Code2,
} from 'lucide-react';
import JSZip from 'jszip';
import { SvgOptimizerFaq } from './SvgOptimizerFaq';
import { SvgOptimizerIllustration } from './ToolIllustration';

// ─── Optimizer logic ──────────────────────────────────────────────────────────

interface OptimizeOptions {
  removeComments: boolean;
  removeDoctype: boolean;
  removeXmlDecl: boolean;
  removeMetadata: boolean;
  removeEditorData: boolean;
  removeDefaultAttrs: boolean;
  removeEmptyGroups: boolean;
  minify: boolean;
  precision: number;
}

const EDITOR_PREFIXES = ['sodipodi', 'inkscape', 'cc', 'dc', 'rdf', 'sketch', 'ai', 'serif'];
const NUMERIC_ATTRS = new Set([
  'd', 'points', 'transform', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'viewBox',
  'dx', 'dy', 'offset', 'stdDeviation', 'baseFrequency',
]);
const DEFAULT_ATTR_VALUES: Record<string, string> = {
  opacity: '1', 'fill-opacity': '1', 'stroke-opacity': '1',
  visibility: 'visible', display: 'inline', overflow: 'visible',
  'fill-rule': 'nonzero', 'clip-rule': 'nonzero',
  'vector-effect': 'none', 'shape-rendering': 'auto',
  'text-rendering': 'auto', 'image-rendering': 'auto',
};

function roundNums(value: string, precision: number): string {
  const factor = Math.pow(10, precision);
  return value.replace(/-?\d+\.\d{3,}/g, n =>
    String(Math.round(parseFloat(n) * factor) / factor)
  );
}

function optimizeSvg(input: string, opts: OptimizeOptions): string {
  let svg = input.trim();

  if (opts.removeXmlDecl) svg = svg.replace(/<\?xml[^?]*\?>\s*/gi, '');
  if (opts.removeDoctype) svg = svg.replace(/<!DOCTYPE[^>]*>\s*/gi, '');
  if (opts.removeComments) svg = svg.replace(/<!--[\s\S]*?-->/g, '');
  svg = svg.trim();

  const parser = new DOMParser();
  const doc = parser.parseFromString(svg, 'image/svg+xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) throw new Error('Invalid SVG — ' + (parseErr.textContent ?? '').slice(0, 80).trim());

  const root = doc.documentElement;

  if (opts.removeMetadata) {
    root.querySelectorAll('metadata, title, desc').forEach(el => el.remove());
  }

  if (opts.removeEditorData) {
    Array.from(root.querySelectorAll('*')).forEach(el => {
      // Remove element if it has an editor namespace prefix
      const prefix = el.prefix ?? (el.tagName.includes(':') ? el.tagName.split(':')[0] : '');
      if (prefix && EDITOR_PREFIXES.includes(prefix)) { el.remove(); return; }

      // Strip editor-prefixed attributes
      const drop: string[] = [];
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        const aPrefix = attr.prefix ?? (attr.name.includes(':') ? attr.name.split(':')[0] : '');
        if (aPrefix && EDITOR_PREFIXES.includes(aPrefix)) drop.push(attr.name);
      }
      drop.forEach(name => { try { el.removeAttribute(name); } catch { /**/ } });
    });

    // Strip xmlns:editorprefix declarations from root
    const dropNs: string[] = [];
    for (let i = 0; i < root.attributes.length; i++) {
      const attr = root.attributes[i];
      if (attr.name.startsWith('xmlns:')) {
        const ns = attr.name.slice(6);
        if (EDITOR_PREFIXES.includes(ns)) dropNs.push(attr.name);
      }
    }
    dropNs.forEach(name => root.removeAttribute(name));
  }

  if (opts.removeDefaultAttrs) {
    Array.from(root.querySelectorAll('*')).forEach(el => {
      Object.entries(DEFAULT_ATTR_VALUES).forEach(([attr, def]) => {
        if (el.getAttribute(attr) === def) el.removeAttribute(attr);
      });
    });
  }

  if (opts.removeEmptyGroups) {
    let changed = true;
    while (changed) {
      changed = false;
      Array.from(root.querySelectorAll('g')).reverse().forEach(g => {
        const hasChild = Array.from(g.childNodes).some(n => n.nodeType === Node.ELEMENT_NODE);
        if (!hasChild) { g.remove(); changed = true; }
      });
    }
  }

  if (opts.precision < 6) {
    Array.from(root.querySelectorAll('*')).forEach(el => {
      NUMERIC_ATTRS.forEach(attr => {
        const val = el.getAttribute(attr);
        if (val) el.setAttribute(attr, roundNums(val, opts.precision));
      });
    });
  }

  const serializer = new XMLSerializer();
  let out = serializer.serializeToString(root);

  // Cleanup serializer artifacts
  out = out.replace(/ xmlns=""/g, '');
  // Remove xmlns:xlink if xlink: is no longer used
  if (!out.includes('xlink:')) {
    out = out.replace(/ xmlns:xlink="[^"]*"/g, '');
  }

  if (opts.minify) {
    out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
  }

  return out;
}

// ─── Component ────────────────────────────────────────────────────────────────

type Status = 'idle' | 'optimizing' | 'done' | 'error';

interface SvgItem {
  id: string;
  file: File;
  previewUrl: string;
  status: Status;
  optimizedSvg?: string;
  optimizedSize?: number;
  error?: string;
  copied?: boolean;
}

interface SvgOptimizerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

const TOGGLE_DEFS: { key: keyof OptimizeOptions; label: string; desc: string }[] = [
  { key: 'removeEditorData',    label: 'Editor data',       desc: 'Inkscape, Illustrator, Sketch' },
  { key: 'removeMetadata',      label: 'Metadata',          desc: '<title>, <desc>, <metadata>' },
  { key: 'removeComments',      label: 'Comments',          desc: '<!-- ... -->' },
  { key: 'removeDefaultAttrs',  label: 'Default attributes',desc: 'opacity="1", visibility="visible"' },
  { key: 'removeEmptyGroups',   label: 'Empty groups',      desc: '<g></g>' },
  { key: 'removeXmlDecl',       label: 'XML declaration',   desc: '<?xml version="1.0"?>' },
  { key: 'removeDoctype',       label: 'DOCTYPE',           desc: '<!DOCTYPE svg>' },
  { key: 'minify',              label: 'Minify output',     desc: 'Collapse whitespace' },
];

export const SvgOptimizer: React.FC<SvgOptimizerProps> = ({ addToast }) => {
  const [items, setItems] = useState<SvgItem[]>([]);
  const [opts, setOpts] = useState<OptimizeOptions>({
    removeComments: true, removeDoctype: true, removeXmlDecl: true,
    removeMetadata: true, removeEditorData: true, removeDefaultAttrs: true,
    removeEmptyGroups: true, minify: true, precision: 3,
  });
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isDragging, setIsDragging]     = useState(false);
  const [isZipping, setIsZipping]       = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggle = (key: keyof OptimizeOptions) =>
    setOpts(prev => ({ ...prev, [key]: !(prev[key] as boolean) }));

  const addFiles = useCallback((files: File[]) => {
    const svgFiles = files.filter(f =>
      f.type === 'image/svg+xml' || f.name.toLowerCase().endsWith('.svg')
    );
    if (svgFiles.length < files.length)
      addToast('info', 'Non-SVG files skipped', 'Only .svg files are supported.');
    if (svgFiles.length === 0) return;
    setItems(prev => [
      ...prev,
      ...svgFiles.map(file => ({
        id: Math.random().toString(36).slice(2),
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'idle' as Status,
      })),
    ]);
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

  const optimizeAll = async () => {
    const toProcess = items.filter(i => i.status === 'idle' || i.status === 'error');
    if (toProcess.length === 0) return;
    setIsOptimizing(true);

    for (const item of toProcess) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'optimizing' } : i));
      try {
        const text = await item.file.text();
        const optimized = optimizeSvg(text, opts);
        const optimizedSize = new Blob([optimized]).size;
        setItems(prev => prev.map(i =>
          i.id === item.id ? { ...i, status: 'done', optimizedSvg: optimized, optimizedSize } : i
        ));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Optimization failed';
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: 'error', error: msg } : i));
      }
    }

    setIsOptimizing(false);
    addToast('success', 'Done', `${toProcess.length} SVG${toProcess.length !== 1 ? 's' : ''} optimized.`);
  };

  const downloadItem = (item: SvgItem) => {
    if (!item.optimizedSvg) return;
    const blob = new Blob([item.optimizedSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = item.file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const copyItem = async (item: SvgItem) => {
    if (!item.optimizedSvg) return;
    try {
      await navigator.clipboard.writeText(item.optimizedSvg);
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, copied: true } : i));
      setTimeout(() =>
        setItems(prev => prev.map(i => i.id === item.id ? { ...i, copied: false } : i))
      , 2000);
    } catch {
      addToast('error', 'Copy failed', 'Could not access clipboard.');
    }
  };

  const downloadZip = async () => {
    const done = items.filter(i => i.status === 'done' && i.optimizedSvg);
    if (done.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      done.forEach(item => zip.file(item.file.name, item.optimizedSvg!));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `optipress_svgs_${Date.now()}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'ZIP downloaded', `${done.length} SVGs bundled.`);
    } catch {
      addToast('error', 'ZIP failed', 'Could not create ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  const doneCount    = items.filter(i => i.status === 'done').length;
  const pendingCount = items.filter(i => i.status === 'idle' || i.status === 'error').length;

  if (items.length === 0) {
    return (
      <div className="animate-fade-in">
        <div className="tool-split-hero">
          <div className="tool-hero-left">
            <span className="tool-hero-eyebrow svgo-eyebrow">
              <Wand2 size={12} /> SVG Optimizer
            </span>
            <h1 className="tool-hero-h1">
              Optimize SVG<br />
              <span className="svgo-gradient-text">Vectors.</span>
            </h1>
            <p className="tool-hero-p">
              Strip editor bloat, remove hidden metadata, and minify SVG files without changing how they look. Fully in-browser — nothing uploaded.
            </p>
            <div className="tool-chip-row">
              <span className="tool-chip chip-emerald"><Wand2 size={11} /> 8 Optimizations</span>
              <span className="tool-chip chip-violet"><Code2 size={11} /> Lossless Output</span>
              <span className="tool-chip chip-slate"><Lock size={11} /> Zero Uploads</span>
            </div>
            <SvgOptimizerIllustration />
          </div>
          <div className="tool-hero-right">
            <div className="compressor-workspace">
              <input ref={fileInputRef} type="file" accept=".svg,image/svg+xml" multiple style={{ display: 'none' }} onChange={handleFilePick} />
              <div
                className={`dropzone${isDragging ? ' drag-active' : ''}`}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button" tabIndex={0}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
                aria-label="Drop SVG files or click to browse"
              >
                <div className="dropzone-icon-container"><UploadCloud size={30} /></div>
                <div className="dz-title-area">
                  <h2 className="dropzone-title">Drop SVG files here</h2>
                  <p className="dropzone-desc">or click to browse</p>
                </div>
                <button className="btn" style={{ marginTop: '0.25rem' }} onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                  Select SVG Files
                </button>
                <div className="dz-formats-row">
                  <span className="dz-format-chip dz-fmt-svg">SVG</span>
                  <span className="dz-format-limit">· Any .svg file · Batch upload</span>
                </div>
              </div>
            </div>
            <div className="tool-mini-cards">
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-emerald"><Wand2 size={16} /></div>
                <div>
                  <div className="tool-mini-title">Deep Clean</div>
                  <div className="tool-mini-desc">Removes comments, metadata, editor namespaces, and empty groups in one pass.</div>
                </div>
              </div>
              <div className="tool-mini-card">
                <div className="tool-mini-icon icon-violet"><Zap size={16} /></div>
                <div>
                  <div className="tool-mini-title">Numeric Precision</div>
                  <div className="tool-mini-desc">Round floating-point path coordinates to reduce file size without visible change.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <SvgOptimizerFaq />
      </div>
    );
  }

  return (
    <div className="animate-fade-in svgo-page">
      {/* Settings */}
      <div className="svgo-settings-card">
        <p className="svgo-settings-heading">Remove</p>
        <div className="svgo-toggles-grid">
          {TOGGLE_DEFS.map(({ key, label, desc }) => (
            <label key={key} className="svgo-toggle">
              <input
                type="checkbox"
                className="svgo-checkbox"
                checked={opts[key] as boolean}
                onChange={() => toggle(key)}
              />
              <span className="svgo-toggle-body">
                <span className="svgo-toggle-label">{label}</span>
                <span className="svgo-toggle-desc">{desc}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="svgo-precision-row">
          <label className="svgo-precision-label">
            Numeric precision: <strong>{opts.precision}</strong>
            <span className="svgo-precision-hint"> decimal places for path coordinates</span>
          </label>
          <div className="svgo-precision-track">
            {[1, 2, 3, 4, 5].map(v => (
              <button
                key={v}
                className={`svgo-precision-pip ${opts.precision === v ? 'active' : ''}`}
                onClick={() => setOpts(prev => ({ ...prev, precision: v }))}
              >{v}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Drop zone */}
      <div
        className={`svgo-dropzone ${isDragging ? 'dragging' : ''} ${items.length > 0 ? 'compact' : ''}`}
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
        aria-label="Drop SVG files or click to browse"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          multiple
          style={{ display: 'none' }}
          onChange={handleFilePick}
        />
        <Upload size={items.length > 0 ? 18 : 28} className="svgo-dz-icon" />
        <div className="svgo-dz-text">
          {items.length > 0
            ? 'Drop more SVG files or click to add'
            : 'Drop SVG files here or click to browse'}
          {items.length === 0 && <span>Supports any .svg file — single or batch</span>}
        </div>
      </div>

      {/* Workspace */}
      {items.length > 0 && (
        <div className="svgo-workspace">
          {/* Action bar */}
          <div className="svgo-action-bar">
            <div className="svgo-stats">
              <span>{items.length} file{items.length !== 1 ? 's' : ''}</span>
              {doneCount > 0 && <span className="svgo-stat-done">{doneCount} optimized</span>}
            </div>
            <div className="svgo-actions">
              {doneCount > 1 && (
                <button className="svgo-btn svgo-btn-zip" onClick={downloadZip} disabled={isZipping}>
                  {isZipping ? <Loader size={14} className="svgo-spin" /> : <Archive size={14} />}
                  Download ZIP
                </button>
              )}
              {pendingCount > 0 && (
                <button className="svgo-btn svgo-btn-optimize" onClick={optimizeAll} disabled={isOptimizing}>
                  {isOptimizing ? <Loader size={14} className="svgo-spin" /> : <Wand2 size={14} />}
                  {isOptimizing
                    ? 'Optimizing…'
                    : `Optimize ${pendingCount < items.length ? pendingCount + ' Remaining' : 'All'}`}
                </button>
              )}
              <button className="svgo-btn svgo-btn-clear" onClick={clearAll} disabled={isOptimizing}>
                <Trash2 size={14} /> Clear
              </button>
            </div>
          </div>

          {/* File list */}
          <div className="svgo-list">
            {items.map(item => {
              const savings = item.optimizedSize !== undefined
                ? Math.max(0, ((item.file.size - item.optimizedSize) / item.file.size) * 100)
                : null;
              return (
                <div key={item.id} className={`svgo-card svgo-card-${item.status}`}>
                  {/* SVG preview */}
                  <div className="svgo-card-preview">
                    <img src={item.previewUrl} alt={item.file.name} className="svgo-thumb" />
                    {item.status === 'optimizing' && (
                      <div className="svgo-card-overlay">
                        <Loader size={16} className="svgo-spin" />
                      </div>
                    )}
                    {item.status === 'done' && (
                      <div className="svgo-card-overlay svgo-overlay-done">
                        <CheckCircle size={16} />
                      </div>
                    )}
                    {item.status === 'error' && (
                      <div className="svgo-card-overlay svgo-overlay-error">
                        <AlertCircle size={16} />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="svgo-card-info">
                    <p className="svgo-card-name" title={item.file.name}>{item.file.name}</p>
                    <div className="svgo-card-sizes">
                      <span>{formatBytes(item.file.size)}</span>
                      {item.optimizedSize !== undefined && (
                        <>
                          <span className="svgo-size-arrow">→</span>
                          <span className={item.optimizedSize < item.file.size ? 'svgo-size-smaller' : 'svgo-size-larger'}>
                            {formatBytes(item.optimizedSize)}
                          </span>
                          {savings !== null && savings > 0.1 && (
                            <span className="svgo-savings-badge">−{savings.toFixed(1)}%</span>
                          )}
                        </>
                      )}
                    </div>
                    {item.error && (
                      <p className="svgo-card-error" title={item.error}>{item.error}</p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="svgo-card-btns">
                    {item.status === 'done' && (
                      <>
                        <button
                          className={`svgo-icon-btn ${item.copied ? 'svgo-icon-btn-copied' : ''}`}
                          onClick={() => copyItem(item)}
                          title="Copy SVG code"
                        >
                          {item.copied ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                        <button
                          className="svgo-icon-btn svgo-icon-btn-dl"
                          onClick={() => downloadItem(item)}
                          title="Download optimized SVG"
                        >
                          <Download size={14} />
                        </button>
                      </>
                    )}
                    <button
                      className="svgo-icon-btn svgo-icon-btn-rm"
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
