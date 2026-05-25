import React from 'react';
import { Scissors } from 'lucide-react';

export const BgRemoverIllustration: React.FC = () => (
  <div className="bgr-illus-stage">

    {/* Before card */}
    <div className="bgr-illus-card bgr-illus-before">
      <svg viewBox="0 0 116 116" width="116" height="116" aria-hidden="true">
        <defs>
          <linearGradient id="bgrSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
          <linearGradient id="bgrGround" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#86EFAC" />
            <stop offset="100%" stopColor="#4ADE80" />
          </linearGradient>
        </defs>
        {/* Sky */}
        <rect width="116" height="116" fill="url(#bgrSky)" />
        {/* Ground strip */}
        <rect y="90" width="116" height="26" fill="url(#bgrGround)" />
        {/* Cloud */}
        <ellipse cx="82" cy="28" rx="18" ry="9" fill="white" opacity="0.7" />
        <ellipse cx="70" cy="32" rx="12" ry="8" fill="white" opacity="0.7" />
        <ellipse cx="92" cy="33" rx="10" ry="7" fill="white" opacity="0.65" />
        {/* Person silhouette */}
        <circle cx="58" cy="42" r="14" fill="#1C1917" />
        <path d="M32 100 Q32 68 58 68 Q84 68 84 100" fill="#1C1917" />
      </svg>
      <span className="bgr-illus-label">Original</span>
    </div>

    {/* Connector */}
    <div className="bgr-illus-connector">
      <div className="bgr-illus-arrow-circle">
        <Scissors size={16} />
      </div>
      <span className="bgr-illus-badge">BG Removed</span>
    </div>

    {/* After card */}
    <div className="bgr-illus-card bgr-illus-after">
      <svg viewBox="0 0 116 116" width="116" height="116" aria-hidden="true">
        <defs>
          <pattern id="bgrChecker" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <rect width="7" height="7" fill="#E2E8F0" />
            <rect x="7" y="0" width="7" height="7" fill="#F8FAFC" />
            <rect x="0" y="7" width="7" height="7" fill="#F8FAFC" />
            <rect x="7" y="7" width="7" height="7" fill="#E2E8F0" />
          </pattern>
        </defs>
        {/* Transparent checkerboard */}
        <rect width="116" height="116" fill="url(#bgrChecker)" />
        {/* Same person silhouette, no background */}
        <circle cx="58" cy="42" r="14" fill="#1C1917" />
        <path d="M32 100 Q32 68 58 68 Q84 68 84 100" fill="#1C1917" />
      </svg>
      <span className="bgr-illus-label">Transparent</span>
    </div>

  </div>
);
