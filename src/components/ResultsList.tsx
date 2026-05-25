import React from 'react';
import { Download, Eye, Trash2, ArrowRight, Loader2, FileImage } from 'lucide-react';
import { formatBytes } from '../utils/compression';

export interface QueueItem {
  id: string;
  file: File;
  status: 'pending' | 'compressing' | 'completed' | 'error';
  progress: number;
  originalSize: number;
  compressedSize?: number;
  compressedFile?: File;
  originalPreviewUrl?: string;
  compressedPreviewUrl?: string;
  savingsPercent?: number;
  errorMsg?: string;
  actualQuality?: number;
  convertedFormat?: string;
}

interface ResultsListProps {
  items: QueueItem[];
  onDownload: (id: string) => void;
  onCompare: (item: QueueItem) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onDownloadAll: () => void;
  isDownloadingAll: boolean;
}

export const ResultsList: React.FC<ResultsListProps> = ({
  items,
  onDownload,
  onCompare,
  onRemove,
  onClearAll,
  onDownloadAll,
  isDownloadingAll,
}) => {
  if (items.length === 0) return null;

  // Calculate totals
  const totalOriginal = items.reduce((acc, item) => acc + item.originalSize, 0);
  const totalCompressed = items.reduce((acc, item) => {
    return acc + (item.compressedSize || item.originalSize);
  }, 0);

  const completedItems = items.filter(item => item.status === 'completed');
  const allCompleted = completedItems.length === items.length;
  
  const totalSavingsPercent = totalOriginal > 0 
    ? Math.max(0, ((totalOriginal - totalCompressed) / totalOriginal) * 100)
    : 0;

  return (
    <div className="results-container animate-fade-in">
      <div className="results-header">
        <h2>Compression Queue</h2>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {completedItems.length} of {items.length} completed
        </span>
      </div>

      <div className="queue-list">
        {items.map((item) => {
          const isPending = item.status === 'pending';
          const isCompressing = item.status === 'compressing';
          const isCompleted = item.status === 'completed';
          const isError = item.status === 'error';

          return (
            <div key={item.id} className={`queue-card animate-fade-in queue-card-${item.status}`}>
              {/* File Info */}
              <div className="file-info">
                <div className="preview-thumb-container">
                  {item.originalPreviewUrl ? (
                    <img
                      src={item.originalPreviewUrl}
                      alt={item.file.name}
                      className="preview-thumb"
                    />
                  ) : (
                    <FileImage size={24} style={{ color: 'var(--text-muted)' }} />
                  )}
                </div>
                <div className="file-meta">
                  <div className="file-name" title={item.file.name} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.25rem' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '240px' }}>{item.file.name}</span>
                    {item.convertedFormat && (
                      <span style={{
                        padding: '0.1rem 0.35rem',
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        backgroundColor: 'rgba(37, 99, 235, 0.08)',
                        color: 'var(--text-accent)',
                        borderRadius: '4px',
                        border: '1px solid rgba(37, 99, 235, 0.15)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        lineHeight: 1
                      }}>
                        {item.file.type.split('/')[1].toUpperCase()} &rarr; {item.convertedFormat}
                      </span>
                    )}
                  </div>
                  <div className="file-sizes">
                    <span>{formatBytes(item.originalSize)}</span>
                    {isCompleted && item.compressedSize && (
                      <>
                        <ArrowRight size={12} className="size-arrow" />
                        <span className="size-compressed">{formatBytes(item.compressedSize)}</span>
                        {item.actualQuality && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem', fontWeight: 500 }}>
                            ({item.actualQuality}% quality)
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress Tracker */}
              {(isPending || isCompressing) && (
                <div className="progress-bar-container">
                  <div className="progress-label">
                    <span>{isPending ? 'Queued' : 'Compressing'}</span>
                    <span>{Math.round(item.progress)}%</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${isCompressing ? 'active' : ''}`}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {isError && (
                <div style={{ flex: 1, color: '#ef4444', fontSize: '0.8rem', fontWeight: 500 }}>
                  {item.errorMsg || 'Failed to compress'}
                </div>
              )}

              {/* Stats & Actions */}
              <div className="stats-and-actions">
                {isCompleted && (
                  <div 
                    className={`savings-badge ${item.savingsPercent && item.savingsPercent > 0 ? '' : 'neutral'}`}
                  >
                    {item.savingsPercent && item.savingsPercent > 0 
                      ? `-${item.savingsPercent.toFixed(1)}%` 
                      : '0.0%'}
                  </div>
                )}

                <div className="card-actions">
                  {isCompleted && (
                    <>
                      <button
                        className="btn btn-ghost"
                        onClick={() => onCompare(item)}
                        title="Compare original & compressed"
                        aria-label="Compare original and compressed visual quality"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="btn btn-ghost"
                        onClick={() => onDownload(item.id)}
                        title="Download compressed image"
                        aria-label="Download compressed image file"
                      >
                        <Download size={16} style={{ color: 'var(--text-accent)' }} />
                      </button>
                    </>
                  )}
                  <button
                    className="btn btn-ghost"
                    onClick={() => onRemove(item.id)}
                    title="Remove from list"
                    aria-label="Remove image from queue"
                  >
                    <Trash2 size={16} style={{ color: isError ? '#ef4444' : 'inherit' }} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Aggregate queue summary footer card */}
      <div className="queue-footer animate-fade-in">
        <div className="footer-stats">
          <div className="footer-stats-title">Total Compression Savings</div>
          <div className="footer-stats-val">
            {formatBytes(totalOriginal)} &rarr; {formatBytes(totalCompressed)}{' '}
            {totalSavingsPercent > 0 && (
              <span className="footer-stats-saving">
                (-{totalSavingsPercent.toFixed(1)}%)
              </span>
            )}
          </div>
        </div>

        <div className="footer-actions">
          <button 
            className="btn btn-secondary" 
            onClick={onClearAll}
            disabled={isDownloadingAll}
          >
            Clear Queue
          </button>
          <button
            className="btn btn-accent"
            onClick={onDownloadAll}
            disabled={!allCompleted || items.length === 0 || isDownloadingAll}
          >
            {isDownloadingAll ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Zipping Files...
              </>
            ) : (
              <>
                <Download size={16} />
                Download All ({items.length})
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
