import React, { useState } from 'react';

interface CompareSliderProps {
  originalUrl: string;
  upscaledUrl: string;
  originalWidth: number;
  originalHeight: number;
  upscaledWidth: number;
  upscaledHeight: number;
  isLoading: boolean;
  loadingText?: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export const CompareSlider: React.FC<CompareSliderProps> = ({
  originalUrl,
  upscaledUrl,
  originalWidth,
  originalHeight,
  upscaledWidth,
  upscaledHeight,
  isLoading,
  loadingText = 'Upscaling & Enhancing Details...',
  beforeLabel = 'Original',
  afterLabel = 'Upscaled',
}) => {
  const [sliderPos, setSliderPos] = useState<number>(50);

  return (
    <div className="upscale-compare-card">
      {/* Visual Header displaying dimensions */}
      <div className="upscale-compare-header">
        <div className="dimension-badge badge-before">
          {beforeLabel}: <span>{originalWidth} x {originalHeight}px</span>
        </div>
        <div className="dimension-badge badge-after">
          {afterLabel}: <span>{upscaledWidth} x {upscaledHeight}px</span>
        </div>
      </div>

      {/* Main slider box */}
      <div className="comparison-slider-wrapper">
        {isLoading ? (
          <div className="upscaler-loading-overlay">
            <div className="upscaler-spinner" />
            <p>{loadingText}</p>
            <span>Processing entirely in your browser</span>
          </div>
        ) : (
          <div className="comparison-container upscale-container">
            {/* 1. Upscaled Image (Background, Right Side) */}
            <img
              src={upscaledUrl}
              alt="Upscaled & Enhanced"
              className="comparison-image image-compressed"
            />
            <div className="comparison-label label-compressed">{afterLabel}</div>

            {/* 2. Original Image (Foreground, Left Side, clipped) */}
            <img
              src={originalUrl}
              alt="Original"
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
              {beforeLabel}
            </div>

            {/* 3. Slider Line & Handle circle */}
            <div
              className="slider-handle-line"
              style={{ left: `${sliderPos}%` }}
            />
            <div
              className="slider-handle-circle"
              style={{ left: `${sliderPos}%` }}
            >
              <div style={{ display: 'flex', gap: '2px', opacity: 0.8, fontSize: '0.8rem', fontWeight: 800 }}>
                <span>&larr;</span>
                <span>&rarr;</span>
              </div>
            </div>

            {/* 4. Invisible Range Input overlay */}
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="slider-input-overlay"
              aria-label="Comparison Slider Position"
            />
          </div>
        )}
      </div>

      <div className="comparison-slider-footer">
        Drag the split slider handle left and right to inspect the enhanced textures and crisp edges.
      </div>
    </div>
  );
};
