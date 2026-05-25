import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { QueueItem } from './ResultsList';
import { formatBytes } from '../utils/compression';

interface ComparisonModalProps {
  item: QueueItem;
  onClose: () => void;
}

export const ComparisonModal: React.FC<ComparisonModalProps> = ({ item, onClose }) => {
  const [sliderPos, setSliderPos] = useState<number>(50);

  // If previews aren't loaded yet, show loading
  if (!item.originalPreviewUrl || !item.compressedPreviewUrl) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
          <div className="modal-body" style={{ minHeight: '150px', display: 'flex', flexDirection: 'column', gap: '1rem', justifyContent: 'center' }}>
            <p>Loading previews...</p>
          </div>
        </div>
      </div>
    );
  }

  const savings = item.savingsPercent && item.savingsPercent > 0
    ? `-${item.savingsPercent.toFixed(1)}%`
    : '0.0%';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-title" title={item.file.name}>{item.file.name}</span>
            <span className="modal-subtitle">
              {formatBytes(item.originalSize)} &rarr; {formatBytes(item.compressedSize || 0)}{' '}
              <span style={{ color: '#16a34a', fontWeight: 600 }}>({savings})</span>
              {item.actualQuality && ` • Quality: ${item.actualQuality}%`}
              {item.convertedFormat && ` • Converted to ${item.convertedFormat}`}
            </span>
          </div>
          <button 
            className="btn btn-ghost" 
            onClick={onClose}
            aria-label="Close comparison view"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body containing the Interactive Slider */}
        <div className="modal-body">
          <div className="comparison-container">
            {/* 1. Compressed Image (Background) */}
            <img
              src={item.compressedPreviewUrl}
              alt="Compressed preview"
              className="comparison-image image-compressed"
            />
            <div className="comparison-label label-compressed">Compressed</div>

            {/* 2. Original Image (Foreground, clipped) */}
            <img
              src={item.originalPreviewUrl}
              alt="Original preview"
              className="comparison-image image-original"
              style={{
                clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
              }}
            />
            <div 
              className="comparison-label label-original"
              style={{
                opacity: sliderPos > 15 ? 1 : 0,
                transition: 'opacity 0.15s ease',
              }}
            >
              Original
            </div>

            {/* 3. Slider Handle Line & Handle Button */}
            <div 
              className="slider-handle-line" 
              style={{ left: `${sliderPos}%` }}
            />
            <div 
              className="slider-handle-circle"
              style={{ left: `${sliderPos}%` }}
            >
              <div style={{ display: 'flex', gap: '1px', opacity: 0.7 }}>
                <span>&larr;</span>
                <span>&rarr;</span>
              </div>
            </div>

            {/* 4. Invisible Range Input covering the container to handle slides */}
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="slider-input-overlay"
              aria-label="Comparison Divider Position"
            />
          </div>
        </div>

        {/* Footer info helper */}
        <div style={{ padding: '0.75rem 1.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
          Drag the center handle left or right to compare the original image (left) with the compressed image (right).
        </div>

      </div>
    </div>
  );
};
