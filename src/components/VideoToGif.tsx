import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, Play, Pause, Film, Sliders, RefreshCw, Scissors, Video
} from 'lucide-react';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { VideoToGifFaq } from './VideoToGifFaq';

interface VideoToGifProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

const WIDTH_PRESETS = [
  { label: '240p (Mobile)', val: 240 },
  { label: '360p (Web)', val: 360 },
  { label: '480p (Standard)', val: 480 },
  { label: '640p (High)', val: 640 },
  { label: 'Original Size', val: 0 },
];

const FPS_PRESETS = [
  { label: '5 FPS (Very Small)', val: 5 },
  { label: '10 FPS (Standard)', val: 10 },
  { label: '15 FPS (Smooth)', val: 15 },
  { label: '20 FPS (High Quality)', val: 20 },
];

const SPEED_PRESETS = [
  { label: '0.5x (Slow)', val: 0.5 },
  { label: '1.0x (Normal)', val: 1.0 },
  { label: '1.5x (Fast)', val: 1.5 },
  { label: '2.0x (Double)', val: 2.0 },
];

const COLOR_PRESETS = [
  { label: '32 Colors', val: 32 },
  { label: '64 Colors', val: 64 },
  { label: '128 Colors', val: 128 },
  { label: '256 Colors', val: 256 },
];

export const VideoToGif: React.FC<VideoToGifProps> = ({ addToast, onNavigateHome }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoWidth, setVideoWidth] = useState<number>(0);
  const [videoHeight, setVideoHeight] = useState<number>(0);

  // Trimming State
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // GIF Conversion Options
  const [targetWidth, setTargetWidth] = useState<number>(360);
  const [targetFps, setTargetFps] = useState<number>(10);
  const [targetSpeed, setTargetSpeed] = useState<number>(1.0);
  const [colorsLimit, setColorsLimit] = useState<number>(128);

  // Workflow / Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Result GIF
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cancellationRef = useRef<boolean>(false);
  const timelineRef = useRef<HTMLDivElement>(null);

  // Handle Video file load
  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('video/')) {
      addToast('error', 'Invalid File Type', 'Please upload a video file (MP4, WebM, Ogg).');
      return;
    }

    // Clean up existing URLs
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);

    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
    setVideoDuration(0);
    setStartTime(0);
    setEndTime(0);
    setCurrentTime(0);
    setResultUrl(null);
    setResultSize(0);
    setIsPlaying(false);
    setErrorMsg(null);
    setProgress(0);
  };

  // Video metadata loaded
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;

    setVideoDuration(video.duration);
    setVideoWidth(video.videoWidth);
    setVideoHeight(video.videoHeight);

    // Default trim range to 0 - min(duration, 10s)
    setStartTime(0);
    setEndTime(Math.min(video.duration, 10));

    // Choose default target width based on video aspect ratio
    if (video.videoWidth > 480) {
      setTargetWidth(480);
    } else {
      setTargetWidth(video.videoWidth || 360);
    }
  };

  // Keep track of current video time
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);

    // Loop within trim range if playing
    if (isPlaying && video.currentTime >= endTime) {
      video.currentTime = startTime;
    }
  };

  // Timeline click seeking
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const timeline = timelineRef.current;
    const video = videoRef.current;
    if (!timeline || !video || videoDuration === 0) return;

    const rect = timeline.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * videoDuration;

    video.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Play/Pause control
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      // If current time is out of trim bounds, reset to start time
      if (video.currentTime < startTime || video.currentTime >= endTime) {
        video.currentTime = startTime;
      }
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  // Set Trim boundaries
  const handleSetStart = () => {
    setStartTime(Math.max(0, Math.min(currentTime, endTime - 0.2)));
  };

  const handleSetEnd = () => {
    setEndTime(Math.max(startTime + 0.2, Math.min(currentTime, videoDuration)));
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [videoUrl, resultUrl]);

  // Cancel processing
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Conversion cancelled.');
    addToast('info', 'Cancelled', 'GIF compilation was cancelled.');
  };

  // Convert Video to GIF
  const startConversion = async () => {
    const video = videoRef.current;
    if (!video || !videoDuration) return;

    // Pause video playback
    video.pause();
    setIsPlaying(false);

    // Validation
    const trimDuration = endTime - startTime;
    if (trimDuration <= 0) {
      addToast('error', 'Invalid trim window', 'Start time must be less than end time.');
      return;
    }

    if (trimDuration > 25) {
      addToast('error', 'Clip too long', 'Please limit your clip to a maximum of 25 seconds to prevent browser memory issues.');
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    setStatusText('Initializing GIF encoder...');
    cancellationRef.current = false;

    // Calculate canvas size keeping aspect ratio
    const ratio = videoHeight / videoWidth;
    const finalWidth = targetWidth === 0 ? videoWidth : targetWidth;
    const finalHeight = targetWidth === 0 ? videoHeight : Math.round(targetWidth * ratio);

    try {
      const gif = GIFEncoder();
      const format = 'rgb565';

      const canvas = document.createElement('canvas');
      canvas.width = finalWidth;
      canvas.height = finalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get 2D rendering context.');

      // Extract frames
      const step = 1 / targetFps;
      const framesCount = Math.floor(trimDuration * targetFps);
      const delay = Math.round(1000 / targetFps);

      for (let i = 0; i < framesCount; i++) {
        if (cancellationRef.current) return;

        // Calculate seek time
        const timePoint = startTime + (i * step) * targetSpeed;
        if (timePoint > videoDuration) break;

        setStatusText(`Extracting frame ${i + 1} of ${framesCount}...`);
        
        // Seek video
        video.currentTime = timePoint;

        // Wait for seeked event
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Seek timeout. Video loading took too long.'));
          }, 4000);

          const onSeeked = () => {
            clearTimeout(timeout);
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
        });

        // Draw video frame to canvas
        ctx.drawImage(video, 0, 0, finalWidth, finalHeight);
        const imgData = ctx.getImageData(0, 0, finalWidth, finalHeight);

        // Quantize colors & Apply color palette mapping
        const palette = quantize(imgData.data, colorsLimit, { format });
        const index = applyPalette(imgData.data, palette, format);

        // Write frame to stream
        gif.writeFrame(index, finalWidth, finalHeight, {
          palette,
          delay,
          repeat: 0, // loop forever
        });

        setProgress(Math.round(((i + 1) / framesCount) * 90));
      }

      if (cancellationRef.current) return;

      setStatusText('Assembling GIF binary stream...');
      setProgress(95);

      // Yield frame block to render thread
      await new Promise(resolve => setTimeout(resolve, 50));

      gif.finish();
      const bytes = gif.bytes();
      const blob = new Blob([bytes as any], { type: 'image/gif' });
      const url = URL.createObjectURL(blob);

      setResultUrl(url);
      setResultSize(blob.size);
      setProgress(100);
      setIsProcessing(false);
      addToast('success', 'GIF generated successfully!', `File size: ${(blob.size / 1024 / 1024).toFixed(2)} MB`);
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Unknown error during encoding';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Conversion failed', msg);
    }
  };

  const handleReset = () => {
    setVideoFile(null);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    setResultSize(0);
    setProgress(0);
    setErrorMsg(null);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="pdfm-page animate-fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files?.[0]) handleFileChange(e.target.files[0]); e.target.value = ''; }}
      />

      {/* ── Dropzone Empty State ── */}
      {!videoUrl && (
        <div
          className="pdfc-center-hero"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); if (e.dataTransfer.files?.[0]) handleFileChange(e.dataTransfer.files[0]); }}
        >
          <div className="dropzone-icon-container" style={{ margin: '0 auto 1.5rem', display: 'flex', background: 'rgba(225, 29, 72, 0.05)', color: '#E11D48', border: '1px solid rgba(225, 29, 72, 0.15)' }}>
            <Video size={28} />
          </div>
          <h1 className="pdfc-center-title">Video to GIF</h1>
          <p className="pdfc-center-subtitle">
            Convert MP4, WebM, or Mov video clips into high-quality animated GIFs client-side. Trim length, set frame rates, and choose resolution presets offline.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'linear-gradient(135deg, #E11D48, #BE123C)', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)' }}>
            <Upload size={18} /> Select Video File
          </button>
          <p className="pdfc-drop-hint">or drop video here</p>
        </div>
      )}

      {/* ── Processing Panel ── */}
      {isProcessing && (
        <div className="pdfc-center-hero" style={{ pointerEvents: 'none' }}>
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Generating Animated GIF</h2>
          <div className="pdfc-progress-bar" style={{ width: '320px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.1s ease' }} />
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, margin: 0 }}>{statusText}</p>
          <p className="pdfc-drop-hint" style={{ marginTop: '0.25rem' }}>Processing in browser… {progress}%</p>
          <button
            onClick={handleCancel}
            style={{
              pointerEvents: 'auto',
              marginTop: '1.5rem',
              padding: '0.45rem 1.25rem',
              background: 'var(--bg-hover)',
              border: '1px solid var(--border-medium)',
              color: 'var(--text-primary)',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <X size={14} /> Abort Conversion
          </button>
        </div>
      )}

      {/* ── Workspace ── */}
      {videoUrl && !isProcessing && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Main workspace (left) */}
          <div className="pdfm-grid-area" style={{ padding: '1.5rem 1rem' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Output Preview */}
              {resultUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', background: 'var(--bg-card)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-medium)', boxShadow: 'var(--shadow-md)' }}>
                  <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    ✓ Conversion Complete
                  </span>
                  
                  <div style={{ maxWidth: '100%', maxHeight: '340px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-subtle)', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={resultUrl} alt="Converted GIF" style={{ maxWidth: '100%', maxHeight: '340px', objectFit: 'contain' }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '320px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <span>File size:</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatBytes(resultSize)}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Convert Another
                    </button>
                    <a
                      href={resultUrl}
                      download={videoFile ? videoFile.name.replace(/\.[^/.]+$/, "") + ".gif" : "output.gif"}
                      className="btn"
                      style={{
                        padding: '0.6rem 1.5rem',
                        background: 'linear-gradient(135deg, #10B981, #059669)',
                        color: '#fff',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                      }}
                    >
                      <Download size={15} /> Download GIF
                    </a>
                  </div>
                </div>
              ) : (
                /* Video Player and Trimmer */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Video Screen */}
                  <div style={{ position: 'relative', width: '100%', background: '#000', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: videoWidth && videoHeight ? `${videoWidth}/${videoHeight}` : '16/9' }}>
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      onLoadedMetadata={handleLoadedMetadata}
                      onTimeUpdate={handleTimeUpdate}
                      onClick={togglePlay}
                      style={{ width: '100%', maxHeight: '420px', objectFit: 'contain', cursor: 'pointer' }}
                      playsInline
                      muted
                    />
                    
                    {!isPlaying && (
                      <div
                        onClick={togglePlay}
                        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', cursor: 'pointer' }}
                      >
                        <button style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#E11D48', border: 'none', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 'auto', boxShadow: '0 4px 16px rgba(225, 29, 72, 0.4)', cursor: 'pointer' }}>
                          <Play size={24} fill="#fff" style={{ marginLeft: '4px' }} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Visual Timeline and seek bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                      <span>Timeline Trimmer</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {formatTime(currentTime)} / {formatTime(videoDuration)}
                      </span>
                    </div>

                    <div
                      ref={timelineRef}
                      onClick={handleTimelineClick}
                      style={{ position: 'relative', height: '24px', background: 'var(--bg-hover)', borderRadius: '6px', border: '1px solid var(--border-medium)', overflow: 'hidden', cursor: 'pointer' }}
                    >
                      {/* Trimmed range fill background */}
                      {videoDuration > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${(startTime / videoDuration) * 100}%`,
                            width: `${((endTime - startTime) / videoDuration) * 100}%`,
                            background: 'rgba(225, 29, 72, 0.12)',
                            borderLeft: '2.5px solid #E11D48',
                            borderRight: '2.5px solid #E11D48',
                            boxSizing: 'border-box'
                          }}
                        />
                      )}

                      {/* Playback head cursor line */}
                      {videoDuration > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${(currentTime / videoDuration) * 100}%`,
                            width: '2px',
                            background: '#2563EB',
                            zIndex: 10,
                            boxShadow: '0 0 4px rgba(37,99,235,0.5)'
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Playback & Trim buttons */}
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={togglePlay}
                        className="btn btn-secondary"
                        style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}
                      >
                        {isPlaying ? (
                          <>
                            <Pause size={14} /> Pause
                          </>
                        ) : (
                          <>
                            <Play size={14} /> Play
                          </>
                        )}
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button
                        onClick={handleSetStart}
                        className="btn btn-secondary"
                        style={{ padding: '0.45rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', borderColor: 'rgba(225,29,72,0.2)', color: '#E11D48', background: 'rgba(225,29,72,0.02)' }}
                      >
                        <Scissors size={12} /> Set Start ({formatTime(startTime)})
                      </button>
                      <button
                        onClick={handleSetEnd}
                        className="btn btn-secondary"
                        style={{ padding: '0.45rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', borderColor: 'rgba(225,29,72,0.2)', color: '#E11D48', background: 'rgba(225,29,72,0.02)' }}
                      >
                        <Scissors size={12} /> Set End ({formatTime(endTime)})
                      </button>
                    </div>
                  </div>

                  {/* Text trim inputs */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Start Time (seconds):</label>
                      <input
                        type="number"
                        min={0}
                        max={endTime - 0.1}
                        step={0.1}
                        value={parseFloat(startTime.toFixed(1))}
                        onChange={e => setStartTime(Math.max(0, Math.min(parseFloat(e.target.value) || 0, endTime - 0.1)))}
                        style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>End Time (seconds):</label>
                      <input
                        type="number"
                        min={startTime + 0.1}
                        max={videoDuration}
                        step={0.1}
                        value={parseFloat(endTime.toFixed(1))}
                        onChange={e => setEndTime(Math.max(startTime + 0.1, Math.min(parseFloat(e.target.value) || videoDuration, videoDuration)))}
                        style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(225, 29, 72, 0.04)', border: '1px solid rgba(225, 29, 72, 0.12)', padding: '0.55rem 0.75rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <Info size={14} style={{ color: '#E11D48', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      Trimmed duration: <strong>{(endTime - startTime).toFixed(1)}s</strong>. Keep clips under 15 seconds for optimal encoding speed and size.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> GIF Options
            </h2>

            {/* Scale Width Option */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Resize Width:</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <select
                  value={targetWidth}
                  onChange={e => setTargetWidth(parseInt(e.target.value))}
                  style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                  disabled={!!resultUrl}
                >
                  {WIDTH_PRESETS.map(p => (
                    <option key={p.val} value={p.val}>{p.label} {p.val > 0 ? `(${p.val}px)` : ''}</option>
                  ))}
                </select>
                
                {targetWidth > 0 && videoWidth > 0 && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                    Scale: {targetWidth}px × {Math.round(targetWidth * (videoHeight / videoWidth))}px
                  </span>
                )}
              </div>
            </div>

            {/* Frame Rate Option */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Frame Rate (FPS):</label>
              <select
                value={targetFps}
                onChange={e => setTargetFps(parseInt(e.target.value))}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl}
              >
                {FPS_PRESETS.map(p => (
                  <option key={p.val} value={p.val}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Playback Speed Option */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Speed Multiplier:</label>
              <select
                value={targetSpeed}
                onChange={e => setTargetSpeed(parseFloat(e.target.value))}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl}
              >
                {SPEED_PRESETS.map(p => (
                  <option key={p.val} value={p.val}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Color Depth Option */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Max Colors:</label>
              <select
                value={colorsLimit}
                onChange={e => setColorsLimit(parseInt(e.target.value))}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl}
              >
                {COLOR_PRESETS.map(p => (
                  <option key={p.val} value={p.val}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Generate Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
              
              {resultUrl ? (
                <button
                  onClick={handleReset}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={15} /> Convert Another Video
                </button>
              ) : (
                <>
                  <button
                    onClick={handleReset}
                    className="btn btn-secondary"
                    style={{ width: '100%', padding: '0.55rem' }}
                  >
                    Clear File
                  </button>
                  <button
                    onClick={startConversion}
                    className="pdfm-merge-btn"
                    style={{
                      width: '100%',
                      margin: 0,
                      padding: '0.75rem',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '0.5rem',
                      background: 'linear-gradient(135deg, #E11D48, #BE123C)',
                      boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)',
                    }}
                  >
                    <Film size={16} /> Convert to GIF
                  </button>
                </>
              )}
            </div>

            {errorMsg && (
              <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.6rem 0.8rem', borderRadius: '6px', marginTop: '1rem', color: '#B91C1C', fontSize: '0.8rem', lineHeight: 1.4 }}>
                <AlertCircle size={14} style={{ marginTop: '2px', flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ── Frequently Asked Questions ── */}
      <VideoToGifFaq />

      {/* ── Navigation back row ── */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
