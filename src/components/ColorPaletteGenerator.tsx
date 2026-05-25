import React, { useState, useEffect, useRef } from 'react';
import {
  Palette, Shuffle, Copy, Check, ArrowLeft,
  Zap, Layers, Sparkles,
} from 'lucide-react';
import { ColorPaletteGeneratorIllustration } from './ToolIllustration';
import { ColorPaletteGeneratorFaq } from './ColorPaletteGeneratorFaq';

interface ColorPaletteGeneratorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type HarmonyType = 'analogous' | 'complementary' | 'triadic' | 'split' | 'tetradic' | 'mono' | 'shades' | 'tints';
type ExportFormat = 'css' | 'hex' | 'json';

interface ColorEntry {
  hex: string;
  hsl: [number, number, number];
  rgb: [number, number, number];
}

const HARMONIES: { id: HarmonyType; label: string; desc: string }[] = [
  { id: 'analogous',      label: 'Analogous',       desc: 'Adjacent hues — naturally harmonious' },
  { id: 'complementary',  label: 'Complementary',   desc: 'Opposite colors — high contrast' },
  { id: 'triadic',        label: 'Triadic',          desc: '3 equidistant hues — vibrant' },
  { id: 'split',          label: 'Split-Comp',       desc: 'Softer alternative to complementary' },
  { id: 'tetradic',       label: 'Tetradic',         desc: '4 balanced hues — rich palette' },
  { id: 'mono',           label: 'Monochromatic',    desc: 'Single hue, varying lightness' },
  { id: 'shades',         label: 'Shades',           desc: 'Dark to medium tones' },
  { id: 'tints',          label: 'Tints',            desc: 'Medium to light tones' },
];

/* ── Color utilities ──────────────────────────────────────── */

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function getContrastColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? '#1C1917' : '#FFFFFF';
}

function mkColor(h: number, s: number, l: number): ColorEntry {
  const nh = ((h % 360) + 360) % 360;
  const ns = Math.min(100, Math.max(10, s));
  const nl = Math.min(95, Math.max(5, l));
  const hex = hslToHex(nh, ns, nl);
  return { hex, hsl: [Math.round(nh), Math.round(ns), Math.round(nl)], rgb: hexToRgb(hex) };
}

function generatePalette(seedHex: string, harmony: HarmonyType): ColorEntry[] {
  const [h, s, l] = hexToHsl(seedHex);
  const mk = (dh: number, ds = 0, dl = 0) => mkColor(h + dh, s + ds, l + dl);

  switch (harmony) {
    case 'analogous':
      return [mk(-60), mk(-30), mk(0), mk(30), mk(60)];
    case 'complementary':
      return [mk(0, 0, -20), mk(0), mk(0, 0, 22), mk(180, 0, -10), mk(180)];
    case 'triadic':
      return [mk(0), mk(0, 0, 18), mk(120), mk(240), mk(240, 0, 18)];
    case 'split':
      return [mk(0), mk(0, 0, 20), mk(150), mk(210), mk(180, 0, 14)];
    case 'tetradic':
      return [mk(0), mk(90), mk(180), mk(270), mk(45, 0, 16)];
    case 'mono':
      return [mk(0, 0, -30), mk(0, 0, -15), mk(0), mk(0, 0, 15), mk(0, 0, 30)];
    case 'shades':
      return [8, 22, 38, 54, 70].map(targetL => mkColor(h, s, targetL));
    case 'tints':
      return [32, 46, 60, 74, 88].map(targetL => mkColor(h, s, targetL));
    default:
      return [mk(0)];
  }
}

function buildExport(colors: ColorEntry[], format: ExportFormat): string {
  switch (format) {
    case 'css':
      return `:root {\n${colors.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n')}\n}`;
    case 'hex':
      return colors.map(c => c.hex).join('\n');
    case 'json':
      return JSON.stringify(colors.map(c => c.hex), null, 2);
  }
}

/* ════════════════════════════════════════════════════════════ */
/*  Main component                                              */
/* ════════════════════════════════════════════════════════════ */

export const ColorPaletteGenerator: React.FC<ColorPaletteGeneratorProps> = ({ addToast, onNavigateHome }) => {
  const [seedColor,    setSeedColor]    = useState('#0EA5E9');
  const [hexInput,     setHexInput]     = useState('0EA5E9');
  const [harmony,      setHarmony]      = useState<HarmonyType>('analogous');
  const [palette,      setPalette]      = useState<ColorEntry[]>([]);
  const [copiedColor,  setCopiedColor]  = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('css');
  const [exportCopied, setExportCopied] = useState(false);

  const colorInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPalette(generatePalette(seedColor, harmony));
  }, [seedColor, harmony]);

  const handleColorPicker = (e: React.ChangeEvent<HTMLInputElement>) => {
    const hex = e.target.value.toUpperCase();
    setSeedColor(hex);
    setHexInput(hex.slice(1));
  };

  const handleHexInput = (val: string) => {
    const clean = val.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6);
    setHexInput(clean);
    if (clean.length === 6) setSeedColor('#' + clean);
  };

  const randomize = () => {
    const r = () => Math.floor(Math.random() * 200 + 28).toString(16).padStart(2, '0');
    const hex = `#${r()}${r()}${r()}`.toUpperCase();
    setSeedColor(hex);
    setHexInput(hex.slice(1));
  };

  const handleCopyColor = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedColor(hex);
      setTimeout(() => setCopiedColor(null), 2000);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(buildExport(palette, exportFormat));
      setExportCopied(true);
      addToast('success', 'Copied!', 'Palette exported to clipboard.');
      setTimeout(() => setExportCopied(false), 2000);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  return (
    <div className="animate-fade-in cpg-page">

      {/* ── Split hero ───────────────────────────────────────── */}
      <div className="tool-split-hero">
        <div className="tool-hero-left">
          <span className="tool-hero-eyebrow cpg-eyebrow">
            <Palette size={12} /> Color Palette Generator
          </span>
          <h1 className="tool-hero-h1">
            Generate Harmonious<br />
            <span className="cpg-gradient-text">Color Palettes.</span>
          </h1>
          <p className="tool-hero-p">
            Pick a seed color, choose a harmony, and get a beautiful 5-color palette based on real color theory — analogous, triadic, complementary, and more.
          </p>
          <div className="tool-chip-row">
            <span className="tool-chip chip-sky"><Sparkles size={11} /> 8 Harmonies</span>
            <span className="tool-chip chip-teal"><Zap size={11} /> Instant Preview</span>
            <span className="tool-chip chip-indigo"><Layers size={11} /> CSS / Hex / JSON</span>
            <span className="tool-chip chip-slate"><Palette size={11} /> Color Theory</span>
          </div>
        </div>

        <div className="tool-hero-right">
          <ColorPaletteGeneratorIllustration />
          <div className="tool-mini-cards">
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-sky"><Sparkles size={16} /></div>
              <div>
                <div className="tool-mini-title">8 Color Harmonies</div>
                <div className="tool-mini-desc">Analogous, complementary, triadic, tetradic, monochromatic, and more.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-amber"><Zap size={16} /></div>
              <div>
                <div className="tool-mini-title">Real-time Generation</div>
                <div className="tool-mini-desc">Palette updates instantly as you adjust the seed color or harmony.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-indigo"><Layers size={16} /></div>
              <div>
                <div className="tool-mini-title">3 Export Formats</div>
                <div className="tool-mini-desc">Copy as CSS custom properties, hex codes, or JSON array.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Workspace ────────────────────────────────────────── */}
      <div className="cpg-workspace">

        {/* Controls */}
        <div className="cpg-controls">
          <div className="cpg-controls-row">

            {/* Seed color */}
            <div className="cpg-seed-group">
              <span className="cpg-control-label">Seed Color</span>
              <div className="cpg-seed-inputs">
                <button
                  className="cpg-seed-swatch"
                  style={{ background: seedColor }}
                  onClick={() => colorInputRef.current?.click()}
                  title="Click to open color picker"
                />
                <input
                  ref={colorInputRef}
                  type="color"
                  value={seedColor}
                  onChange={handleColorPicker}
                  style={{ display: 'none' }}
                />
                <div className="cpg-hex-wrap">
                  <span className="cpg-hex-hash">#</span>
                  <input
                    type="text"
                    className="cpg-hex-input"
                    value={hexInput}
                    onChange={e => handleHexInput(e.target.value)}
                    maxLength={6}
                    spellCheck={false}
                    placeholder="0EA5E9"
                  />
                </div>
              </div>
            </div>

            {/* Harmony */}
            <div className="cpg-harmony-group">
              <span className="cpg-control-label">Harmony</span>
              <div className="cpg-harmony-btns">
                {HARMONIES.map(h => (
                  <button
                    key={h.id}
                    className={`cpg-harmony-btn ${harmony === h.id ? 'active' : ''}`}
                    onClick={() => setHarmony(h.id)}
                    title={h.desc}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Randomize */}
            <button className="cpg-randomize-btn" onClick={randomize}>
              <Shuffle size={14} /> Randomize
            </button>

          </div>
        </div>

        {/* Palette swatches */}
        <div className="cpg-palette-wrap">
          <div className="cpg-palette-grid">
            {palette.map((color, i) => {
              const contrast = getContrastColor(color.hex);
              const isCopied = copiedColor === color.hex;
              return (
                <div key={i} className="cpg-swatch">
                  <div
                    className="cpg-swatch-color"
                    style={{ background: color.hex }}
                    onClick={() => handleCopyColor(color.hex)}
                    title={`Click to copy ${color.hex}`}
                  >
                    <div className="cpg-swatch-overlay" style={{ color: contrast }}>
                      {isCopied
                        ? <span className="cpg-swatch-copied"><Check size={13} /> Copied</span>
                        : <span className="cpg-swatch-click-hint"><Copy size={11} /> Copy</span>
                      }
                    </div>
                  </div>
                  <div className="cpg-swatch-info">
                    <div className="cpg-swatch-text">
                      <span className="cpg-swatch-hex">{color.hex}</span>
                      <span className="cpg-swatch-hsl">{color.hsl[0]}° {color.hsl[1]}% {color.hsl[2]}%</span>
                    </div>
                    <button
                      className={`cpg-copy-btn ${isCopied ? 'copied' : ''}`}
                      onClick={() => handleCopyColor(color.hex)}
                      title={`Copy ${color.hex}`}
                    >
                      {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Export */}
        <div className="cpg-export-section">
          <div className="cpg-export-controls">
            <span className="cpg-control-label">Export as</span>
            <div className="cpg-fmt-btns">
              {(['css', 'hex', 'json'] as ExportFormat[]).map(fmt => (
                <button
                  key={fmt}
                  className={`cpg-fmt-btn ${exportFormat === fmt ? 'active' : ''}`}
                  onClick={() => setExportFormat(fmt)}
                >
                  {fmt === 'css' ? 'CSS Vars' : fmt === 'hex' ? 'Hex Codes' : 'JSON'}
                </button>
              ))}
            </div>
            <button className="cpg-copy-export-btn" onClick={handleCopyExport}>
              {exportCopied ? <><Check size={13} /> Copied!</> : <><Copy size={13} /> Copy</>}
            </button>
          </div>
          <pre className="cpg-export-preview">{buildExport(palette, exportFormat)}</pre>
        </div>

      </div>

      <button
        className="btn btn-ghost cpg-back-btn"
        onClick={onNavigateHome}
      >
        <ArrowLeft size={15} /> Back to Home
      </button>

      <ColorPaletteGeneratorFaq />
    </div>
  );
};
