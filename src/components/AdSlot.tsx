import React from 'react';
import { Info } from 'lucide-react';

interface AdSlotProps {
  type: 'banner' | 'skyscraper' | 'responsive';
  label?: string;
}

const SHOW_ADS = false; // Set to true to display Google Ads placeholders

export const AdSlot: React.FC<AdSlotProps> = ({ type, label }) => {
  if (!SHOW_ADS) return null;

  const getDimensionsText = () => {
    switch (type) {
      case 'banner':
        return 'Leaderboard Banner (728x90 or 970x90)';
      case 'skyscraper':
        return 'Skyscraper Sidebar (300x600 or 160x600)';
      case 'responsive':
      default:
        return 'Responsive Content Ad Unit';
    }
  };

  return (
    <div className={`ad-slot-container ad-slot-${type}`} aria-hidden="true">
      <div className="ad-slot-header">
        <span className="ad-badge">Advertisement</span>
        <span className="ad-size-label">{getDimensionsText()}</span>
      </div>
      
      <div className="ad-slot-body">
        <Info size={16} className="ad-info-icon" />
        <div className="ad-slot-text">
          <p className="ad-slot-title">{label || 'AdSense Integration Slot'}</p>
          <p className="ad-slot-desc">
            To activate, paste your AdSense <code>&lt;ins class="adsbygoogle"&gt;</code> code snippet here in production.
          </p>
        </div>
      </div>
    </div>
  );
};
