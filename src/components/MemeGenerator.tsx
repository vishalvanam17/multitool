import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UploadCloud, Download, RefreshCw, Smile, Type, Palette } from 'lucide-react';
import { MemeGeneratorFaq } from './MemeGeneratorFaq';
import { MemeGeneratorIllustration } from './ToolIllustration';

interface MemeGeneratorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type FontFamily = 'Impact' | 'Arial Black' | 'Comic Sans MS' | 'Georgia' | 'Courier New';

const MEME_EMOJI = ['😂','💀','🔥','😭','😤','🤣','💯','👀','🙏','😈','👍','👎','❌','✅','🎉','💪','🤡','😎','🫡','🗿'];

const FONT_OPTIONS: FontFamily[] = ['Impact', 'Arial Black', 'Comic Sans MS', 'Georgia', 'Courier New'];

interface Template {
  id: string;
  label: string;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  width: number;
  height: number;
}

const TEMPLATES: Template[] = [
  {
    id: 'classic-white',
    label: 'Classic White',
    width: 600,
    height: 600,
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
  },
  {
    id: 'classic-dark',
    label: 'Dark Mode',
    width: 600,
    height: 600,
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, h);
    }
  },
  {
    id: 'sunset',
    label: 'Sunset',
    width: 600,
    height: 600,
    draw: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#F97316');
      g.addColorStop(0.5, '#EC4899');
      g.addColorStop(1, '#8B5CF6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  },
  {
    id: 'ocean',
    label: 'Ocean',
    width: 600,
    height: 600,
    draw: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0EA5E9');
      g.addColorStop(1, '#0D9488');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  },
  {
    id: 'forest',
    label: 'Forest',
    width: 600,
    height: 600,
    draw: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#16A34A');
      g.addColorStop(1, '#0D9488');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  },
  {
    id: 'wide-dark',
    label: 'Wide Dark',
    width: 900,
    height: 450,
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, h);
    }
  }
];

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  pos: 'top' | 'bottom',
  w: number,
  h: number,
  fontSize: number,
  fontFamily: FontFamily,
  color: string,
  strokeColor: string,
  strokeWidth: number,
  allCaps: boolean
) {
  if (!text.trim()) return;
  const display = allCaps ? text.toUpperCase() : text;
  ctx.font = `900 ${fontSize}px "${fontFamily}", "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  const lines = wrapText(ctx, display, w * 0.92);
  const lh = fontSize * 1.15;
  const pad = fontSize * 0.28;

  lines.forEach((line, i) => {
    const x = w / 2;
    let y: number;
    if (pos === 'top') {
      ctx.textBaseline = 'top';
      y = pad + i * lh;
    } else {
      ctx.textBaseline = 'bottom';
      y = h - pad - (lines.length - 1 - i) * lh;
    }
    if (strokeWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth * 2;
      ctx.strokeText(line, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(line, x, y);
  });
}

export const MemeGenerator: React.FC<MemeGeneratorProps> = ({ addToast }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const [fontSize, setFontSize] = useState(52);
  const [fontFamily, setFontFamily] = useState<FontFamily>('Impact');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [allCaps, setAllCaps] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<Template>(TEMPLATES[0]);
  const [uploadedImage, setUploadedImage] = useState<HTMLImageElement | null>(null);
  const [activeTextarea, setActiveTextarea] = useState<'top' | 'bottom'>('top');
  const [canvasDims, setCanvasDims] = useState({ width: 600, height: 600 });
  const topRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: w, height: h } = canvasDims;
    canvas.width = w;
    canvas.height = h;

    if (uploadedImage) {
      ctx.drawImage(uploadedImage, 0, 0, w, h);
    } else {
      selectedTemplate.draw(ctx, w, h);
    }

    drawCaption(ctx, topText, 'top', w, h, fontSize, fontFamily, textColor, strokeColor, strokeWidth, allCaps);
    drawCaption(ctx, bottomText, 'bottom', w, h, fontSize, fontFamily, textColor, strokeColor, strokeWidth, allCaps);
  }, [topText, bottomText, fontSize, fontFamily, textColor, strokeColor, strokeWidth, allCaps, selectedTemplate, uploadedImage, canvasDims]);

  useEffect(() => {
    render();
  }, [render]);

  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      addToast('error', 'Invalid File', 'Please upload an image file.');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxW = 2000;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxW) {
        h = Math.round(h * (maxW / w));
        w = maxW;
      }
      setCanvasDims({ width: w, height: h });
      setUploadedImage(img);
      setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      addToast('error', 'Load Failed', 'Could not load the image.');
    };
    img.src = url;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleImageUpload(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageUpload(file);
    e.target.value = '';
  };

  const handleTemplateSelect = (t: Template) => {
    setSelectedTemplate(t);
    setUploadedImage(null);
    setCanvasDims({ width: t.width, height: t.height });
  };

  const handleEmojiInsert = (emoji: string) => {
    if (activeTextarea === 'top') {
      setTopText(prev => prev + emoji);
      topRef.current?.focus();
    } else {
      setBottomText(prev => prev + emoji);
      bottomRef.current?.focus();
    }
  };

  const handleReset = () => {
    setTopText('');
    setBottomText('');
    setFontSize(52);
    setFontFamily('Impact');
    setTextColor('#FFFFFF');
    setStrokeColor('#000000');
    setStrokeWidth(3);
    setAllCaps(true);
    setSelectedTemplate(TEMPLATES[0]);
    setUploadedImage(null);
    setCanvasDims({ width: 600, height: 600 });
  };

  const handleDownload = (format: 'png' | 'jpg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
    const quality = format === 'jpg' ? 0.92 : undefined;
    canvas.toBlob((blob) => {
      if (!blob) { addToast('error', 'Download Failed', 'Could not export meme.'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meme.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      addToast('success', 'Downloaded!', `Meme saved as ${format.toUpperCase()}.`);
    }, mimeType, quality);
  };

  return (
    <div className="meme-page animate-fade-in">
      {/* Split hero */}
      <div className="tool-split-hero">
        <div className="tool-hero-left">
          <span className="tool-hero-eyebrow meme-eyebrow">
            <Smile size={12} style={{ fill: 'currentColor' }} /> Meme Generator
          </span>
          <h1 className="tool-hero-h1">
            Quick Meme<br />
            <span className="meme-gradient-text">Generator.</span>
          </h1>
          <p className="tool-hero-p">
            Add text and emoji to templates or your own photos. 8 gradient backgrounds, custom font size, and ALL CAPS mode. 100% in-browser — zero uploads.
          </p>
          <div className="tool-chip-row">
            <span className="tool-chip chip-amber"><Smile size={11} /> 8 Templates</span>
            <span className="tool-chip chip-orange"><Type size={11} /> Custom Text</span>
            <span className="tool-chip chip-slate"><Palette size={11} /> Color Control</span>
          </div>
          <MemeGeneratorIllustration />
        </div>
        <div className="tool-hero-right">
          <div className="compressor-workspace">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileInput}
            />
            <div
              className="dropzone"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="dropzone-icon-container"><UploadCloud size={30} /></div>
              <div className="dz-title-area">
                <h2 className="dropzone-title">Drop your photo here</h2>
                <p className="dropzone-desc">or click to browse</p>
              </div>
              <button className="btn" style={{ marginTop: '0.25rem' }} onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                Select Image
              </button>
              <div className="dz-formats-row">
                <span className="dz-format-chip dz-fmt-jpg">JPG</span>
                <span className="dz-format-chip dz-fmt-png">PNG</span>
                <span className="dz-format-chip dz-fmt-webp">WebP</span>
                <span className="dz-format-limit">· max 2000px</span>
              </div>
            </div>
          </div>
          <div className="tool-mini-cards">
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-amber"><Smile size={16} /></div>
              <div>
                <div className="tool-mini-title">8 Built-in Templates</div>
                <div className="tool-mini-desc">Gradient backgrounds or upload your own photo as base.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-orange"><Type size={16} /></div>
              <div>
                <div className="tool-mini-title">Live Canvas Preview</div>
                <div className="tool-mini-desc">Canvas updates instantly as you type text or add emoji.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Two-column workspace */}
      <div className="meme-workspace" ref={workspaceRef}>
        {/* Left: Controls */}
        <div className="meme-controls">

          {/* Background: template picker */}
          <section className="meme-section">
            <h3 className="meme-section-title">
              <Smile size={15} /> Background
            </h3>
            {!uploadedImage ? (
              <div className="meme-template-grid">
                {TEMPLATES.map(t => (
                  <button
                    key={t.id}
                    className={`meme-template-btn ${selectedTemplate.id === t.id ? 'active' : ''}`}
                    onClick={() => handleTemplateSelect(t)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ) : (
              <button className="meme-clear-img-btn" onClick={() => { setUploadedImage(null); setCanvasDims({ width: selectedTemplate.width, height: selectedTemplate.height }); }}>
                Remove image — use template
              </button>
            )}
          </section>

          {/* Text inputs */}
          <section className="meme-section">
            <h3 className="meme-section-title">
              <Type size={15} /> Text
            </h3>
            <label className="meme-label">Top Text</label>
            <textarea
              ref={topRef}
              className="meme-textarea"
              placeholder="TOP TEXT"
              value={topText}
              rows={2}
              onFocus={() => setActiveTextarea('top')}
              onChange={(e) => setTopText(e.target.value)}
            />
            <label className="meme-label" style={{ marginTop: '0.5rem' }}>Bottom Text</label>
            <textarea
              ref={bottomRef}
              className="meme-textarea"
              placeholder="BOTTOM TEXT"
              value={bottomText}
              rows={2}
              onFocus={() => setActiveTextarea('bottom')}
              onChange={(e) => setBottomText(e.target.value)}
            />

            <div className="meme-emoji-label">
              <Smile size={13} />
              Quick emoji — inserts into <strong>{activeTextarea}</strong> text
            </div>
            <div className="meme-emoji-grid">
              {MEME_EMOJI.map(em => (
                <button key={em} className="meme-emoji-btn" onClick={() => handleEmojiInsert(em)} title={em}>
                  {em}
                </button>
              ))}
            </div>

            <label className="meme-label" style={{ marginTop: '0.75rem' }}>
              Font Family
            </label>
            <select
              className="meme-select"
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as FontFamily)}
            >
              {FONT_OPTIONS.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <div className="meme-slider-row">
              <label className="meme-label">Font Size</label>
              <span className="meme-slider-val">{fontSize}px</span>
            </div>
            <input
              type="range"
              min={18}
              max={120}
              value={fontSize}
              className="meme-range"
              onChange={(e) => setFontSize(Number(e.target.value))}
            />

            <div className="meme-caps-row">
              <input
                id="meme-caps"
                type="checkbox"
                checked={allCaps}
                onChange={(e) => setAllCaps(e.target.checked)}
                className="meme-checkbox"
              />
              <label htmlFor="meme-caps" className="meme-caps-label">ALL CAPS</label>
            </div>
          </section>

          {/* Style */}
          <section className="meme-section">
            <h3 className="meme-section-title">
              <Palette size={15} /> Style
            </h3>
            <div className="meme-color-row">
              <div className="meme-color-field">
                <label className="meme-label">Text Color</label>
                <div className="meme-color-wrap">
                  <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="meme-color-input" />
                  <span className="meme-color-val">{textColor.toUpperCase()}</span>
                </div>
              </div>
              <div className="meme-color-field">
                <label className="meme-label">Outline Color</label>
                <div className="meme-color-wrap">
                  <input type="color" value={strokeColor} onChange={(e) => setStrokeColor(e.target.value)} className="meme-color-input" />
                  <span className="meme-color-val">{strokeColor.toUpperCase()}</span>
                </div>
              </div>
            </div>

            <div className="meme-slider-row">
              <label className="meme-label">Outline Width</label>
              <span className="meme-slider-val">{strokeWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              value={strokeWidth}
              className="meme-range"
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
            />
          </section>

          {/* Actions */}
          <div className="meme-action-row">
            <button className="meme-reset-btn" onClick={handleReset} title="Reset all">
              <RefreshCw size={15} /> Reset
            </button>
            <button className="meme-dl-btn meme-dl-png" onClick={() => handleDownload('png')}>
              <Download size={15} /> PNG
            </button>
            <button className="meme-dl-btn meme-dl-jpg" onClick={() => handleDownload('jpg')}>
              <Download size={15} /> JPG
            </button>
          </div>
        </div>

        {/* Right: Canvas preview */}
        <div className="meme-preview-col">
          <div className="meme-canvas-wrapper">
            <canvas ref={canvasRef} className="meme-canvas" />
          </div>
          <p className="meme-canvas-hint">Preview updates live as you type.</p>
        </div>
      </div>

      <MemeGeneratorFaq />
    </div>
  );
};
