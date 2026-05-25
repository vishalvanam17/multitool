import React, { useState, useRef } from 'react';
import { UploadCloud } from 'lucide-react';
import { isFormatSupported } from '../utils/compression';

interface CompressorProps {
  onFilesSelected: (files: File[]) => void;
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  hasItems?: boolean;
}

export const Compressor: React.FC<CompressorProps> = ({
  onFilesSelected,
  addToast,
  hasItems = false,
}) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = (files: File[]) => {
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];

    files.forEach((file) => {
      if (isFormatSupported(file)) {
        validFiles.push(file);
      } else {
        invalidFiles.push(file.name);
      }
    });

    if (invalidFiles.length > 0) {
      addToast(
        'error',
        'Unsupported File Format',
        `${invalidFiles.length} file(s) skipped. Supported formats are JPG, PNG, and WEBP.`
      );
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
      addToast(
        'success',
        'Files Added',
        `Successfully loaded ${validFiles.length} image(s) to queue.`
      );
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className={`compressor-workspace animate-fade-in-up ${hasItems ? 'compact-workspace' : ''}`}>
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        accept="image/jpeg, image/png, image/webp"
        style={{ display: 'none' }}
      />

      {/* Drag & Drop Zone */}
      {hasItems ? (
        <div
          className={`dropzone dropzone-compact ${isDragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
        >
          <UploadCloud size={20} className="compact-dropzone-icon" />
          <span className="compact-dropzone-text">
            Drag & drop more images here or <span className="browse-link">browse</span>
          </span>
        </div>
      ) : (
        <div
          className={`dropzone dropzone-modern ${isDragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerFileInput}
        >
          <div className="dropzone-icon-container dz-icon-modern">
            <UploadCloud size={30} />
          </div>
          <div className="dz-title-area">
            <h2 className="dropzone-title">Drop your images here</h2>
            <p className="dropzone-desc">or click anywhere to browse your files</p>
          </div>
          <button
            className="btn btn-accent dz-select-btn"
            onClick={(e) => {
              e.stopPropagation();
              triggerFileInput();
            }}
          >
            Select Images
          </button>
          <div className="dz-formats-row">
            <span className="dz-format-chip dz-fmt-jpg">JPG</span>
            <span className="dz-format-chip dz-fmt-png">PNG</span>
            <span className="dz-format-chip dz-fmt-webp">WebP</span>
            <span className="dz-format-limit">· Max 50 MB per file</span>
          </div>
        </div>
      )}


    </div>
  );
};
