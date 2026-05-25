import React from 'react';

type Px = 'sky' | 'sun' | 'mtn' | 'mtn2' | 'gnd';

const GRID: Px[][] = [
  ['sky','sky','sky','sky','sky','sky','sky','sky','sun','sky'],
  ['sky','sky','sky','sky','sky','sky','sky','sky','sky','sky'],
  ['sky','sky','sky','mtn','sky','sky','mtn','mtn','sky','sky'],
  ['sky','sky','mtn','mtn','mtn','mtn','mtn2','mtn2','mtn','sky'],
  ['gnd','gnd','gnd','gnd','gnd','mtn','gnd','gnd','gnd','gnd'],
  ['gnd','gnd','gnd','gnd','gnd','gnd','gnd','gnd','gnd','gnd'],
];

const COLORS: Record<Px, string> = {
  sky: '#BFDBFE', sun: '#FCD34D', mtn: '#818CF8', mtn2: '#6366F1', gnd: '#6EE7B7',
};

const PixelSVG = () => (
  <svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
    {GRID.map((row, y) =>
      row.map((cell, x) => (
        <rect key={`${y}-${x}`} x={x * 20} y={y * 20} width={20} height={20} fill={COLORS[cell]} />
      ))
    )}
    {/* pixel grid lines */}
    {Array.from({ length: 11 }, (_, i) => (
      <line key={`v${i}`} x1={i * 20} y1={0} x2={i * 20} y2={120} stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
    ))}
    {Array.from({ length: 7 }, (_, i) => (
      <line key={`h${i}`} x1={0} y1={i * 20} x2={200} y2={i * 20} stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
    ))}
  </svg>
);

const CrispSVG = () => (
  <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
    <rect width="200" height="120" fill="#EEF2FF" />
    <ellipse cx="44" cy="29" rx="25" ry="11" fill="white" opacity="0.85" />
    <ellipse cx="64" cy="25" rx="18" ry="10" fill="white" opacity="0.75" />
    <ellipse cx="148" cy="33" rx="20" ry="9" fill="white" opacity="0.65" />
    <circle cx="170" cy="22" r="14" fill="#FCD34D" opacity="0.95" />
    <circle cx="170" cy="22" r="20" fill="#FDE68A" opacity="0.3" />
    <polygon points="0,120 55,55 110,120" fill="#C7D2FE" />
    <polygon points="65,120 125,46 185,120" fill="#A5B4FC" />
    <polygon points="118,120 168,60 210,120" fill="#818CF8" />
    <rect y="98" width="200" height="22" fill="#6EE7B7" />
    <rect y="110" width="200" height="10" fill="#34D399" opacity="0.7" />
    <rect x="17" y="86" width="4" height="12" fill="#065F46" />
    <polygon points="9,92 19,70 29,92" fill="#059669" />
    <rect x="176" y="88" width="4" height="10" fill="#065F46" />
    <polygon points="168,94 178,73 188,94" fill="#059669" />
  </svg>
);

export const UpscalerIllustration: React.FC = () => (
  <div className="up-illus-stage">
    {/* Before: pixelated low-res */}
    <div className="up-illus-card up-illus-before">
      <div className="up-illus-topbar up-topbar-before">ORIGINAL</div>
      <PixelSVG />
      <div className="up-illus-footer">
        <span className="up-illus-fname">photo.jpg</span>
        <span className="up-illus-dim dim-before">320 × 240</span>
      </div>
    </div>

    {/* Connector */}
    <div className="up-illus-connector">
      <div className="up-illus-arrow">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M3.5 9h11M10 5l4 4-4 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="up-scale-badge">4×</div>
    </div>

    {/* After: crisp high-res */}
    <div className="up-illus-card up-illus-after">
      <div className="up-illus-topbar up-topbar-after">4× ENHANCED</div>
      <CrispSVG />
      <div className="up-illus-footer">
        <span className="up-illus-fname">photo.jpg</span>
        <span className="up-illus-dim dim-after">1280 × 960</span>
      </div>
    </div>
  </div>
);
