import React from 'react';

// ── Shared card/stage ─────────────────────────────────────────────────────

interface CardProps {
  label: string; filename: string; stat: string;
  isAfter?: boolean; accent: string; accentRgb: string;
  children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ label, filename, stat, isAfter, accent, accentRgb, children }) => (
  <div className="tis-card" style={isAfter ? {
    transform: 'rotate(2deg)',
    boxShadow: `0 16px 32px -8px rgba(${accentRgb},.2), 0 4px 8px -2px rgba(${accentRgb},.1)`,
    border: `1.5px solid rgba(${accentRgb},.28)`,
  } : {
    transform: 'rotate(-3deg)',
    boxShadow: '0 16px 32px -8px rgba(28,25,23,.13), 0 4px 8px -2px rgba(28,25,23,.07)',
    border: '1.5px solid rgba(28,25,23,.1)',
  }}>
    <div className="tis-topbar" style={isAfter ? {
      background: `rgba(${accentRgb},.07)`,
      color: accent,
      borderBottom: `1px solid rgba(${accentRgb},.12)`,
    } : {}}>
      {label}
    </div>
    {children}
    <div className="tis-footer">
      <span className="tis-fname">{filename}</span>
      <span className="tis-stat" style={isAfter ? { color: accent } : {}}>{stat}</span>
    </div>
  </div>
);

interface StageProps {
  beforeSvg: React.ReactNode; afterSvg: React.ReactNode;
  beforeLabel: string; afterLabel: string;
  beforeFile: string; afterFile: string;
  beforeStat: string; afterStat: string;
  badge: string; accent: string; accentRgb: string; accent2?: string;
}

const Stage: React.FC<StageProps> = (p) => (
  <div className="tis-wrap">
    <div className="tis-stage">
      <Card label={p.beforeLabel} filename={p.beforeFile} stat={p.beforeStat} accent={p.accent} accentRgb={p.accentRgb}>
        {p.beforeSvg}
      </Card>
      <div className="tis-connector">
        <div className="tis-arrow" style={{
          background: `linear-gradient(135deg,${p.accent},${p.accent2 || p.accent}CC)`,
          boxShadow: `0 5px 14px -3px rgba(${p.accentRgb},.45)`,
        }}>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
            <path d="M2.5 7.5h10M8.5 4l3.5 3.5-3.5 3.5" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="tis-badge" style={{
          background: `linear-gradient(135deg,${p.accent},${p.accent2 || p.accent}CC)`,
          boxShadow: `0 3px 8px -2px rgba(${p.accentRgb},.38)`,
        }}>
          {p.badge}
        </div>
      </div>
      <Card label={p.afterLabel} isAfter filename={p.afterFile} stat={p.afterStat} accent={p.accent} accentRgb={p.accentRgb}>
        {p.afterSvg}
      </Card>
    </div>
  </div>
);

// ── Shared landscape SVG ──────────────────────────────────────────────────

const Sky: React.FC<{ noisy?: boolean }> = ({ noisy }) => (
  <>
    <rect width="148" height="78" fill="#DBEAFE"/>
    <ellipse cx="28" cy="17" rx="17" ry="7" fill="white" opacity="0.6"/>
    <circle cx="122" cy="13" r="10" fill="#FCD34D"/>
    <polygon points="0,78 36,44 72,78" fill="#C7D2FE"/>
    <polygon points="44,78 86,36 128,78" fill="#A5B4FC"/>
    <polygon points="80,78 114,48 148,78" fill="#818CF8"/>
    <rect y="65" width="148" height="13" fill="#6EE7B7"/>
    {noisy && ([
      [10,8],[25,12],[42,6],[58,10],[75,14],[90,8],[108,11],[125,7],[138,13],
      [6,22],[18,26],[35,19],[52,23],[68,18],[84,25],[100,20],[117,24],[140,21],
      [14,35],[30,38],[47,32],[63,36],[79,31],[96,37],[113,33],[130,38],[144,34],
      [8,48],[22,51],[39,44],[55,49],[72,45],[88,52],[105,46],[122,50],[136,43],
      [12,60],[28,63],[44,57],[60,61],[76,58],[92,64],[109,59],[126,62],[142,57],
    ] as [number,number][]).map(([x, y], i) => (
      <rect key={i} x={x} y={y} width="2.5" height="2.5" fill={`rgba(28,25,23,${.08 + (i % 5) * .05})`}/>
    ))}
  </>
);

// ── 1. Batch Converter ────────────────────────────────────────────────────

export const BatchConverterIllustration: React.FC = () => (
  <Stage
    beforeLabel="ORIGINAL" afterLabel="CONVERTED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <rect x="8" y="8" width="26" height="12" rx="3" fill="rgba(28,25,23,.5)"/>
        <text x="13" y="17.5" fill="white" fontSize="6.5" fontWeight="800" fontFamily="system-ui,sans-serif">JPG</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <rect x="8" y="8" width="32" height="12" rx="3" fill="rgba(13,148,136,.85)"/>
        <text x="11" y="17.5" fill="white" fontSize="6.5" fontWeight="800" fontFamily="system-ui,sans-serif">WebP</text>
        <rect x="90" y="8" width="20" height="10" rx="2" fill="rgba(13,148,136,.18)"/>
        <text x="93" y="16" fill="#0D9488" fontSize="5.5" fontWeight="700" fontFamily="system-ui,sans-serif">PNG</text>
        <rect x="113" y="8" width="24" height="10" rx="2" fill="rgba(13,148,136,.18)"/>
        <text x="115" y="16" fill="#0D9488" fontSize="5.5" fontWeight="700" fontFamily="system-ui,sans-serif">AVIF</text>
      </svg>
    }
    beforeFile="photo.jpg" afterFile="photo.webp"
    beforeStat="4.2 MB" afterStat="1.1 MB · WebP"
    badge="CONVERT" accent="#0D9488" accentRgb="13,148,136"
  />
);

// ── 2. SVG Optimizer ──────────────────────────────────────────────────────

export const SvgOptimizerIllustration: React.FC = () => (
  <Stage
    beforeLabel="ORIGINAL" afterLabel="OPTIMIZED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F8FAFC"/>
        {([8,15,22,29,36,52,59,66] as number[]).map((y, i) => (
          <rect key={i} x="8" y={y} width={([72,58,84,48,65,70,52,80] as number[])[i]} height="3.5" rx="1.5" fill="#E2E8F0"/>
        ))}
        <path d="M118 14 L121.5 23 L131 23 L124 28.5 L126.5 37 L118 32 L109.5 37 L112 28.5 L105 23 L114.5 23 Z"
          fill="rgba(16,185,129,.2)" stroke="#10B981" strokeWidth="1"/>
        {([118,121.5,131,124,126.5,118,109.5,112,105,114.5] as number[]).map((cx, i) => (
          <circle key={i} cx={cx} cy={([14,23,23,28.5,37,32,37,28.5,23,23] as number[])[i]} r="2.2" fill="#6366F1"/>
        ))}
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F8FAFC"/>
        {([10,19,28,52,61,70] as number[]).map((y, i) => (
          <rect key={i} x="8" y={y} width={([45,32,52,42,28,48] as number[])[i]} height="3.5" rx="1.5" fill="#D1FAE5"/>
        ))}
        <path d="M118 14 L121.5 23 L131 23 L124 28.5 L126.5 37 L118 32 L109.5 37 L112 28.5 L105 23 L114.5 23 Z" fill="#10B981"/>
        <circle cx="133" cy="11" r="7" fill="#10B981"/>
        <path d="M129.5 11 L132 13.5 L136.5 8" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    }
    beforeFile="icon.svg" afterFile="icon.svg"
    beforeStat="48.3 KB" afterStat="8.1 KB"
    badge="−83%" accent="#10B981" accentRgb="16,185,129" accent2="#6366F1"
  />
);

// ── 3. EXIF Stripper ──────────────────────────────────────────────────────

export const ExifStripperIllustration: React.FC = () => (
  <Stage
    beforeLabel="WITH EXIF" afterLabel="STRIPPED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <rect x="6" y="6" width="60" height="38" rx="3" fill="rgba(15,23,42,.65)"/>
        <circle cx="16" cy="16" r="4" fill="#F43F5E"/>
        <path d="M16 21 L16 24" stroke="#F43F5E" strokeWidth="1.5" strokeLinecap="round"/>
        <text x="23" y="18.5" fill="white" fontSize="5.5" fontWeight="600" fontFamily="system-ui,sans-serif">37.7749° N</text>
        <text x="23" y="24.5" fill="rgba(255,255,255,.65)" fontSize="4.5" fontFamily="system-ui,sans-serif">122.4194° W</text>
        <rect x="10" y="28" width="10" height="8" rx="1.5" fill="rgba(255,255,255,.8)"/>
        <circle cx="15" cy="32" r="2" fill="#DBEAFE"/>
        <text x="23" y="32" fill="white" fontSize="5.5" fontWeight="600" fontFamily="system-ui,sans-serif">iPhone 15</text>
        <text x="23" y="38" fill="rgba(255,255,255,.65)" fontSize="4.5" fontFamily="system-ui,sans-serif">f/1.6 · 4K</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <circle cx="22" cy="20" r="15" fill="rgba(244,63,94,.12)"/>
        <circle cx="22" cy="20" r="11" fill="#F43F5E"/>
        <path d="M22 13 L29 15.5 V20 C29 23.8 26 26.8 22 28.5 C18 26.8 15 23.8 15 20 V15.5 Z" fill="white" opacity="0.9"/>
        <path d="M18.5 20 L21.5 23 L25.5 17" stroke="#F43F5E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    }
    beforeFile="photo.jpg" afterFile="photo.jpg"
    beforeStat="GPS + Camera" afterStat="Clean · No EXIF"
    badge="STRIP" accent="#F43F5E" accentRgb="244,63,94"
  />
);

// ── 4. Image Resizer ──────────────────────────────────────────────────────

export const ImageResizerIllustration: React.FC = () => (
  <Stage
    beforeLabel="ORIGINAL" afterLabel="RESIZED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F3F4F6"/>
        <rect x="8" y="8" width="132" height="62" rx="3" fill="#DBEAFE" stroke="#A5B4FC" strokeWidth="1.5"/>
        <ellipse cx="30" cy="26" rx="15" ry="6" fill="white" opacity="0.6"/>
        <circle cx="118" cy="20" r="9" fill="#FCD34D"/>
        <polygon points="8,70 44,44 80,70" fill="#C7D2FE"/>
        <polygon points="54,70 90,36 126,70" fill="#A5B4FC"/>
        <rect x="8" y="62" width="132" height="8" fill="#6EE7B7"/>
        <rect x="38" y="32" width="72" height="16" rx="3" fill="rgba(0,0,0,.45)"/>
        <text x="74" y="43" fill="white" fontSize="7.5" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle">1920 × 1080</text>
        <rect x="8" y="8" width="6" height="6" rx="1" fill="#7C3AED"/>
        <rect x="134" y="8" width="6" height="6" rx="1" fill="#7C3AED"/>
        <rect x="8" y="64" width="6" height="6" rx="1" fill="#7C3AED"/>
        <rect x="134" y="64" width="6" height="6" rx="1" fill="#7C3AED"/>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F3F4F6"/>
        <rect x="8" y="8" width="132" height="62" rx="3" fill="none" stroke="#DDD" strokeWidth="1" strokeDasharray="4,3"/>
        <rect x="26" y="17" width="96" height="44" rx="3" fill="#DBEAFE" stroke="#7C3AED" strokeWidth="1.5"/>
        <ellipse cx="44" cy="30" rx="12" ry="5" fill="white" opacity="0.6"/>
        <circle cx="108" cy="25" r="8" fill="#FCD34D"/>
        <polygon points="26,61 54,40 82,61" fill="#C7D2FE"/>
        <polygon points="62,61 94,34 122,61" fill="#A5B4FC"/>
        <rect x="26" y="54" width="96" height="7" fill="#6EE7B7"/>
        <rect x="42" y="33" width="64" height="14" rx="3" fill="rgba(124,58,237,.7)"/>
        <text x="74" y="43" fill="white" fontSize="7.5" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle">800 × 450</text>
        <rect x="26" y="17" width="5" height="5" rx="1" fill="#7C3AED"/>
        <rect x="117" y="17" width="5" height="5" rx="1" fill="#7C3AED"/>
        <rect x="26" y="56" width="5" height="5" rx="1" fill="#7C3AED"/>
        <rect x="117" y="56" width="5" height="5" rx="1" fill="#7C3AED"/>
      </svg>
    }
    beforeFile="image.jpg" afterFile="image.jpg"
    beforeStat="1920 × 1080" afterStat="800 × 450"
    badge="RESIZE" accent="#7C3AED" accentRgb="124,58,237"
  />
);

// ── 5. GIF Maker ──────────────────────────────────────────────────────────

export const GifMakerIllustration: React.FC = () => (
  <Stage
    beforeLabel="FRAMES" afterLabel="ANIMATED GIF"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFF7ED"/>
        <g transform="rotate(8,76,36)">
          <rect x="38" y="10" width="68" height="46" rx="4" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="1"/>
          <rect x="38" y="44" width="68" height="12" rx="0" fill="#FDE68A" opacity="0.7"/>
        </g>
        <g transform="rotate(3,76,36)">
          <rect x="38" y="10" width="68" height="46" rx="4" fill="#FED7AA" stroke="#FDBA74" strokeWidth="1"/>
          <rect x="38" y="44" width="68" height="12" rx="0" fill="#FDBA74" opacity="0.7"/>
        </g>
        <rect x="38" y="10" width="68" height="46" rx="4" fill="#DBEAFE" stroke="#EA580C" strokeWidth="1.5"/>
        <ellipse cx="56" cy="26" rx="13" ry="5" fill="white" opacity="0.6"/>
        <circle cx="96" cy="21" r="8" fill="#FCD34D"/>
        <polygon points="38,56 58,40 78,56" fill="#C7D2FE"/>
        <polygon points="66,56 90,36 114,56" fill="#A5B4FC"/>
        <rect x="38" y="50" width="68" height="6" fill="#6EE7B7"/>
        <rect x="42" y="14" width="22" height="9" rx="2" fill="rgba(234,88,12,.85)"/>
        <text x="45" y="21.5" fill="white" fontSize="6" fontWeight="700" fontFamily="system-ui,sans-serif">FR 1</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFF7ED"/>
        <rect x="10" y="8" width="128" height="62" rx="5" fill="#DBEAFE" stroke="#EA580C" strokeWidth="2"/>
        <ellipse cx="32" cy="24" rx="16" ry="6" fill="white" opacity="0.6"/>
        <circle cx="126" cy="18" r="9" fill="#FCD34D"/>
        <polygon points="10,70 46,44 82,70" fill="#C7D2FE"/>
        <polygon points="56,70 94,36 132,70" fill="#A5B4FC"/>
        <rect x="10" y="62" width="128" height="8" fill="#6EE7B7"/>
        <rect x="10" y="8" width="38" height="15" rx="3" fill="rgba(234,88,12,.88)"/>
        <text x="15" y="19" fill="white" fontSize="9" fontWeight="900" fontFamily="system-ui,sans-serif">GIF</text>
        <rect x="100" y="10" width="34" height="11" rx="3" fill="rgba(0,0,0,.35)"/>
        <text x="106" y="18.5" fill="white" fontSize="6" fontWeight="700" fontFamily="system-ui,sans-serif">∞ loop</text>
      </svg>
    }
    beforeFile="frame_1.jpg +2" afterFile="animation.gif"
    beforeStat="3 frames" afterStat="Loop forever"
    badge="GIF" accent="#EA580C" accentRgb="234,88,12" accent2="#F59E0B"
  />
);

// ── 6. Watermark Adder ────────────────────────────────────────────────────

export const WatermarkAdderIllustration: React.FC = () => (
  <Stage
    beforeLabel="ORIGINAL" afterLabel="WATERMARKED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <text x="44" y="34" fill="rgba(255,255,255,.38)" fontSize="7.5" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle" transform="rotate(-18,44,28)">© MyBrand</text>
        <text x="100" y="56" fill="rgba(255,255,255,.38)" fontSize="7.5" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle" transform="rotate(-18,100,50)">© MyBrand</text>
        <rect x="6" y="6" width="50" height="13" rx="3" fill="rgba(79,70,229,.8)"/>
        <text x="10" y="15.5" fill="white" fontSize="6" fontWeight="700" fontFamily="system-ui,sans-serif">© Watermark</text>
      </svg>
    }
    beforeFile="photo.jpg" afterFile="photo.jpg"
    beforeStat="No watermark" afterStat="© Protected"
    badge="MARK" accent="#4F46E5" accentRgb="79,70,229"
  />
);

// ── 7. Photo Denoiser ─────────────────────────────────────────────────────

export const PhotoDenoiserIllustration: React.FC = () => (
  <Stage
    beforeLabel="NOISY" afterLabel="DENOISED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky noisy/>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <circle cx="22" cy="16" r="13" fill="rgba(124,58,237,.12)"/>
        <circle cx="22" cy="16" r="10" fill="#7C3AED"/>
        <path d="M22 10 L23.3 14.7 L28 16 L23.3 17.3 L22 22 L20.7 17.3 L16 16 L20.7 14.7 Z" fill="white"/>
      </svg>
    }
    beforeFile="photo.jpg" afterFile="photo.jpg"
    beforeStat="High noise" afterStat="Smooth · Sharp"
    badge="DENOISE" accent="#7C3AED" accentRgb="124,58,237" accent2="#EC4899"
  />
);

// ── 8. Color Palette Extractor ────────────────────────────────────────────

export const ColorPaletteExtractorIllustration: React.FC = () => (
  <Stage
    beforeLabel="SOURCE IMAGE" afterLabel="PALETTE"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <circle cx="30" cy="60" r="5" fill="#6EE7B7" stroke="white" strokeWidth="1.5"/>
        <circle cx="80" cy="50" r="5" fill="#A5B4FC" stroke="white" strokeWidth="1.5"/>
        <circle cx="120" cy="60" r="5" fill="#818CF8" stroke="white" strokeWidth="1.5"/>
        <circle cx="55" cy="66" r="5" fill="#34D399" stroke="white" strokeWidth="1.5"/>
        <circle cx="104" cy="12" r="5" fill="#FCD34D" stroke="white" strokeWidth="1.5"/>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F8FAFC"/>
        {([
          ['#BFDBFE', 10, '#BFDBFE'],
          ['#A5B4FC', 39, '#A5B4FC'],
          ['#FCD34D', 68, '#FCD34D'],
          ['#6EE7B7', 97, '#6EE7B7'],
          ['#818CF8', 126, '#818CF8'],
        ] as [string, number, string][]).map(([color, x, label]) => (
          <g key={x}>
            <rect x={x} y="12" width="25" height="46" rx="4" fill={color}/>
            <text x={x + 12.5} y="67" fill="#94A3B8" fontSize="4.2" fontFamily="system-ui,sans-serif" textAnchor="middle">{label}</text>
          </g>
        ))}
      </svg>
    }
    beforeFile="photo.jpg" afterFile="palette.png"
    beforeStat="Any image" afterStat="5 colors"
    badge="EXTRACT" accent="#14B8A6" accentRgb="20,184,166" accent2="#F43F5E"
  />
);

// ── 10. QR Code Generator ────────────────────────────────────────────────

export const QRCodeGeneratorIllustration: React.FC = () => (
  <Stage
    beforeLabel="ENTER DATA" afterLabel="QR GENERATED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFF7ED"/>
        <rect x="8" y="5" width="22" height="11" rx="2.5" fill="#F97316"/>
        <text x="19" y="13" fill="white" fontSize="6" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle">URL</text>
        <rect x="33" y="5" width="26" height="11" rx="2.5" fill="rgba(124,58,237,.12)"/>
        <text x="46" y="13" fill="#7C3AED" fontSize="5.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">WiFi</text>
        <rect x="62" y="5" width="28" height="11" rx="2.5" fill="rgba(5,150,105,.12)"/>
        <text x="76" y="13" fill="#059669" fontSize="5.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">vCard</text>
        <rect x="93" y="5" width="26" height="11" rx="2.5" fill="rgba(37,99,235,.12)"/>
        <text x="106" y="13" fill="#2563EB" fontSize="5.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">Email</text>
        <rect x="122" y="5" width="18" height="11" rx="2.5" fill="rgba(8,145,178,.12)"/>
        <text x="131" y="13" fill="#0891B2" fontSize="5.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">SMS</text>
        <rect x="8" y="20" width="132" height="20" rx="4" fill="white" stroke="#FED7AA" strokeWidth="1.5"/>
        <rect x="12" y="23.5" width="17" height="13" rx="2" fill="#FFF7ED" stroke="#FDE68A" strokeWidth="1"/>
        <text x="20.5" y="32" fill="#F97316" fontSize="5.5" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle">url</text>
        <rect x="33" y="25" width="100" height="10" rx="2" fill="#F8FAFC"/>
        <text x="37" y="32" fill="#94A3B8" fontSize="5.5" fontFamily="system-ui,sans-serif">https://example.com</text>
        <rect x="8" y="44" width="28" height="10" rx="2" fill="rgba(29,161,242,.1)"/>
        <text x="22" y="51.5" fill="#1DA1F2" fontSize="5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">TW/X</text>
        <rect x="40" y="44" width="18" height="10" rx="2" fill="rgba(24,119,242,.1)"/>
        <text x="49" y="51.5" fill="#1877F2" fontSize="5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">FB</text>
        <rect x="62" y="44" width="16" height="10" rx="2" fill="rgba(10,102,194,.1)"/>
        <text x="70" y="51.5" fill="#0A66C2" fontSize="5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">LI</text>
        <rect x="82" y="44" width="24" height="10" rx="2" fill="rgba(37,211,102,.1)"/>
        <text x="94" y="51.5" fill="#25D366" fontSize="5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">WA</text>
        <rect x="110" y="44" width="14" height="10" rx="2" fill="rgba(255,0,0,.1)"/>
        <text x="117" y="51.5" fill="#FF0000" fontSize="5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">YT</text>
        <rect x="128" y="44" width="12" height="10" rx="2" fill="rgba(225,48,108,.1)"/>
        <text x="134" y="51.5" fill="#E1306C" fontSize="5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">IG</text>
        <rect x="8" y="58" width="22" height="10" rx="2" fill="rgba(239,68,68,.1)"/>
        <text x="19" y="65.5" fill="#EF4444" fontSize="4.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">Phone</text>
        <rect x="34" y="58" width="30" height="10" rx="2" fill="rgba(239,68,68,.1)"/>
        <text x="49" y="65.5" fill="#EF4444" fontSize="4.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">Location</text>
        <rect x="68" y="58" width="26" height="10" rx="2" fill="rgba(245,158,11,.1)"/>
        <text x="81" y="65.5" fill="#F59E0B" fontSize="4.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">Event</text>
        <rect x="98" y="58" width="28" height="10" rx="2" fill="rgba(28,25,23,.1)"/>
        <text x="112" y="65.5" fill="#1C1917" fontSize="4.5" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">Twitter/X</text>
        <rect x="130" y="58" width="10" height="10" rx="2" fill="rgba(28,25,23,.08)"/>
        <text x="135" y="65.5" fill="#1C1917" fontSize="4" fontWeight="700" fontFamily="system-ui,sans-serif" textAnchor="middle">+3</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="white"/>
        <rect x="38" y="3" width="72" height="72" rx="5" fill="rgba(249,115,22,.05)" stroke="rgba(249,115,22,.18)" strokeWidth="1"/>
        {/* Finder top-left */}
        <rect x="43" y="7" width="21" height="21" rx="1.5" fill="#1C1917"/>
        <rect x="46" y="10" width="15" height="15" rx=".5" fill="white"/>
        <rect x="49" y="13" width="9" height="9" fill="#1C1917"/>
        {/* Finder top-right */}
        <rect x="83" y="7" width="21" height="21" rx="1.5" fill="#1C1917"/>
        <rect x="86" y="10" width="15" height="15" rx=".5" fill="white"/>
        <rect x="89" y="13" width="9" height="9" fill="#1C1917"/>
        {/* Finder bottom-left */}
        <rect x="43" y="48" width="21" height="21" rx="1.5" fill="#1C1917"/>
        <rect x="46" y="51" width="15" height="15" rx=".5" fill="white"/>
        <rect x="49" y="54" width="9" height="9" fill="#1C1917"/>
        {/* Data modules */}
        {([
          [7,0],[9,0],[11,0],[8,1],[10,1],[7,2],[9,2],[11,2],[8,3],[10,3],[7,4],[9,4],[11,4],[8,5],[10,5],[7,6],[9,6],[11,6],
          [0,7],[2,7],[4,7],[6,7],[8,7],[10,7],[12,7],[14,7],[16,7],[18,7],
          [1,8],[3,8],[5,8],[7,8],[9,8],[11,8],[13,8],[15,8],[17,8],[19,8],
          [0,9],[2,9],[4,9],[6,9],[8,9],[10,9],[12,9],[14,9],[16,9],[18,9],
          [1,10],[3,10],[5,10],[7,10],[9,10],[11,10],[13,10],[15,10],[17,10],[19,10],
          [0,11],[2,11],[4,11],[6,11],[8,11],[10,11],[12,11],[14,11],[16,11],[18,11],
          [1,12],[3,12],[5,12],[7,12],[9,12],[11,12],[13,12],[15,12],[17,12],[19,12],
          [7,13],[9,13],[11,13],[13,13],[15,13],[17,13],[19,13],
          [8,14],[10,14],[12,14],[14,14],[16,14],[18,14],
          [7,15],[9,15],[11,15],[13,15],[15,15],[17,15],[19,15],
          [8,16],[10,16],[12,16],[14,16],[16,16],[18,16],
          [7,17],[9,17],[11,17],[13,17],[15,17],[17,17],[19,17],
          [8,18],[10,18],[12,18],[14,18],[16,18],[18,18],
          [7,19],[9,19],[11,19],[13,19],[15,19],[17,19],[19,19],
        ] as [number,number][]).map(([col, row]) => (
          <rect key={`${col}-${row}`} x={43+col*3} y={7+row*3} width="3" height="3" fill="#1C1917"/>
        ))}
      </svg>
    }
    beforeFile="input.url" afterFile="qrcode.svg"
    beforeStat="16 QR types" afterStat="PNG · SVG · WebP"
    badge="GENERATE" accent="#F97316" accentRgb="249,115,22"
  />
);

// ── 11. Meme Generator ────────────────────────────────────────────────────

export const MemeGeneratorIllustration: React.FC = () => (
  <Stage
    beforeLabel="PHOTO" afterLabel="MEME READY"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <Sky/>
        <text x="74" y="16" fill="none" stroke="#000000" strokeWidth="4.5" strokeLinejoin="round" fontSize="9" fontWeight="900" fontFamily="Impact, Arial Black, system-ui, sans-serif" textAnchor="middle">WHEN YOUR</text>
        <text x="74" y="16" fill="white" fontSize="9" fontWeight="900" fontFamily="Impact, Arial Black, system-ui, sans-serif" textAnchor="middle">WHEN YOUR</text>
        <text x="74" y="71" fill="none" stroke="#000000" strokeWidth="4.5" strokeLinejoin="round" fontSize="9" fontWeight="900" fontFamily="Impact, Arial Black, system-ui, sans-serif" textAnchor="middle">CODE WORKS</text>
        <text x="74" y="71" fill="white" fontSize="9" fontWeight="900" fontFamily="Impact, Arial Black, system-ui, sans-serif" textAnchor="middle">CODE WORKS</text>
      </svg>
    }
    beforeFile="photo.jpg" afterFile="meme.png"
    beforeStat="Plain image" afterStat="Meme ready"
    badge="MEME" accent="#F59E0B" accentRgb="245,158,11" accent2="#F97316"
  />
);

// ── 9. Photo Collage Maker ────────────────────────────────────────────────

export const PhotoCollageMakerIllustration: React.FC = () => (
  <Stage
    beforeLabel="4 PHOTOS" afterLabel="COLLAGE"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F8FAFC"/>
        <g transform="rotate(-8,31,27)">
          <rect x="8" y="10" width="46" height="34" rx="3" fill="#DBEAFE" stroke="#A5B4FC" strokeWidth="1"/>
          <circle cx="44" cy="18" r="6" fill="#FCD34D"/>
        </g>
        <g transform="rotate(5,81,25)">
          <rect x="58" y="8" width="46" height="34" rx="3" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="1"/>
          <rect x="58" y="30" width="46" height="12" rx="0" fill="#6EE7B7" opacity="0.8"/>
        </g>
        <g transform="rotate(4,33,60)">
          <rect x="10" y="44" width="46" height="28" rx="3" fill="#FCE7F3" stroke="#F9A8D4" strokeWidth="1"/>
          <rect x="10" y="60" width="46" height="12" rx="0" fill="#F472B6" opacity="0.5"/>
        </g>
        <g transform="rotate(-5,83,58)">
          <rect x="60" y="42" width="46" height="30" rx="3" fill="#D1FAE5" stroke="#6EE7B7" strokeWidth="1"/>
          <circle cx="83" cy="55" r="9" fill="#10B981" opacity="0.45"/>
        </g>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFF7ED"/>
        <rect x="10" y="8" width="61" height="31" rx="0" fill="#DBEAFE"/>
        <circle cx="50" cy="18" r="7" fill="#FCD34D"/>
        <rect x="75" y="8" width="63" height="31" rx="0" fill="#FEF3C7"/>
        <rect x="75" y="28" width="63" height="11" fill="#6EE7B7" opacity="0.8"/>
        <rect x="10" y="41" width="61" height="29" rx="0" fill="#FCE7F3"/>
        <rect x="10" y="58" width="61" height="12" fill="#F472B6" opacity="0.5"/>
        <rect x="75" y="41" width="63" height="29" rx="0" fill="#D1FAE5"/>
        <circle cx="107" cy="56" r="10" fill="#10B981" opacity="0.45"/>
        <line x1="10" y1="39" x2="138" y2="39" stroke="white" strokeWidth="3.5"/>
        <line x1="73" y1="8" x2="73" y2="70" stroke="white" strokeWidth="3.5"/>
        <rect x="10" y="8" width="128" height="62" rx="4" fill="none" stroke="#EA580C" strokeWidth="2"/>
      </svg>
    }
    beforeFile="4 photos" afterFile="collage.jpg"
    beforeStat="Separate files" afterStat="1 collage"
    badge="COLLAGE" accent="#EA580C" accentRgb="234,88,12" accent2="#F59E0B"
  />
);

// ── 10. Password Generator ────────────────────────────────────────────────

export const PasswordGeneratorIllustration: React.FC = () => (
  <Stage
    beforeLabel="WEAK PASSWORD" afterLabel="STRONG PASSWORD"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FEF2F2"/>
        {/* Input field */}
        <rect x="10" y="7" width="128" height="19" rx="3" fill="white" stroke="#FCA5A5" strokeWidth="1.5"/>
        <text x="18" y="20" fontSize="8" fill="#374151" fontFamily="'Courier New', Courier, monospace">password123</text>
        {/* Strength track */}
        <rect x="10" y="31" width="128" height="4" rx="2" fill="#FEE2E2"/>
        <rect x="10" y="31" width="32" height="4" rx="2" fill="#EF4444"/>
        {/* Weak label */}
        <text x="10" y="44" fontSize="7" fontWeight="600" fill="#EF4444">Weak</text>
        {/* Char-type pills */}
        <rect x="10" y="49" width="26" height="13" rx="2" fill="#FEE2E2"/>
        <text x="23" y="58.5" fontSize="6.5" fill="#DC2626" textAnchor="middle">a-z</text>
        <rect x="40" y="49" width="26" height="13" rx="2" fill="#F3F4F6"/>
        <text x="53" y="58.5" fontSize="6.5" fill="#D1D5DB" textAnchor="middle">A-Z</text>
        <rect x="70" y="49" width="26" height="13" rx="2" fill="#FEE2E2"/>
        <text x="83" y="58.5" fontSize="6.5" fill="#DC2626" textAnchor="middle">0-9</text>
        <rect x="100" y="49" width="26" height="13" rx="2" fill="#F3F4F6"/>
        <text x="113" y="58.5" fontSize="6.5" fill="#D1D5DB" textAnchor="middle">!@#</text>
        {/* X mark at bottom-right */}
        <circle cx="135" cy="65" r="7" fill="#FEE2E2"/>
        <text x="135" y="68.5" fontSize="9" fill="#EF4444" textAnchor="middle" fontWeight="700">✕</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F0FDF4"/>
        {/* Input field */}
        <rect x="10" y="7" width="128" height="19" rx="3" fill="white" stroke="#6EE7B7" strokeWidth="1.5"/>
        <text x="18" y="20" fontSize="8" fill="#1C1917" fontFamily="'Courier New', Courier, monospace">K#9mXp$2wQr!</text>
        {/* Strength track full */}
        <rect x="10" y="31" width="128" height="4" rx="2" fill="#DCFCE7"/>
        <rect x="10" y="31" width="128" height="4" rx="2" fill="#10B981"/>
        {/* Very Strong label */}
        <text x="10" y="44" fontSize="7" fontWeight="600" fill="#10B981">Very Strong</text>
        {/* All char-type pills active */}
        <rect x="10" y="49" width="26" height="13" rx="2" fill="#DCFCE7"/>
        <text x="23" y="58.5" fontSize="6.5" fill="#059669" textAnchor="middle">a-z</text>
        <rect x="40" y="49" width="26" height="13" rx="2" fill="#DCFCE7"/>
        <text x="53" y="58.5" fontSize="6.5" fill="#059669" textAnchor="middle">A-Z</text>
        <rect x="70" y="49" width="26" height="13" rx="2" fill="#DCFCE7"/>
        <text x="83" y="58.5" fontSize="6.5" fill="#059669" textAnchor="middle">0-9</text>
        <rect x="100" y="49" width="26" height="13" rx="2" fill="#DCFCE7"/>
        <text x="113" y="58.5" fontSize="6.5" fill="#059669" textAnchor="middle">!@#</text>
        {/* Shield at bottom-right */}
        <circle cx="135" cy="65" r="7" fill="#DCFCE7"/>
        <path d="M135 60 l4 1.5 v3.5 c0 2-4 3.5-4 3.5 s-4-1.5-4-3.5 v-3.5 z" fill="#10B981"/>
      </svg>
    }
    beforeFile="password123" afterFile="K#9mXp$2wQr!"
    beforeStat="Weak · 11 chars" afterStat="Very Strong · 12+"
    badge="SECURE" accent="#7C3AED" accentRgb="124,58,237" accent2="#2563EB"
  />
);

// ── 11. Color Palette Generator ───────────────────────────────────────────

export const ColorPaletteGeneratorIllustration: React.FC = () => (
  <Stage
    beforeLabel="RANDOM COLORS" afterLabel="HARMONIOUS PALETTE"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F9FAFB"/>
        {/* Scattered random-height swatches suggesting no harmony */}
        <rect x="6"  y="22" width="20" height="36" rx="3" fill="#E74C3C"/>
        <rect x="30" y="13" width="20" height="48" rx="3" fill="#2ECC71"/>
        <rect x="54" y="27" width="20" height="28" rx="3" fill="#F39C12"/>
        <rect x="78" y="17" width="20" height="43" rx="3" fill="#3498DB"/>
        <rect x="102" y="24" width="20" height="34" rx="3" fill="#9B59B6"/>
        <text x="74" y="74" fontSize="6" fill="#9CA3AF" textAnchor="middle">no harmony</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F0F9FF"/>
        {/* Five neat equal-height analogous swatches */}
        <rect x="7"  y="9" width="24" height="56" rx="4" fill="#0369A1"/>
        <rect x="34" y="9" width="24" height="56" rx="4" fill="#0EA5E9"/>
        <rect x="61" y="9" width="24" height="56" rx="4" fill="#38BDF8"/>
        <rect x="88" y="9" width="24" height="56" rx="4" fill="#7DD3FC"/>
        <rect x="115" y="9" width="26" height="56" rx="4" fill="#BAE6FD"/>
        <text x="74" y="74" fontSize="6" fontWeight="600" fill="#0EA5E9" textAnchor="middle">Analogous</text>
      </svg>
    }
    beforeFile="5 colors" afterFile="palette.css"
    beforeStat="No harmony" afterStat="Color theory"
    badge="PALETTE" accent="#0EA5E9" accentRgb="14,165,233" accent2="#6366F1"
  />
);

// ── 12. Barcode Generator ─────────────────────────────────────────────────

export const BarcodeGeneratorIllustration: React.FC = () => (
  <Stage
    beforeLabel="PLAIN TEXT" afterLabel="BARCODE"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F8FAFC"/>
        <rect x="10" y="22" width="128" height="18" rx="3" fill="white" stroke="#E2E8F0" strokeWidth="1.5"/>
        <text x="74" y="34.5" fontSize="8" fill="#6B7280" textAnchor="middle" fontFamily="monospace">PROD-00123</text>
        <text x="74" y="60" fontSize="7" fill="#D1D5DB" textAnchor="middle">no barcode yet</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFFBEB"/>
        {/* Simulated CODE-128 bars */}
        {[12,15,17,21,23,26,28,30,34,36,39,42,44,47,49,52,54,57,60,62,65,67,70,73,75,78,81,83,86,89,91,94,96,99,102,104,107,110,112,115,117,120,123,125,128,130,133,135].map((x, i) => (
          <rect key={i} x={x} y="14" width={i % 3 === 0 ? 2 : 1} height="44" rx="0.3" fill="#1C1917"/>
        ))}
        <text x="74" y="68" fontSize="6.5" fill="#1C1917" textAnchor="middle" fontFamily="monospace">PROD-00123</text>
      </svg>
    }
    beforeFile="product-id.txt" afterFile="barcode.svg"
    beforeStat="Plain text" afterStat="CODE-128"
    badge="BARCODE" accent="#D97706" accentRgb="217,119,6" accent2="#B45309"
  />
);

// ── 13. Favicon Generator ─────────────────────────────────────────────────

export const FaviconGeneratorIllustration: React.FC = () => (
  <Stage
    beforeLabel="SOURCE IMAGE" afterLabel="ICON SET"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F8FAFC"/>
        {/* Single large app-icon candidate, centered */}
        <rect x="39" y="8" width="70" height="62" rx="10" fill="#EDE9FE" stroke="#DDD6FE" strokeWidth="1.5"/>
        {/* Lightning bolt inside */}
        <path d="M78 21 L67 43 h8 L71 57 L89 35 h-9 L85 21 Z" fill="#7C3AED" opacity="0.85"/>
        <text x="74" y="74" fontSize="5.5" fill="#A78BFA" textAnchor="middle">app-icon.png</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#F5F3FF"/>
        {/* Big 512 */}
        <rect x="6" y="8" width="46" height="46" rx="8" fill="#7C3AED"/>
        <path d="M32 16 L25 30 h6 L28 43 L41 27 h-7 L38 16 Z" fill="white" opacity="0.9"/>
        {/* 192 */}
        <rect x="57" y="8" width="28" height="28" rx="5" fill="#8B5CF6"/>
        <path d="M73 13 L69 21 h5 L71 30 L80 20 h-5 L79 13 Z" fill="white" opacity="0.9"/>
        {/* 32 */}
        <rect x="91" y="8" width="16" height="16" rx="3" fill="#A78BFA"/>
        {/* 16 */}
        <rect x="113" y="8" width="10" height="10" rx="2" fill="#C4B5FD"/>
        {/* apple-touch-icon row */}
        <rect x="57" y="42" width="20" height="20" rx="4" fill="#7C3AED" opacity="0.7"/>
        {/* .ico badge */}
        <rect x="83" y="42" width="40" height="14" rx="3" fill="#EDE9FE"/>
        <text x="103" y="52.5" fontSize="6" fontWeight="700" fill="#7C3AED" textAnchor="middle" fontFamily="monospace">.ico</text>
        {/* manifest badge */}
        <rect x="83" y="59" width="40" height="13" rx="3" fill="#EDE9FE"/>
        <text x="103" y="69" fontSize="5.5" fontWeight="600" fill="#7C3AED" textAnchor="middle">manifest</text>
        <text x="74" y="74" fontSize="5.5" fill="#7C3AED" textAnchor="middle">9 sizes + manifest</text>
      </svg>
    }
    beforeFile="app-icon.png" afterFile="favicons.zip"
    beforeStat="1 image" afterStat="11 files"
    badge="ICONS" accent="#7C3AED" accentRgb="124,58,237" accent2="#6366F1"
  />
);

// ── 14. PDF Compressor ────────────────────────────────────────────────────

export const PdfCompressorIllustration: React.FC = () => (
  <Stage
    beforeLabel="ORIGINAL PDF" afterLabel="COMPRESSED"
    beforeSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFF1F2"/>
        {/* PDF file icon */}
        <rect x="44" y="8" width="60" height="56" rx="5" fill="white" stroke="#FCA5A5" strokeWidth="1.5"/>
        <rect x="44" y="8" width="60" height="18" rx="5" fill="#FCA5A5"/>
        <rect x="44" y="18" width="60" height="8" fill="#FCA5A5"/>
        <text x="74" y="22" fontSize="7.5" fontWeight="800" fill="white" textAnchor="middle" fontFamily="system-ui,sans-serif">PDF</text>
        {/* Content lines */}
        <rect x="52" y="34" width="44" height="3.5" rx="1.5" fill="#FEE2E2"/>
        <rect x="52" y="41" width="36" height="3.5" rx="1.5" fill="#FEE2E2"/>
        <rect x="52" y="48" width="40" height="3.5" rx="1.5" fill="#FEE2E2"/>
        {/* File size badge */}
        <rect x="86" y="56" width="26" height="12" rx="3" fill="#FCA5A5"/>
        <text x="99" y="64.5" fontSize="6.5" fontWeight="700" fill="white" textAnchor="middle" fontFamily="system-ui,sans-serif">8.2 MB</text>
      </svg>
    }
    afterSvg={
      <svg viewBox="0 0 148 78" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
        <rect width="148" height="78" fill="#FFF7ED"/>
        {/* Compressed PDF icon (thinner) */}
        <rect x="44" y="14" width="60" height="44" rx="5" fill="white" stroke="#FED7AA" strokeWidth="1.5"/>
        <rect x="44" y="14" width="60" height="14" rx="5" fill="#F97316"/>
        <rect x="44" y="20" width="60" height="8" fill="#F97316"/>
        <text x="74" y="24" fontSize="7.5" fontWeight="800" fill="white" textAnchor="middle" fontFamily="system-ui,sans-serif">PDF</text>
        {/* Compressed content lines */}
        <rect x="52" y="36" width="44" height="3" rx="1.5" fill="#FED7AA"/>
        <rect x="52" y="42" width="32" height="3" rx="1.5" fill="#FED7AA"/>
        <rect x="52" y="48" width="38" height="3" rx="1.5" fill="#FED7AA"/>
        {/* Size badge */}
        <rect x="78" y="54" width="34" height="13" rx="3" fill="#F97316"/>
        <text x="88" y="63" fontSize="6" fontWeight="700" fill="white" textAnchor="middle" fontFamily="system-ui,sans-serif">2.1 MB</text>
        {/* Percentage badge */}
        <rect x="6" y="6" width="34" height="13" rx="3" fill="#DCFCE7"/>
        <text x="23" y="15.5" fontSize="6.5" fontWeight="800" fill="#16A34A" textAnchor="middle" fontFamily="system-ui,sans-serif">-74%</text>
      </svg>
    }
    beforeFile="document.pdf" afterFile="document_compressed.pdf"
    beforeStat="8.2 MB" afterStat="2.1 MB · −74%"
    badge="−74%" accent="#F97316" accentRgb="249,115,22" accent2="#EF4444"
  />
);
