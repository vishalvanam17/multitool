import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, Film, Sliders, RefreshCw, Sparkles, CheckCircle2
} from 'lucide-react';
import { VideoCompressorFaq } from './VideoCompressorFaq';

interface VideoCompressorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

const QUALITY_PRESETS = [
  { id: 'low', label: 'Low (Smallest Size)', resolutionScale: 0.5, bitrate: 750 },
  { id: 'medium', label: 'Medium (Balanced)', resolutionScale: 0.7, bitrate: 1500 },
  { id: 'high', label: 'High (Best Quality)', resolutionScale: 0.85, bitrate: 3000 },
  { id: 'custom', label: 'Custom Settings', resolutionScale: 1.0, bitrate: 2000 },
];

const SUPPORTED_CONTAINERS = [
  { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: '.mp4', name: 'MP4 (H.264)' },
  { mime: 'video/webm;codecs=vp9,opus', ext: '.webm', name: 'WebM (VP9)' },
  { mime: 'video/webm;codecs=vp8,vorbis', ext: '.webm', name: 'WebM (VP8)' },
  { mime: 'video/mp4', ext: '.mp4', name: 'MP4' },
  { mime: 'video/webm', ext: '.webm', name: 'WebM' },
];

export const VideoCompressor: React.FC<VideoCompressorProps> = ({ addToast, onNavigateHome }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoWidth, setVideoWidth] = useState<number>(0);
  const [videoHeight, setVideoHeight] = useState<number>(0);

  // Settings
  const [preset, setPreset] = useState<string>('medium');
  const [targetWidth, setTargetWidth] = useState<number>(480);
  const [targetBitrate, setTargetBitrate] = useState<number>(1500); // kbps
  const [supportedFormats, setSupportedFormats] = useState<{ mime: string; ext: string; name: string }[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<string>('');

  // Workflow / Encoding State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Compressed Result
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancellationRef = useRef<boolean>(false);
  const currentVideoElementRef = useRef<HTMLVideoElement | null>(null);

  // Detect supported browser containers on mount
  useEffect(() => {
    const list = SUPPORTED_CONTAINERS.filter(item => {
      try {
        return MediaRecorder.isTypeSupported(item.mime);
      } catch {
        return false;
      }
    });

    setSupportedFormats(list);
    if (list.length > 0) {
      setSelectedFormat(list[0].mime);
    }
  }, []);

  // Preset settings synchronizer
  useEffect(() => {
    if (preset === 'custom' || !videoWidth) return;

    const selected = QUALITY_PRESETS.find(p => p.id === preset);
    if (selected) {
      const scaleWidth = Math.round(videoWidth * selected.resolutionScale);
      // Snap to even width for standard encoders
      const roundedWidth = scaleWidth % 2 === 0 ? scaleWidth : scaleWidth - 1;
      setTargetWidth(Math.max(240, roundedWidth));
      setTargetBitrate(selected.bitrate);
    }
  }, [preset, videoWidth]);

  // Handle uploaded video file
  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('video/')) {
      addToast('error', 'Invalid File Type', 'Please upload a video file (MP4, WebM, Ogg).');
      return;
    }

    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);

    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
    setVideoDuration(0);
    setResultUrl(null);
    setResultSize(0);
    setErrorMsg(null);
    setProgress(0);
  };

  // Inspect video metadata using a temporary off-screen video element
  const handleVideoLoad = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setVideoDuration(video.duration);
    setVideoWidth(video.videoWidth);
    setVideoHeight(video.videoHeight);

    // Initial scale width based on medium preset
    const scaleWidth = Math.round(video.videoWidth * 0.7);
    const roundedWidth = scaleWidth % 2 === 0 ? scaleWidth : scaleWidth - 1;
    setTargetWidth(Math.max(240, roundedWidth));
  };

  // Clean up Object URLs on unmount
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [videoUrl, resultUrl]);

  // Cancel running compression
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Compression aborted.');
    if (currentVideoElementRef.current) {
      currentVideoElementRef.current.pause();
    }
    addToast('info', 'Cancelled', 'Video compression was cancelled.');
  };

  // Compress using Canvas + MediaRecorder API
  const startCompression = async () => {
    if (!videoUrl || !videoWidth || !videoHeight) return;

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    setStatusText('Preparing media channels...');
    cancellationRef.current = false;

    // Create off-screen video element for frame polling
    const video = document.createElement('video');
    currentVideoElementRef.current = video;
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;

    // Wait for video data to be ready
    await new Promise<void>((resolve) => {
      video.onloadeddata = () => resolve();
    });

    const ratio = videoHeight / videoWidth;
    const finalWidth = targetWidth;
    const finalHeight = Math.round(targetWidth * ratio);

    const canvas = document.createElement('canvas');
    canvas.width = finalWidth;
    canvas.height = finalHeight;
    const ctx = canvas.getContext('2d');

    // Build Web Audio nodes to capture soundtrack
    let audioCtx: AudioContext | null = null;
    let dest: MediaStreamAudioDestinationNode | null = null;

    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaElementSource(video);
      dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
    } catch (e) {
      console.warn('Audio capture channel could not be opened:', e);
    }

    // Capture visual stream at 30 FPS
    const canvasStream = canvas.captureStream(30);
    const combinedStream = new MediaStream();

    canvasStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));
    if (dest) {
      dest.stream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
    }

    try {
      const mimeType = selectedFormat || 'video/webm';
      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: targetBitrate * 1000,
        audioBitsPerSecond: 128000,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = e => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        if (cancellationRef.current) return;
        setStatusText('Finalizing compressed container...');
        const compressedBlob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(compressedBlob);
        setResultUrl(url);
        setResultSize(compressedBlob.size);
        setProgress(100);
        setIsProcessing(false);
        addToast('success', 'Compression complete!', 'Your compressed video is ready to download.');
      };

      recorder.start(250); // Slice data every 250ms
      video.play();
      setStatusText('Processing video frames...');

      // Render loop
      const render = () => {
        if (cancellationRef.current) {
          if (recorder.state !== 'inactive') recorder.stop();
          if (audioCtx) audioCtx.close();
          return;
        }

        if (video.ended || video.paused) {
          setProgress(100);
          if (recorder.state !== 'inactive') recorder.stop();
          if (audioCtx) audioCtx.close();
          return;
        }

        if (ctx) {
          ctx.drawImage(video, 0, 0, finalWidth, finalHeight);
        }

        const percentage = Math.round((video.currentTime / videoDuration) * 100);
        setProgress(Math.min(99, percentage));
        requestAnimationFrame(render);
      };

      render();
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Encoder initialization failed';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Compression failed', msg);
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

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getCompressionSavings = () => {
    if (!videoFile || resultSize === 0) return 0;
    const savings = ((videoFile.size - resultSize) / videoFile.size) * 100;
    return Math.max(0, parseFloat(savings.toFixed(1)));
  };

  const getOutputFilename = () => {
    if (!videoFile) return 'compressed.mp4';
    const formatObj = supportedFormats.find(f => f.mime === selectedFormat);
    const extension = formatObj ? formatObj.ext : '.mp4';
    return videoFile.name.replace(/\.[^/.]+$/, '') + '_compressed' + extension;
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
            <Film size={28} />
          </div>
          <h1 className="pdfc-center-title">Video Compressor</h1>
          <p className="pdfc-center-subtitle">
            Reduce video file sizes completely offline using hardware-accelerated browser encoders. Set custom resolutions, bitrates, or use preset configurations.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'linear-gradient(135deg, #E11D48, #BE123C)', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)' }}>
            <Upload size={18} /> Select Video File
          </button>
          <p className="pdfc-drop-hint">or drop video here</p>
        </div>
      )}

      {/* ── Processing State ── */}
      {isProcessing && (
        <div className="pdfc-center-hero" style={{ pointerEvents: 'none' }}>
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Compressing Video</h2>
          <div className="pdfc-progress-bar" style={{ width: '320px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.15s ease' }} />
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, margin: 0 }}>{statusText}</p>
          <p className="pdfc-drop-hint" style={{ marginTop: '0.25rem' }}>Optimizing file buffers… {progress}%</p>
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
            <X size={14} /> Cancel Compression
          </button>
        </div>
      )}

      {/* ── Active Workspace ── */}
      {videoUrl && !isProcessing && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Main Workspace (left) */}
          <div className="pdfm-grid-area" style={{ padding: '1.5rem 1rem' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Output Preview */}
              {resultUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', background: 'var(--bg-card)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-medium)', boxShadow: 'var(--shadow-md)' }}>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10B981', fontSize: '0.9rem', fontWeight: 700 }}>
                    <CheckCircle2 size={18} />
                    <span>Video Compressed Successfully!</span>
                  </div>

                  {/* Compressed Video Player */}
                  <div style={{ width: '100%', background: '#000', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <video
                      src={resultUrl}
                      controls
                      style={{ width: '100%', maxHeight: '360px', objectFit: 'contain' }}
                    />
                  </div>

                  {/* File savings details card */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', width: '100%', background: 'var(--bg-hover)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Original Size:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{videoFile ? formatBytes(videoFile.size) : ''}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Compressed Size:</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{formatBytes(resultSize)} ({getCompressionSavings()}% reduction)</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Compress Another Video
                    </button>
                    <a
                      href={resultUrl}
                      download={getOutputFilename()}
                      className="btn"
                      style={{
                        padding: '0.6rem 1.5rem',
                        background: 'linear-gradient(135deg, #10B981, #059669)',
                        color: '#fff',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                      }}
                    >
                      <Download size={15} /> Download Compressed Video
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Video Preview & Setup */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Invisible metadata video triggers */}
                  <video
                    src={videoUrl}
                    onLoadedMetadata={handleVideoLoad}
                    style={{ display: 'none' }}
                  />

                  {/* Video Preview Frame */}
                  <div style={{ width: '100%', background: '#000', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: videoWidth && videoHeight ? `${videoWidth}/${videoHeight}` : '16/9' }}>
                    <video
                      src={videoUrl}
                      controls
                      style={{ width: '100%', maxHeight: '380px', objectFit: 'contain' }}
                      muted
                    />
                  </div>

                  {/* Metadata labels */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <div>
                      <span>Duration:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoDuration ? videoDuration.toFixed(1) + 's' : ''}</strong>
                    </div>
                    <div>
                      <span>Original Size:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoFile ? formatBytes(videoFile.size) : ''}</strong>
                    </div>
                    <div>
                      <span>Original Resolution:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoWidth} × {videoHeight}</strong>
                    </div>
                  </div>

                  {/* Silent conversion information flag */}
                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      Video compression processes entirely offline in your browser. Compression runs in real-time, and the video playback is muted so it runs silently in the background.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Compression Options
            </h2>

            {/* Quality Preset Selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Preset Quality:</label>
              <select
                value={preset}
                onChange={e => setPreset(e.target.value)}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl}
              >
                {QUALITY_PRESETS.map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Custom Configuration (Only visible if preset === 'custom') */}
            {preset === 'custom' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem', background: 'var(--bg-hover)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-subtle)' }} className="animate-fade-in">
                
                {/* Scale Width Slider */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Scale Width:</span>
                    <span style={{ color: '#E11D48', fontWeight: 600 }}>{targetWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={240}
                    max={videoWidth || 1080}
                    step={2}
                    value={targetWidth}
                    onChange={e => setTargetWidth(parseInt(e.target.value))}
                    disabled={!!resultUrl}
                  />
                  {videoWidth > 0 && (
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                      New resolution: {targetWidth} × {Math.round(targetWidth * (videoHeight / videoWidth))}
                    </span>
                  )}
                </div>

                {/* Target Bitrate Slider */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Video Bitrate:</span>
                    <span style={{ color: '#E11D48', fontWeight: 600 }}>{targetBitrate} kbps</span>
                  </div>
                  <input
                    type="range"
                    min={300}
                    max={6000}
                    step={100}
                    value={targetBitrate}
                    onChange={e => setTargetBitrate(parseInt(e.target.value))}
                    disabled={!!resultUrl}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                    Lower bitrates yield smaller files but reduce encoding clarity.
                  </span>
                </div>

              </div>
            )}

            {/* Output Format selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Output Format:</label>
              <select
                value={selectedFormat}
                onChange={e => setSelectedFormat(e.target.value)}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl || supportedFormats.length === 0}
              >
                {supportedFormats.map(f => (
                  <option key={f.mime} value={f.mime}>{f.name}</option>
                ))}
              </select>
              {supportedFormats.length === 0 && (
                <span style={{ fontSize: '0.7rem', color: '#EF4444' }}>
                  No compatible hardware video encoder found in this browser.
                </span>
              )}
            </div>

            {/* Compression Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
              {resultUrl ? (
                <button
                  onClick={handleReset}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={15} /> Compress Another Video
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
                    onClick={startCompression}
                    className="pdfm-merge-btn"
                    disabled={supportedFormats.length === 0}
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
                    <Sparkles size={16} /> Compress Video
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
      <VideoCompressorFaq />

      {/* ── Navigation back row ── */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
