import React from 'react';
import { HelpCircle, Sliders } from 'lucide-react';

interface ControlPanelProps {
  quality: number | 'auto';
  setQuality: (q: number | 'auto') => void;
  targetFormat: string;
  setTargetFormat: (f: string) => void;
  hasItems?: boolean;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  quality,
  setQuality,
  targetFormat,
  setTargetFormat,
  hasItems = false,
}) => {
  return (
    <div className={`control-panel ${hasItems ? 'control-panel-compact' : ''}`}>
      {/* Panel header */}
      <div className="cp-panel-header">
        <Sliders size={15} className="cp-panel-icon" />
        <span className="cp-panel-title">Compression Settings</span>
      </div>

      {/* Quality Mode Toggle */}
      <div className="slider-group">
        <div className="slider-header" style={{ marginBottom: '0.5rem' }}>
          <span className="slider-label">Compression Mode</span>
          <div className="options-row" style={{ marginTop: 0, gap: '0.35rem' }}>
            <button
              className={`format-pill ${quality === 'auto' ? 'active' : ''}`}
              onClick={() => setQuality('auto')}
              style={{ padding: '0.2rem 0.75rem', fontSize: '0.75rem', minHeight: 'auto' }}
            >
              Auto (Smart)
            </button>
            <button
              className={`format-pill ${quality !== 'auto' ? 'active' : ''}`}
              onClick={() => setQuality(75)}
              style={{ padding: '0.2rem 0.75rem', fontSize: '0.75rem', minHeight: 'auto' }}
            >
              Manual
            </button>
          </div>
        </div>

        {quality === 'auto' ? (
          <div style={{
            background: 'rgba(37, 99, 235, 0.03)',
            border: '1px dashed var(--border-subtle)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            lineHeight: 1.4
          }}>
            <span style={{ fontWeight: 600, color: 'var(--text-accent)', display: 'block', marginBottom: '0.25rem' }}>
              ✨ Smart Optimization Active
            </span>
            Autodetects input format and file size to dynamically adjust compression quality and scale down high-resolution images, achieving up to 90% savings while maintaining visual clarity.
          </div>
        ) : (
          <>
            <div className="slider-header" style={{ marginTop: '0.5rem' }}>
              <span className="slider-label" style={{ fontSize: '0.8rem', fontWeight: 500 }}>Target Quality</span>
              <span className="slider-value" style={{ fontSize: '0.8rem', fontWeight: 600 }}>{quality}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={quality}
              onChange={(e) => setQuality(parseInt(e.target.value))}
              aria-label="Compression Quality Slider"
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <HelpCircle size={12} />
              Adjust to custom percentage. Higher quality preserves details; lower quality yields smaller files.
            </span>
          </>
        )}
      </div>

      {/* Target Format Options */}
      <div className="option-group">
        <span className="options-title">Convert Format</span>
        <div className="options-row">
          <button
            className={`format-pill ${targetFormat === 'original' ? 'active' : ''}`}
            onClick={() => setTargetFormat('original')}
          >
            Original
          </button>
          <button
            className={`format-pill fmt-pill-jpg ${targetFormat === 'image/jpeg' ? 'active' : ''}`}
            onClick={() => setTargetFormat('image/jpeg')}
          >
            JPG
          </button>
          <button
            className={`format-pill fmt-pill-png ${targetFormat === 'image/png' ? 'active' : ''}`}
            onClick={() => setTargetFormat('image/png')}
          >
            PNG
          </button>
          <button
            className={`format-pill fmt-pill-webp ${targetFormat === 'image/webp' ? 'active' : ''}`}
            onClick={() => setTargetFormat('image/webp')}
          >
            WebP
          </button>
        </div>
      </div>
    </div>
  );
};
