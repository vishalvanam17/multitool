import React from 'react';

const LandscapeSVG = () => (
  <svg viewBox="0 0 200 118" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', display: 'block' }}>
    <rect width="200" height="118" fill="#EEF2FF" />
    {/* Clouds */}
    <ellipse cx="44" cy="29" rx="25" ry="11" fill="white" opacity="0.85" />
    <ellipse cx="64" cy="25" rx="18" ry="10" fill="white" opacity="0.75" />
    <ellipse cx="148" cy="33" rx="20" ry="9" fill="white" opacity="0.65" />
    {/* Sun */}
    <circle cx="170" cy="22" r="14" fill="#FCD34D" opacity="0.95" />
    <circle cx="170" cy="22" r="20" fill="#FDE68A" opacity="0.3" />
    {/* Far mountains */}
    <polygon points="0,118 55,55 110,118" fill="#C7D2FE" />
    <polygon points="65,118 125,46 185,118" fill="#A5B4FC" />
    <polygon points="118,118 168,60 210,118" fill="#818CF8" />
    {/* Ground */}
    <rect y="98" width="200" height="20" fill="#6EE7B7" />
    <rect y="109" width="200" height="9" fill="#34D399" opacity="0.7" />
    {/* Trees */}
    <rect x="17" y="86" width="4" height="12" fill="#065F46" />
    <polygon points="9,92 19,70 29,92" fill="#059669" />
    <rect x="176" y="88" width="4" height="10" fill="#065F46" />
    <polygon points="168,94 178,73 188,94" fill="#059669" />
  </svg>
);

export const HeroIllustration: React.FC = () => (
  <div className="hero-illus-stage">
    <div className="hero-illus-card illus-card-before">
      <div className="illus-card-topbar illus-topbar-before">ORIGINAL</div>
      <LandscapeSVG />
      <div className="illus-card-footer">
        <span className="illus-fname">vacation_photo.jpg</span>
        <span className="illus-fsize illus-size-before">4.2 MB</span>
      </div>
    </div>

    <div className="hero-illus-connector">
      <div className="illus-arrow-circle">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M3.5 9h11M10 5l4 4-4 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="illus-pct-badge">−92%</div>
    </div>

    <div className="hero-illus-card illus-card-after">
      <div className="illus-card-topbar illus-topbar-after">COMPRESSED</div>
      <LandscapeSVG />
      <div className="illus-card-footer">
        <span className="illus-fname">vacation_photo.jpg</span>
        <span className="illus-fsize illus-size-after">336 KB</span>
      </div>
    </div>
  </div>
);
