import React, { useState, useEffect, useRef, useMemo } from 'react';
import qrcode from 'qrcode';
import {
  Link2, AlignLeft, Mail, Phone, MessageSquare, MessageCircle,
  User, Wifi, MapPin, Calendar, Globe, Camera, Briefcase,
  Play, AtSign, Download, Upload, Palette, ChevronDown,
  Copy, Check, QrCode, ArrowLeft, Zap, Lock, Shield, X,
} from 'lucide-react';
import { buildQrData, getDefaultFields, type QrType } from '../utils/qrDataBuilder';
import { QRCodeGeneratorFaq } from './QRCodeGeneratorFaq';
import { QRCodeGeneratorIllustration } from './ToolIllustration';

/* ── Local types (no longer from qr-code-styling) ─────────── */
type DotType = 'square' | 'rounded' | 'dots' | 'classy' | 'classy-rounded' | 'extra-rounded';
type CornerSquareType = 'square' | 'extra-rounded' | 'dot';
type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

interface QRCodeGeneratorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface QrTypeConfig {
  id: QrType;
  label: string;
  icon: React.ElementType;
  group: string;
  color: string;
  description: string;
}

const QR_TYPES: QrTypeConfig[] = [
  { id: 'url',       label: 'URL',         icon: Link2,         group: 'Basic',   color: '#F97316', description: 'Link to any website or web page' },
  { id: 'text',      label: 'Text',        icon: AlignLeft,     group: 'Basic',   color: '#8B5CF6', description: 'Plain text message or content' },
  { id: 'email',     label: 'Email',       icon: Mail,          group: 'Basic',   color: '#2563EB', description: 'Opens email app with pre-filled fields' },
  { id: 'phone',     label: 'Phone',       icon: Phone,         group: 'Basic',   color: '#059669', description: 'Dial a phone number instantly' },
  { id: 'sms',       label: 'SMS',         icon: MessageSquare, group: 'Basic',   color: '#0891B2', description: 'Pre-filled SMS message' },
  { id: 'whatsapp',  label: 'WhatsApp',    icon: MessageCircle, group: 'Basic',   color: '#25D366', description: 'Open WhatsApp chat with a message' },
  { id: 'vcard',     label: 'vCard',       icon: User,          group: 'Contact', color: '#EA580C', description: 'Full contact card (name, phone, email, org)' },
  { id: 'mecard',    label: 'MeCard',      icon: User,          group: 'Contact', color: '#D97706', description: 'Compact contact for Asian scanners' },
  { id: 'wifi',      label: 'WiFi',        icon: Wifi,          group: 'Tech',    color: '#7C3AED', description: 'Auto-connect to a WiFi network' },
  { id: 'location',  label: 'Location',    icon: MapPin,        group: 'Tech',    color: '#EF4444', description: 'GPS coordinates or map pin' },
  { id: 'event',     label: 'Event',       icon: Calendar,      group: 'Tech',    color: '#F59E0B', description: 'Calendar event with date and details' },
  { id: 'twitter',   label: 'Twitter / X', icon: AtSign,        group: 'Social',  color: '#1C1917', description: 'Link to a Twitter / X profile' },
  { id: 'instagram', label: 'Instagram',   icon: Camera,        group: 'Social',  color: '#E1306C', description: 'Link to an Instagram profile' },
  { id: 'linkedin',  label: 'LinkedIn',    icon: Briefcase,     group: 'Social',  color: '#0A66C2', description: 'LinkedIn profile or company page' },
  { id: 'youtube',   label: 'YouTube',     icon: Play,          group: 'Social',  color: '#FF0000', description: 'YouTube channel or video link' },
  { id: 'facebook',  label: 'Facebook',    icon: Globe,         group: 'Social',  color: '#1877F2', description: 'Facebook profile or page' },
];

const DOT_STYLES: { id: DotType; label: string }[] = [
  { id: 'square',          label: 'Square' },
  { id: 'rounded',         label: 'Rounded' },
  { id: 'dots',            label: 'Dots' },
  { id: 'classy',          label: 'Classy' },
  { id: 'classy-rounded',  label: 'Classy+' },
  { id: 'extra-rounded',   label: 'Soft' },
];

const CORNER_STYLES: { id: CornerSquareType; label: string }[] = [
  { id: 'square',        label: 'Square' },
  { id: 'extra-rounded', label: 'Rounded' },
  { id: 'dot',           label: 'Dot' },
];

const ERR_LEVELS: { id: ErrorCorrectionLevel; label: string; tip: string }[] = [
  { id: 'L', label: 'L', tip: '~7%  — lightest, smallest' },
  { id: 'M', label: 'M', tip: '~15% — default' },
  { id: 'Q', label: 'Q', tip: '~25% — robust' },
  { id: 'H', label: 'H', tip: '~30% — use with logos' },
];

/* ── Dot style mini-preview ──────────────────────────────── */
function DotPreview({ type }: { type: DotType }) {
  const r = {
    square:           '1px',
    rounded:          '4px',
    dots:             '50%',
    classy:           '4px 0 4px 0',
    'classy-rounded': '6px 2px 6px 2px',
    'extra-rounded':  '8px',
  }[type] ?? '1px';

  return (
    <div className="qrg-dot-preview">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="qrg-dot-preview-cell" style={{ borderRadius: r }} />
      ))}
    </div>
  );
}

/* ── Field renderer ──────────────────────────────────────── */
function FieldInput({
  label, name, type = 'text', value, onChange, placeholder, required, hint, rows,
  options,
}: {
  label: string; name: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; required?: boolean; hint?: string; rows?: number;
  options?: { value: string; label: string }[];
}) {
  const id = `qrg-field-${name}`;
  return (
    <div className="qrg-field">
      <label htmlFor={id} className="qrg-field-label">
        {label}{required && <span className="qrg-required">*</span>}
      </label>
      {type === 'textarea' ? (
        <textarea id={id} className="qrg-textarea" value={value}
          onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows || 3} />
      ) : type === 'select' && options ? (
        <select id={id} className="qrg-select" value={value} onChange={e => onChange(e.target.value)}>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input id={id} type={type} className="qrg-input" value={value}
          onChange={e => onChange(e.target.value)} placeholder={placeholder} />
      )}
      {hint && <p className="qrg-field-hint">{hint}</p>}
    </div>
  );
}

function renderTypeFields(
  type: QrType,
  fields: Record<string, string>,
  set: (key: string, val: string) => void,
) {
  const f = (key: string, val: string) => set(key, val);

  switch (type) {
    case 'url':
      return <FieldInput label="Website URL" name="url" type="url" value={fields.url} onChange={v => f('url', v)} placeholder="https://example.com" required hint="Must start with https:// or http://" />;

    case 'text':
      return <FieldInput label="Text Content" name="text" type="textarea" value={fields.text} onChange={v => f('text', v)} placeholder="Enter any text…" required rows={5} hint="Encodes plain text. Most camera QR scanners will display the text directly. URL-only scanner apps may show 'not found' — that is expected." />;

    case 'email':
      return (<>
        <FieldInput label="Email Address" name="email" type="email" value={fields.email} onChange={v => f('email', v)} placeholder="hello@example.com" required />
        <FieldInput label="Subject" name="subject" value={fields.subject} onChange={v => f('subject', v)} placeholder="Email subject (optional)" />
        <FieldInput label="Body / Message" name="body" type="textarea" value={fields.body} onChange={v => f('body', v)} placeholder="Pre-filled message body (optional)" rows={3} />
      </>);

    case 'phone':
      return <FieldInput label="Phone Number" name="phone" type="tel" value={fields.phone} onChange={v => f('phone', v)} placeholder="+1 555 000 0000" required hint="Include country code (e.g. +1 for US)" />;

    case 'sms':
      return (<>
        <FieldInput label="Phone Number" name="phone" type="tel" value={fields.phone} onChange={v => f('phone', v)} placeholder="+1 555 000 0000" required hint="Include country code" />
        <FieldInput label="Message" name="message" type="textarea" value={fields.message} onChange={v => f('message', v)} placeholder="Pre-filled SMS text (optional)" rows={3} />
      </>);

    case 'whatsapp':
      return (<>
        <FieldInput label="Phone Number" name="phone" type="tel" value={fields.phone} onChange={v => f('phone', v)} placeholder="15550001234" required hint="Digits only, with country code, no spaces or dashes" />
        <FieldInput label="Pre-filled Message" name="message" type="textarea" value={fields.message} onChange={v => f('message', v)} placeholder="Hi! I found your contact via QR…" rows={3} />
      </>);

    case 'vcard':
      return (<>
        <div className="qrg-field-row">
          <FieldInput label="First Name" name="firstName" value={fields.firstName} onChange={v => f('firstName', v)} placeholder="John" required />
          <FieldInput label="Last Name" name="lastName" value={fields.lastName} onChange={v => f('lastName', v)} placeholder="Doe" />
        </div>
        <FieldInput label="Phone" name="phone" type="tel" value={fields.phone} onChange={v => f('phone', v)} placeholder="+1 555 000 0000" />
        <FieldInput label="Email" name="email" type="email" value={fields.email} onChange={v => f('email', v)} placeholder="john@example.com" />
        <div className="qrg-field-row">
          <FieldInput label="Organization" name="org" value={fields.org} onChange={v => f('org', v)} placeholder="ACME Inc." />
          <FieldInput label="Job Title" name="title" value={fields.title} onChange={v => f('title', v)} placeholder="Designer" />
        </div>
        <FieldInput label="Website" name="website" type="url" value={fields.website} onChange={v => f('website', v)} placeholder="https://johndoe.com" />
        <FieldInput label="Address" name="address" value={fields.address} onChange={v => f('address', v)} placeholder="123 Main St, City, Country" />
      </>);

    case 'mecard':
      return (<>
        <div className="qrg-field-row">
          <FieldInput label="First Name" name="firstName" value={fields.firstName} onChange={v => f('firstName', v)} placeholder="John" required />
          <FieldInput label="Last Name" name="lastName" value={fields.lastName} onChange={v => f('lastName', v)} placeholder="Doe" />
        </div>
        <FieldInput label="Phone" name="phone" type="tel" value={fields.phone} onChange={v => f('phone', v)} placeholder="+15550001234" />
        <FieldInput label="Email" name="email" type="email" value={fields.email} onChange={v => f('email', v)} placeholder="john@example.com" />
        <FieldInput label="Website" name="url" type="url" value={fields.url} onChange={v => f('url', v)} placeholder="https://johndoe.com" />
        <FieldInput label="Note" name="note" value={fields.note} onChange={v => f('note', v)} placeholder="Optional note" />
      </>);

    case 'wifi':
      return (<>
        <FieldInput label="Network Name (SSID)" name="ssid" value={fields.ssid} onChange={v => f('ssid', v)} placeholder="My WiFi Network" required />
        <FieldInput label="Password" name="password" type="password" value={fields.password} onChange={v => f('password', v)} placeholder="Network password" hint="Leave blank for open networks" />
        <FieldInput label="Security Type" name="encryption" type="select" value={fields.encryption} onChange={v => f('encryption', v)}
          options={[{ value: 'WPA', label: 'WPA / WPA2 (most common)' }, { value: 'WEP', label: 'WEP (older)' }, { value: 'nopass', label: 'None (open network)' }]} />
        <FieldInput label="Hidden Network?" name="hidden" type="select" value={fields.hidden} onChange={v => f('hidden', v)}
          options={[{ value: 'false', label: 'No (visible)' }, { value: 'true', label: 'Yes (hidden SSID)' }]} />
      </>);

    case 'location': {
      const isCoords = (fields.locMode || 'coords') === 'coords';
      return (<>
        <div className="qrg-field">
          <label className="qrg-field-label">Location Input Method</label>
          <div className="qrg-loc-mode-row">
            <button
              type="button"
              className={`qrg-loc-mode-btn ${isCoords ? 'active' : ''}`}
              onClick={() => f('locMode', 'coords')}
            >
              📍 Coordinates
            </button>
            <button
              type="button"
              className={`qrg-loc-mode-btn ${!isCoords ? 'active' : ''}`}
              onClick={() => f('locMode', 'maps')}
            >
              🗺️ Google Maps URL
            </button>
          </div>
        </div>

        {isCoords ? (<>
          <div className="qrg-field-row">
            <FieldInput label="Latitude" name="lat" type="number" value={fields.lat} onChange={v => f('lat', v)} placeholder="37.7749" required hint="e.g. 37.7749" />
            <FieldInput label="Longitude" name="lng" type="number" value={fields.lng} onChange={v => f('lng', v)} placeholder="-122.4194" required hint="e.g. -122.4194" />
          </div>
          <p className="qrg-field-hint" style={{ marginTop: 0 }}>Find coordinates at <strong>maps.google.com</strong> → right-click a location → copy the lat/lng.</p>
        </>) : (<>
          <FieldInput
            label="Google Maps URL"
            name="mapsUrl"
            type="url"
            value={fields.mapsUrl}
            onChange={v => f('mapsUrl', v)}
            placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/..."
            required
            hint="Open Google Maps → navigate to a place → click Share → Copy link."
          />
          <p className="qrg-field-hint" style={{ marginTop: 0 }}>Works with short links (maps.app.goo.gl), place URLs, and directions links.</p>
        </>)}
      </>);
    }

    case 'event':
      return (<>
        <FieldInput label="Event Title" name="title" value={fields.title} onChange={v => f('title', v)} placeholder="Team Meeting" required />
        <div className="qrg-field-row">
          <FieldInput label="Start Date & Time" name="start" type="datetime-local" value={fields.start} onChange={v => f('start', v)} required />
          <FieldInput label="End Date & Time" name="end" type="datetime-local" value={fields.end} onChange={v => f('end', v)} />
        </div>
        <FieldInput label="Location" name="location" value={fields.location} onChange={v => f('location', v)} placeholder="Conference Room B or full address" />
        <FieldInput label="Description" name="description" type="textarea" value={fields.description} onChange={v => f('description', v)} placeholder="Meeting agenda or notes…" rows={3} />
      </>);

    case 'twitter':
      return <FieldInput label="Twitter / X Username or URL" name="username" value={fields.username} onChange={v => f('username', v)} placeholder="username or https://x.com/username" required hint="Enter a username (without @) or paste a full profile URL." />;

    case 'instagram':
      return <FieldInput label="Instagram Username or URL" name="username" value={fields.username} onChange={v => f('username', v)} placeholder="username or https://www.instagram.com/username/" required hint="Enter a username (without @) or paste a full profile URL." />;

    case 'linkedin':
      return <FieldInput label="LinkedIn Profile URL or Username" name="username" value={fields.username} onChange={v => f('username', v)} placeholder="yourname or full URL" required hint="e.g. johndoe or https://linkedin.com/in/johndoe" />;

    case 'youtube':
      return <FieldInput label="YouTube Channel / Video URL" name="url" type="url" value={fields.url} onChange={v => f('url', v)} placeholder="https://www.youtube.com/@channel" required hint="Paste the full channel or video URL" />;

    case 'facebook':
      return <FieldInput label="Facebook Page URL or Username" name="username" value={fields.username} onChange={v => f('username', v)} placeholder="pagename or full URL" required hint="e.g. mypagename or https://facebook.com/mypagename" />;


    default:
      return null;
  }
}

/* ── Canvas rendering helpers ────────────────────────────── */

function qrRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  r: number | [number, number, number, number],
) {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
  ctx.fill();
}

function drawDotShape(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number,
  style: DotType,
) {
  const gap = style === 'square' ? 0 : size * 0.12;
  const s = size - gap;
  const ox = x + gap / 2;
  const oy = y + gap / 2;

  switch (style) {
    case 'square':
      ctx.fillRect(ox, oy, s, s);
      break;
    case 'rounded':
      qrRoundRect(ctx, ox, oy, s, s, s * 0.28);
      break;
    case 'dots': {
      const r = s / 2;
      ctx.beginPath();
      ctx.arc(ox + r, oy + r, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'classy':
      qrRoundRect(ctx, ox, oy, s, s, [s * 0.38, 0, s * 0.38, 0]);
      break;
    case 'classy-rounded':
      qrRoundRect(ctx, ox, oy, s, s, [s * 0.38, s * 0.1, s * 0.38, s * 0.1]);
      break;
    case 'extra-rounded':
      qrRoundRect(ctx, ox, oy, s, s, s * 0.45);
      break;
    default:
      ctx.fillRect(ox, oy, s, s);
  }
}

function drawCornerShape(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, size: number,
  style: CornerSquareType,
) {
  switch (style) {
    case 'extra-rounded':
      qrRoundRect(ctx, x, y, size, size, size * 0.32);
      break;
    case 'dot': {
      const r = size / 2;
      ctx.beginPath();
      ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default:
      ctx.fillRect(x, y, size, size);
  }
}

function isInFinderPattern(row: number, col: number, moduleCount: number): boolean {
  return (
    (row < 7 && col < 7) ||
    (row < 7 && col >= moduleCount - 7) ||
    (row >= moduleCount - 7 && col < 7)
  );
}

interface RenderOpts {
  size: number;
  fgColor: string;
  bgColor: string;
  dotStyle: DotType;
  cornerStyle: CornerSquareType;
  errLevel: ErrorCorrectionLevel;
  logoImg: HTMLImageElement | null;
}

function renderQRToCanvas(canvas: HTMLCanvasElement, data: string, opts: RenderOpts) {
  const { size, fgColor, bgColor, dotStyle, cornerStyle, errLevel, logoImg } = opts;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let qrObj: { modules: { size: number; get: (r: number, c: number) => boolean | number } };
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    qrObj = (qrcode as any).create(data, { errorCorrectionLevel: errLevel });
  } catch {
    return;
  }

  const moduleCount = qrObj.modules.size;
  const marginPx = size * 0.04; // 4% margin
  const cellSize = (size - marginPx * 2) / moduleCount;

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = fgColor;

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (!qrObj.modules.get(row, col)) continue;

      const x = marginPx + col * cellSize;
      const y = marginPx + row * cellSize;

      if (isInFinderPattern(row, col, moduleCount)) {
        drawCornerShape(ctx, x, y, cellSize, cornerStyle);
      } else {
        drawDotShape(ctx, x, y, cellSize, dotStyle);
      }
    }
  }

  if (logoImg) {
    const logoSize = size * 0.22;
    const lx = (size - logoSize) / 2;
    const ly = (size - logoSize) / 2;
    const pad = size * 0.016;
    ctx.fillStyle = '#FFFFFF';
    qrRoundRect(ctx, lx - pad, ly - pad, logoSize + pad * 2, logoSize + pad * 2, pad * 1.5);
    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
  }
}

function generateSVGString(data: string, opts: Pick<RenderOpts, 'fgColor' | 'bgColor' | 'errLevel'> & { size: number }): string {
  const { size, fgColor, bgColor, errLevel } = opts;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let qrObj: { modules: { size: number; get: (r: number, c: number) => boolean | number } };
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    qrObj = (qrcode as any).create(data, { errorCorrectionLevel: errLevel });
  } catch {
    return '';
  }

  const moduleCount = qrObj.modules.size;
  const marginPx = size * 0.04;
  const cellSize = (size - marginPx * 2) / moduleCount;

  const rects: string[] = [];
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (!qrObj.modules.get(row, col)) continue;
      const x = (marginPx + col * cellSize).toFixed(2);
      const y = (marginPx + row * cellSize).toFixed(2);
      const cs = cellSize.toFixed(2);
      rects.push(`<rect x="${x}" y="${y}" width="${cs}" height="${cs}"/>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">` +
    `<rect width="${size}" height="${size}" fill="${bgColor}"/>` +
    `<g fill="${fgColor}">${rects.join('')}</g>` +
    `</svg>`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── Groups for type selector ────────────────────────────── */
const GROUP_ORDER = ['Basic', 'Contact', 'Tech', 'Social'];

/* ════════════════════════════════════════════════════════════ */
/*  Main component                                              */
/* ════════════════════════════════════════════════════════════ */
export const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({ addToast, onNavigateHome }) => {
  const [qrType, setQrType]     = useState<QrType>('url');
  const [fields,  setFields]    = useState<Record<string, string>>(getDefaultFields('url'));
  const [fgColor, setFgColor]   = useState('#1C1917');
  const [bgColor, setBgColor]   = useState('#FFFFFF');
  const [dotStyle, setDotStyle] = useState<DotType>('rounded');
  const [cornerStyle, setCornerStyle] = useState<CornerSquareType>('square');
  const [errLevel, setErrLevel] = useState<ErrorCorrectionLevel>('M');
  const [logoUrl,  setLogoUrl]  = useState('');
  const [logoImg,  setLogoImg]  = useState<HTMLImageElement | null>(null);
  const [copied,   setCopied]   = useState(false);

  const canvasRef      = useRef<HTMLCanvasElement>(null);
  const logoInputRef   = useRef<HTMLInputElement>(null);
  const customizeRef   = useRef<HTMLDivElement>(null);

  const currentTypeCfg = QR_TYPES.find(t => t.id === qrType)!;
  const qrData = useMemo(() => buildQrData(qrType, fields), [qrType, fields]);

  /* Load logo image whenever the URL changes */
  useEffect(() => {
    if (!logoUrl) { setLogoImg(null); return; }
    const img = new Image();
    img.onload = () => setLogoImg(img);
    img.onerror = () => setLogoImg(null);
    img.src = logoUrl;
  }, [logoUrl]);

  /* Render QR to canvas whenever any option changes */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderQRToCanvas(canvas, qrData || 'https://optipress.app', {
      size: 400, fgColor, bgColor, dotStyle, cornerStyle, errLevel, logoImg,
    });
  }, [qrData, fgColor, bgColor, dotStyle, cornerStyle, errLevel, logoImg]);

  const handleTypeChange = (type: QrType) => {
    setQrType(type);
    setFields(getDefaultFields(type));
  };

  const updateField = (key: string, val: string) =>
    setFields(prev => ({ ...prev, [key]: val }));

  const handleDownload = (ext: 'png' | 'svg' | 'webp') => {
    const effectiveData = qrData || 'https://optipress.app';

    if (ext === 'svg') {
      const svgStr = generateSVGString(effectiveData, { size: 1024, fgColor, bgColor, errLevel });
      if (!svgStr) { addToast('error', 'QR Error', 'Could not generate QR code.'); return; }
      triggerDownload(new Blob([svgStr], { type: 'image/svg+xml' }), 'qrcode-optipress.svg');
      addToast('success', 'Downloaded', 'QR code saved as SVG.');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    // Render a high-resolution copy for download
    const dlCanvas = document.createElement('canvas');
    renderQRToCanvas(dlCanvas, effectiveData, {
      size: 1024, fgColor, bgColor, dotStyle, cornerStyle, errLevel, logoImg,
    });

    const mimeType = ext === 'webp' ? 'image/webp' : 'image/png';
    dlCanvas.toBlob(blob => {
      if (!blob) { addToast('error', 'Download Failed', 'Could not create image.'); return; }
      triggerDownload(blob, `qrcode-optipress.${ext}`);
      addToast('success', 'Downloaded', `QR code saved as ${ext.toUpperCase()}.`);
    }, mimeType);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (logoUrl) URL.revokeObjectURL(logoUrl);
    setLogoUrl(URL.createObjectURL(file));
    setErrLevel('H');
    addToast('info', 'Logo Added', 'Error correction set to H for best readability.');
    e.target.value = '';
  };

  const groupedTypes = GROUP_ORDER.map(group => ({
    group,
    types: QR_TYPES.filter(t => t.group === group),
  }));

  return (
    <div className="animate-fade-in qrg-page">

      {/* Split hero */}
      <div className="tool-split-hero">
        <div className="tool-hero-left">
          <span className="tool-hero-eyebrow qrg-eyebrow">
            <QrCode size={12} /> QR Code Generator
          </span>
          <h1 className="tool-hero-h1">
            Generate QR Codes.<br />
            <span className="qrg-gradient-text">16 Types. Zero Uploads.</span>
          </h1>
          <p className="tool-hero-p">
            Create QR codes for URLs, contacts, WiFi, events, and social profiles — with custom dot styles and colors. 100% in-browser, never expires.
          </p>
          <div className="tool-chip-row">
            <span className="tool-chip chip-orange"><Zap size={11} /> 16 QR Types</span>
            <span className="tool-chip chip-amber"><Palette size={11} /> Custom Styles</span>
            <span className="tool-chip chip-slate"><Lock size={11} /> 100% Local</span>
            <span className="tool-chip chip-teal"><Shield size={11} /> Never Expires</span>
          </div>
        </div>
        <div className="tool-hero-right">
          <QRCodeGeneratorIllustration />
          <div className="tool-mini-cards">
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-orange"><QrCode size={16} /></div>
              <div>
                <div className="tool-mini-title">16 QR Types</div>
                <div className="tool-mini-desc">URL, WiFi, vCard, events, and social profiles in one tool.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-violet"><Palette size={16} /></div>
              <div>
                <div className="tool-mini-title">Custom Design</div>
                <div className="tool-mini-desc">Dot shapes, corner styles, colors, and optional center logo.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="qrg-main-grid">

        {/* ── Left column ──────────────────────────────────────── */}
        <div className="qrg-left-col">

          {/* Type selector — 4 grouped rows */}
          <div className="qrg-type-selector">
            {groupedTypes.map(({ group, types }) => (
              <div key={group} className="qrg-type-group">
                <span className="qrg-group-label">{group}</span>
                <div className="qrg-type-group-row">
                  {types.map(t => {
                    const Icon = t.icon;
                    const isActive = qrType === t.id;
                    return (
                      <button
                        key={t.id}
                        className={`qrg-type-tab ${isActive ? 'active' : ''}`}
                        style={isActive ? { borderColor: t.color, color: t.color, background: `${t.color}12` } : {}}
                        onClick={() => handleTypeChange(t.id)}
                        title={t.description}
                      >
                        <Icon size={13} />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Form card */}
          <div className="qrg-form-card">
            <div className="qrg-form-header">
              <div className="qrg-form-type-badge" style={{ background: `${currentTypeCfg.color}18`, color: currentTypeCfg.color, border: `1px solid ${currentTypeCfg.color}30` }}>
                {React.createElement(currentTypeCfg.icon, { size: 13 })}
                {currentTypeCfg.label}
              </div>
              <div className="qrg-form-header-text">
                <h2 className="qrg-form-title">{currentTypeCfg.label} QR Code</h2>
                <p className="qrg-form-desc">{currentTypeCfg.description}</p>
              </div>
            </div>
            <div className="qrg-form-fields">
              {renderTypeFields(qrType, fields, updateField)}
            </div>
          </div>

          {/* Customize Design section */}
          <div className="qrg-customize-card" ref={customizeRef}>
            <div className="qrg-customize-header">
              <Palette size={14} className="qrg-palette-icon" /> Customize Design
            </div>

            <div className="qrg-customize-body">

              <div className="option-group">
                <span className="options-title">Dot Style</span>
                <div className="qrg-dot-style-grid">
                  {DOT_STYLES.map(s => (
                    <button key={s.id} className={`qrg-dot-style-btn ${dotStyle === s.id ? 'active' : ''}`}
                      onClick={() => setDotStyle(s.id)} title={s.label}>
                      <DotPreview type={s.id} />
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="qrg-customize-row">
                <div className="option-group">
                  <span className="options-title">Corner Style</span>
                  <div className="options-row">
                    {CORNER_STYLES.map(s => (
                      <button key={s.id}
                        className={`format-pill qrg-corner-pill ${cornerStyle === s.id ? 'active qrg-corner-active' : ''}`}
                        onClick={() => setCornerStyle(s.id)}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="option-group">
                  <span className="options-title">Error Correction</span>
                  <div className="qrg-err-row">
                    {ERR_LEVELS.map(l => (
                      <button key={l.id} className={`qrg-err-btn ${errLevel === l.id ? 'active' : ''}`}
                        onClick={() => setErrLevel(l.id)} title={l.tip}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                  <p className="qrg-field-hint">Use <strong>H</strong> when adding a logo.</p>
                </div>
              </div>

              <div className="qrg-customize-row">
                <div className="option-group">
                  <span className="options-title">Colors</span>
                  <div className="qrg-color-row">
                    <div className="qrg-color-item">
                      <label className="qrg-color-label">Foreground</label>
                      <div className="qrg-color-input-wrap">
                        <input type="color" value={fgColor} onChange={e => setFgColor(e.target.value)} className="bgr-color-input" title="Dot / foreground color" />
                        <span className="bgr-custom-hex active" style={{ color: '#F97316' }}>{fgColor.toUpperCase()}</span>
                      </div>
                    </div>
                    <div className="qrg-color-item">
                      <label className="qrg-color-label">Background</label>
                      <div className="qrg-color-input-wrap">
                        <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} className="bgr-color-input" title="Background color" />
                        <span className="bgr-custom-hex active" style={{ color: '#F97316' }}>{bgColor.toUpperCase()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="option-group">
                  <span className="options-title">Center Logo <span className="qrg-optional-tag">optional</span></span>
                  <div className="qrg-logo-row">
                    <button className="btn qrg-logo-upload-btn" onClick={() => logoInputRef.current?.click()}>
                      <Upload size={13} /> {logoUrl ? 'Change Logo' : 'Upload Logo'}
                    </button>
                    {logoUrl && (
                      <button className="btn qrg-logo-remove-btn" onClick={() => { URL.revokeObjectURL(logoUrl); setLogoUrl(''); }}>
                        <X size={13} /> Remove
                      </button>
                    )}
                  </div>
                  {logoUrl && <img src={logoUrl} alt="Logo preview" className="qrg-logo-preview" />}
                  <input ref={logoInputRef} type="file" style={{ display: 'none' }}
                    accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={handleLogoUpload} />
                  <p className="qrg-field-hint">PNG, JPG, or SVG — set error correction to H.</p>
                </div>
              </div>

            </div>
          </div>

        </div>{/* end left col */}

        {/* ── Right column (sidebar) ───────────────────────────── */}
        <div className="qrg-sidebar">

          {/* QR Preview card */}
          <div className="qrg-preview-card">
            <div className="qrg-preview-header">
              <span className="qrg-preview-label">QR Preview</span>
              <button className="qrg-copy-btn" onClick={handleCopy} title="Copy encoded data string">
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copied!' : 'Copy data'}
              </button>
            </div>
            <div className="qrg-canvas-wrap">
              <canvas
                ref={canvasRef}
                style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '4px' }}
              />
            </div>
            <div className="qrg-download-row">
              <button className="btn qrg-btn-png" onClick={() => handleDownload('png')}>
                <Download size={14} /> PNG
              </button>
              <button className="btn qrg-btn-svg" onClick={() => handleDownload('svg')}>
                <Download size={14} /> SVG
              </button>
              <button className="btn qrg-btn-webp" onClick={() => handleDownload('webp')}>
                <Download size={14} /> WebP
              </button>
            </div>
            <button
              className="qrg-customize-scroll-btn"
              onClick={() => customizeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              <Palette size={13} /> Customize Design <ChevronDown size={13} />
            </button>
          </div>

          <button className="btn btn-ghost" onClick={onNavigateHome}
            style={{ width: '100%', gap: '0.5rem', justifyContent: 'center' }}>
            <ArrowLeft size={15} /> Back to Home
          </button>

        </div>{/* end sidebar */}
      </div>

      <QRCodeGeneratorFaq />
    </div>
  );
};
