import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Barcode, Download, Copy, Check, ArrowLeft,
  Zap, Shield, Layers,
} from 'lucide-react';
import { BarcodeGeneratorIllustration } from './ToolIllustration';
import { BarcodeGeneratorFaq } from './BarcodeGeneratorFaq';

interface BarcodeGeneratorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

type BarcodeFormat = 'CODE128' | 'EAN13' | 'UPCA' | 'EAN8' | 'CODE39' | 'ITF14';

const FORMAT_INFO: Record<BarcodeFormat, { label: string; placeholder: string; maxLen: number; hint: string }> = {
  CODE128: { label: 'CODE-128',  placeholder: 'Any text, e.g. PROD-00123',    maxLen: 80,  hint: 'Encodes any ASCII character. Most versatile format.' },
  EAN13:   { label: 'EAN-13',    placeholder: '13-digit GTIN, e.g. 5901234123457', maxLen: 13, hint: 'Standard product code. Enter 12 digits — check digit auto-added.' },
  UPCA:    { label: 'UPC-A',     placeholder: '12-digit UPC, e.g. 012345678905',   maxLen: 12, hint: 'US/Canada retail. Enter 11 digits — check digit auto-added.' },
  EAN8:    { label: 'EAN-8',     placeholder: '8-digit code, e.g. 12345670',   maxLen: 8,   hint: 'Compact product code. Enter 7 digits — check digit auto-added.' },
  CODE39:  { label: 'CODE-39',   placeholder: 'UPPERCASE A-Z 0-9 - . $ / + %', maxLen: 48,  hint: 'Alphanumeric. Letters, digits, and limited symbols.' },
  ITF14:   { label: 'ITF-14',    placeholder: '14-digit shipping code',         maxLen: 14,  hint: 'For cartons and shipping containers (GS1 ITF-14).' },
};

/* ── Encoding helpers ────────────────────────────────────────────────────── */

function code128Encode(text: string): boolean[] {
  // Code 128 subset B encoding
  const START_B = 104;
  const STOP = 106;
  const CODE_128_PATTERNS: string[] = [
    '11011001100','11001101100','11001100110','10010011000','10010001100',
    '10001001100','10011001000','10011000100','10001100100','11001001000',
    '11001000100','11000100100','10110011100','10011011100','10011001110',
    '10111001100','10011101100','10011100110','11001110010','11001011100',
    '11001001110','11011100100','11001110100','11101101110','11101001100',
    '11100101100','11100100110','11101100100','11100110100','11100110010',
    '11011011000','11011000110','11000110110','10100011000','10001011000',
    '10001000110','10110001000','10001101000','10001100010','11010001000',
    '11000101000','11000100010','10110111000','10110001110','10001101110',
    '10111011000','10111000110','10001110110','11101110110','11010001110',
    '11000101110','11011101000','11011100010','11011101110','11101011000',
    '11101000110','11100010110','11101101000','11101100010','11100011010',
    '11101111010','11001000010','11110001010','10100110000','10100001100',
    '10010110000','10010000110','10000101100','10000100110','10110010000',
    '10110000100','10011010000','10011000010','10000110100','10000110010',
    '11000010010','11001010000','11110111010','11000010100','10001111010',
    '10100111100','10010111100','10010011110','10111100100','10011110100',
    '10011110010','11110100100','11110010100','11110010010','11011011110',
    '11011110110','11110110110','10101111000','10100011110','10001011110',
    '10111101000','10111100010','11110101000','11110100010','10111011110',
    '10111101110','11101011110','11110101110','11010000100','11010010000',
    '11010011100','1100011101011',
  ];

  const chars: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 32 || code > 126) continue;
    chars.push(code - 32);
  }

  let checksum = START_B;
  chars.forEach((v, i) => { checksum += v * (i + 1); });
  checksum %= 103;

  const sequence = [START_B, ...chars, checksum, STOP];
  const bits: boolean[] = [];
  for (const val of sequence) {
    const pattern = CODE_128_PATTERNS[val];
    for (const ch of pattern) bits.push(ch === '1');
  }
  return bits;
}

function ean13Encode(digits: string): boolean[] | null {
  // Pad to 13 with check digit if needed
  let d = digits.replace(/\D/g, '');
  if (d.length < 12 || d.length > 13) return null;
  if (d.length === 12) {
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 1 : 3);
    d += ((10 - (sum % 10)) % 10).toString();
  }
  // Verify check digit
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 1 : 3);
  if ((10 - (sum % 10)) % 10 !== parseInt(d[12])) return null;

  const L_CODES: string[][] = [
    ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],
    ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'],
  ];
  const R_CODES = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
  const PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];

  const parityPattern = PARITY[parseInt(d[0])];
  const bits: boolean[] = [];
  const push = (s: string) => { for (const c of s) bits.push(c === '1'); };

  push('101'); // start
  for (let i = 0; i < 6; i++) {
    const parity = parityPattern[i];
    const codeSet = parity === 'L' ? 0 : 1;
    push(L_CODES[codeSet][parseInt(d[i + 1])]);
  }
  push('01010'); // middle guard
  for (let i = 7; i < 13; i++) push(R_CODES[parseInt(d[i])]);
  push('101'); // end
  return bits;
}

function upcaEncode(digits: string): boolean[] | null {
  let d = digits.replace(/\D/g, '');
  if (d.length < 11 || d.length > 12) return null;
  if (d.length === 11) {
    let sum = 0;
    for (let i = 0; i < 11; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 3 : 1);
    d += ((10 - (sum % 10)) % 10).toString();
  }
  return ean13Encode('0' + d); // UPC-A is EAN-13 with leading 0
}

function ean8Encode(digits: string): boolean[] | null {
  let d = digits.replace(/\D/g, '');
  if (d.length < 7 || d.length > 8) return null;
  if (d.length === 7) {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 3 : 1);
    d += ((10 - (sum % 10)) % 10).toString();
  }
  const L_CODES = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const R_CODES = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
  const bits: boolean[] = [];
  const push = (s: string) => { for (const c of s) bits.push(c === '1'); };
  push('101');
  for (let i = 0; i < 4; i++) push(L_CODES[parseInt(d[i])]);
  push('01010');
  for (let i = 4; i < 8; i++) push(R_CODES[parseInt(d[i])]);
  push('101');
  return bits;
}

function code39Encode(text: string): boolean[] {
  const CODE39_CHARS: Record<string, string> = {
    '0':'101001101101','1':'110100101011','2':'101100101011','3':'110110010101',
    '4':'101001101011','5':'110100110101','6':'101100110101','7':'101001011011',
    '8':'110100101101','9':'101100101101','A':'110101001011','B':'101101001011',
    'C':'110110100101','D':'101011001011','E':'110101100101','F':'101101100101',
    'G':'101010011011','H':'110101001101','I':'101101001101','J':'101011001101',
    'K':'110101010011','L':'101101010011','M':'110110101001','N':'101011010011',
    'O':'110101101001','P':'101101101001','Q':'101010110011','R':'110101011001',
    'S':'101101011001','T':'101011011001','U':'110010101011','V':'100110101011',
    'W':'110011010101','X':'100101101011','Y':'110010110101','Z':'100110110101',
    '-':'100101011011','.':'110010101101',' ':'100110101101','$':'100100100101',
    '/':'100100101001','+':'100101001001','%':'101001001001','*':'100101101101',
  };
  const bits: boolean[] = [];
  const push = (s: string) => { for (const c of s) bits.push(c === '1'); };
  const input = '*' + text.toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, '') + '*';
  for (let i = 0; i < input.length; i++) {
    if (i > 0) bits.push(false); // inter-character gap
    const pat = CODE39_CHARS[input[i]];
    if (pat) push(pat);
  }
  return bits;
}

function itf14Encode(digits: string): boolean[] | null {
  let d = digits.replace(/\D/g, '');
  if (d.length !== 14) return null;
  // ITF encodes digit pairs as interleaved 2 of 5
  const NARROW = false, WIDE = true;
  const ITF_PATTERNS: boolean[][] = [
    [NARROW,NARROW,WIDE,WIDE,NARROW],
    [WIDE,NARROW,NARROW,NARROW,WIDE],
    [NARROW,WIDE,NARROW,NARROW,WIDE],
    [WIDE,WIDE,NARROW,NARROW,NARROW],
    [NARROW,NARROW,NARROW,WIDE,WIDE],
    [WIDE,NARROW,NARROW,WIDE,NARROW],
    [NARROW,WIDE,NARROW,WIDE,NARROW],
    [NARROW,NARROW,WIDE,NARROW,WIDE],
    [WIDE,NARROW,WIDE,NARROW,NARROW],
    [NARROW,WIDE,WIDE,NARROW,NARROW],
  ];
  const bits: boolean[] = [];
  const N = 2, W = 5; // narrow=2 units, wide=5 units
  const addBar = (isWide: boolean, isBar: boolean) => {
    const count = isWide ? W : N;
    for (let i = 0; i < count; i++) bits.push(isBar);
  };
  // Start: 4 narrow bars
  for (let i = 0; i < 4; i++) addBar(false, i % 2 === 0);
  // Data pairs
  for (let i = 0; i < 14; i += 2) {
    const bars = ITF_PATTERNS[parseInt(d[i])];
    const spaces = ITF_PATTERNS[parseInt(d[i + 1])];
    for (let j = 0; j < 5; j++) {
      addBar(bars[j], true);
      addBar(spaces[j], false);
    }
  }
  // Stop: wide bar, narrow space, narrow bar
  addBar(true, true); addBar(false, false); addBar(false, true);
  return bits;
}

function encodeBits(format: BarcodeFormat, text: string): { bits: boolean[]; displayText: string } | null {
  const cleaned = text.trim();
  if (!cleaned) return null;

  let bits: boolean[] | null = null;
  let displayText = cleaned;

  switch (format) {
    case 'CODE128': bits = code128Encode(cleaned); break;
    case 'EAN13': {
      let d = cleaned.replace(/\D/g, '');
      if (d.length === 12) {
        let sum = 0;
        for (let i = 0; i < 12; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 1 : 3);
        d += ((10 - (sum % 10)) % 10).toString();
      }
      bits = ean13Encode(d);
      displayText = d || cleaned;
      break;
    }
    case 'UPCA': {
      let d = cleaned.replace(/\D/g, '');
      if (d.length === 11) {
        let sum = 0;
        for (let i = 0; i < 11; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 3 : 1);
        d += ((10 - (sum % 10)) % 10).toString();
      }
      bits = upcaEncode(d);
      displayText = d || cleaned;
      break;
    }
    case 'EAN8': {
      let d = cleaned.replace(/\D/g, '');
      if (d.length === 7) {
        let sum = 0;
        for (let i = 0; i < 7; i++) sum += parseInt(d[i]) * (i % 2 === 0 ? 3 : 1);
        d += ((10 - (sum % 10)) % 10).toString();
      }
      bits = ean8Encode(d);
      displayText = d || cleaned;
      break;
    }
    case 'CODE39': bits = code39Encode(cleaned); displayText = cleaned.toUpperCase(); break;
    case 'ITF14': bits = itf14Encode(cleaned); break;
  }

  if (!bits) return null;
  return { bits, displayText };
}

/* ── Canvas renderer ─────────────────────────────────────────────────────── */

function renderBarcode(
  canvas: HTMLCanvasElement,
  bits: boolean[],
  displayText: string,
  barHeight: number,
  fgColor: string,
  bgColor: string,
  showText: boolean,
  scale: number = 1,
) {
  const moduleW = 2 * scale;
  const quietZone = 20 * scale;
  const textH = showText ? 20 * scale : 0;
  const padding = 12 * scale;
  const totalWidth = bits.length * moduleW + quietZone * 2;
  const totalHeight = barHeight * scale + padding * 2 + textH;

  canvas.width = totalWidth;
  canvas.height = totalHeight;

  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  ctx.fillStyle = fgColor;
  const barTop = padding;
  const barBottom = barHeight * scale + padding;

  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) {
      ctx.fillRect(quietZone + i * moduleW, barTop, moduleW, barBottom - barTop);
    }
  }

  if (showText) {
    ctx.fillStyle = fgColor;
    ctx.font = `${11 * scale}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(displayText, totalWidth / 2, barBottom + 14 * scale);
  }
}

/* ── Component ───────────────────────────────────────────────────────────── */

export const BarcodeGenerator: React.FC<BarcodeGeneratorProps> = ({ addToast, onNavigateHome }) => {
  const [format, setFormat] = useState<BarcodeFormat>('CODE128');
  const [inputText, setInputText] = useState('OPTIPRESS-001');
  const [barHeight, setBarHeight] = useState(80);
  const [fgColor, setFgColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [showText, setShowText] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bitsRef = useRef<{ bits: boolean[]; displayText: string } | null>(null);

  const rerender = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const result = encodeBits(format, inputText);
    if (!result) {
      setError(getValidationError(format, inputText));
      bitsRef.current = null;
      const ctx = canvas.getContext('2d')!;
      canvas.width = 1; canvas.height = 1;
      ctx.clearRect(0, 0, 1, 1);
      return;
    }
    setError(null);
    bitsRef.current = result;
    renderBarcode(canvas, result.bits, result.displayText, barHeight, fgColor, bgColor, showText);
  }, [format, inputText, barHeight, fgColor, bgColor, showText]);

  useEffect(() => { rerender(); }, [rerender]);

  function getValidationError(fmt: BarcodeFormat, text: string): string {
    const d = text.replace(/\D/g, '');
    if (!text.trim()) return 'Please enter a value.';
    switch (fmt) {
      case 'EAN13': return d.length < 12 || d.length > 13 ? 'EAN-13 requires 12 or 13 digits.' : 'Invalid check digit.';
      case 'UPCA':  return d.length < 11 || d.length > 12 ? 'UPC-A requires 11 or 12 digits.' : 'Invalid check digit.';
      case 'EAN8':  return d.length < 7  || d.length > 8  ? 'EAN-8 requires 7 or 8 digits.' : 'Invalid check digit.';
      case 'ITF14': return d.length !== 14 ? 'ITF-14 requires exactly 14 digits.' : 'Invalid data.';
      case 'CODE39': return 'Only A-Z, 0-9, and - . $ / + % are valid.';
      default: return 'Invalid input.';
    }
  }

  const handleFormatChange = (fmt: BarcodeFormat) => {
    setFormat(fmt);
    const defaults: Record<BarcodeFormat, string> = {
      CODE128: 'OPTIPRESS-001',
      EAN13: '590123412345',
      UPCA: '01234567890',
      EAN8: '1234567',
      CODE39: 'HELLO WORLD',
      ITF14: '00012345678905',
    };
    setInputText(defaults[fmt]);
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !bitsRef.current) return;
    const hi = document.createElement('canvas');
    renderBarcode(hi, bitsRef.current.bits, bitsRef.current.displayText, barHeight, fgColor, bgColor, showText, 2);
    const link = document.createElement('a');
    link.download = `barcode-${format.toLowerCase()}.png`;
    link.href = hi.toDataURL('image/png');
    link.click();
    addToast('success', 'PNG Downloaded', 'High-res barcode saved.');
  };

  const downloadSvg = () => {
    if (!bitsRef.current) return;
    const { bits, displayText } = bitsRef.current;
    const moduleW = 2;
    const quietZone = 20;
    const textH = showText ? 20 : 0;
    const padding = 12;
    const w = bits.length * moduleW + quietZone * 2;
    const h = barHeight + padding * 2 + textH;

    let rects = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i]) {
        rects += `<rect x="${quietZone + i * moduleW}" y="${padding}" width="${moduleW}" height="${barHeight}" fill="${fgColor}"/>`;
      }
    }
    const textEl = showText
      ? `<text x="${w / 2}" y="${barHeight + padding + 14}" font-family="monospace" font-size="11" fill="${fgColor}" text-anchor="middle">${displayText}</text>`
      : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bgColor}"/>${rects}${textEl}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const link = document.createElement('a');
    link.download = `barcode-${format.toLowerCase()}.svg`;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    addToast('success', 'SVG Downloaded', 'Vector barcode saved.');
  };

  const copySvg = async () => {
    if (!bitsRef.current) return;
    const { bits, displayText } = bitsRef.current;
    const moduleW = 2, quietZone = 20, padding = 12, textH = showText ? 20 : 0;
    const w = bits.length * moduleW + quietZone * 2;
    const h = barHeight + padding * 2 + textH;
    let rects = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i]) rects += `<rect x="${quietZone + i * moduleW}" y="${padding}" width="${moduleW}" height="${barHeight}" fill="${fgColor}"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bgColor}"/>${rects}${showText ? `<text x="${w / 2}" y="${barHeight + padding + 14}" font-family="monospace" font-size="11" fill="${fgColor}" text-anchor="middle">${displayText}</text>` : ''}</svg>`;
    await navigator.clipboard.writeText(svg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    addToast('success', 'SVG Copied', 'Barcode SVG copied to clipboard.');
  };

  const info = FORMAT_INFO[format];

  return (
    <div className="bcg-page">
      {/* ── Hero ── */}
      <div className="tool-split-hero">
        <div className="tool-hero-left">
          <span className="tool-hero-eyebrow bcg-eyebrow">
            <Barcode size={13} /> Barcode Generator
          </span>
          <h1 className="tool-hero-h1">
            Generate Barcodes.<br />
            <span className="bcg-gradient">Print-Ready & Free.</span>
          </h1>
          <p className="tool-hero-p">
            Create CODE-128, EAN-13, UPC-A, EAN-8, CODE-39, and ITF-14 barcodes instantly.
            Export PNG or SVG — works offline, zero uploads.
          </p>
          <div className="tool-chip-row">
            <span className="tool-chip chip-amber"><Zap size={11} /> Instant</span>
            <span className="tool-chip chip-teal"><Shield size={11} /> 100% Local</span>
            <span className="tool-chip chip-indigo"><Layers size={11} /> 6 Formats</span>
          </div>
        </div>
        <div className="tool-hero-right">
          <BarcodeGeneratorIllustration />
          <div className="tool-mini-cards">
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-amber"><Barcode size={16} /></div>
              <div>
                <div className="tool-mini-title">6 Barcode Formats</div>
                <div className="tool-mini-desc">CODE-128, EAN-13, UPC-A, EAN-8, CODE-39, and ITF-14.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-teal"><Download size={16} /></div>
              <div>
                <div className="tool-mini-title">PNG & SVG Export</div>
                <div className="tool-mini-desc">Vector SVG for print, high-res PNG at 2× for screens.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-violet"><Shield size={16} /></div>
              <div>
                <div className="tool-mini-title">100% Private</div>
                <div className="tool-mini-desc">Barcode data never leaves your device — fully offline.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Workspace ── */}
      <div className="bcg-workspace">
        {/* Settings */}
        <div className="bcg-settings-card card">
          <div className="bcg-section-header">
            <Barcode size={15} />
            <span>Barcode Settings</span>
          </div>

          {/* Format selector */}
          <div className="bcg-field">
            <label className="bcg-label">Format</label>
            <div className="bcg-format-grid">
              {(Object.keys(FORMAT_INFO) as BarcodeFormat[]).map(fmt => (
                <button
                  key={fmt}
                  className={`bcg-format-btn ${format === fmt ? 'active' : ''}`}
                  onClick={() => handleFormatChange(fmt)}
                >
                  {FORMAT_INFO[fmt].label}
                </button>
              ))}
            </div>
            <p className="bcg-hint">{info.hint}</p>
          </div>

          {/* Text input */}
          <div className="bcg-field">
            <label className="bcg-label">Content</label>
            <input
              className={`bcg-input ${error ? 'bcg-input-error' : ''}`}
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={info.placeholder}
              maxLength={info.maxLen}
              spellCheck={false}
            />
            {error && <p className="bcg-error">{error}</p>}
          </div>

          {/* Bar height */}
          <div className="bcg-field">
            <div className="bcg-label-row">
              <label className="bcg-label">Bar Height</label>
              <span className="bcg-val">{barHeight}px</span>
            </div>
            <input
              type="range" min={40} max={160} value={barHeight}
              onChange={e => setBarHeight(Number(e.target.value))}
              className="bcg-slider"
              style={{ '--bcg-fill': `${((barHeight - 40) / 120) * 100}%` } as React.CSSProperties}
            />
          </div>

          {/* Colors */}
          <div className="bcg-field">
            <label className="bcg-label">Colors</label>
            <div className="bcg-color-row">
              <div className="bcg-color-item">
                <div className="bcg-color-swatch" style={{ background: fgColor }}>
                  <input type="color" value={fgColor} onChange={e => setFgColor(e.target.value)} title="Bar color" />
                </div>
                <span className="bcg-color-label">Bars</span>
              </div>
              <div className="bcg-color-item">
                <div className="bcg-color-swatch" style={{ background: bgColor }}>
                  <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} title="Background color" />
                </div>
                <span className="bcg-color-label">Background</span>
              </div>
            </div>
          </div>

          {/* Show text toggle */}
          <div className="bcg-field">
            <label className="bcg-toggle-row">
              <span className="bcg-label" style={{ marginBottom: 0 }}>Show text below barcode</span>
              <button
                className={`bcg-toggle ${showText ? 'on' : ''}`}
                onClick={() => setShowText(v => !v)}
                role="switch"
                aria-checked={showText}
              >
                <span className="bcg-toggle-thumb" />
              </button>
            </label>
          </div>
        </div>

        {/* Preview & export */}
        <div className="bcg-output-sidebar">
          <div className="bcg-output-card card">
            <div className="bcg-section-header">
              <Barcode size={15} />
              <span>Preview</span>
            </div>

            <div className="bcg-preview-area" style={{ background: bgColor }}>
              {error ? (
                <div className="bcg-preview-error">
                  <Barcode size={32} style={{ opacity: 0.2 }} />
                  <p>{error}</p>
                </div>
              ) : (
                <canvas ref={canvasRef} className="bcg-canvas" />
              )}
            </div>

            <div className="bcg-format-badge">
              {FORMAT_INFO[format].label}
            </div>

            <div className="bcg-download-row">
              <button className="bcg-btn-primary" onClick={downloadPng} disabled={!!error}>
                <Download size={14} /> PNG
              </button>
              <button className="bcg-btn-secondary" onClick={downloadSvg} disabled={!!error}>
                <Download size={14} /> SVG
              </button>
              <button className="bcg-btn-ghost" onClick={copySvg} disabled={!!error}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy SVG'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <BarcodeGeneratorFaq />

      {/* Back */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
