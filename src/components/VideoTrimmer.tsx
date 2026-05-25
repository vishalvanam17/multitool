import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, Sliders, RefreshCw, Sparkles, CheckCircle2, Play, Pause, Scissors
} from 'lucide-react';
import { VideoTrimmerFaq } from './VideoTrimmerFaq';

interface VideoTrimmerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

const SUPPORTED_CONTAINERS = [
  { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: '.mp4', name: 'MP4 (H.264)' },
  { mime: 'video/webm;codecs=vp9,opus', ext: '.webm', name: 'WebM (VP9)' },
  { mime: 'video/webm;codecs=vp8,vorbis', ext: '.webm', name: 'WebM (VP8)' },
  { mime: 'video/mp4', ext: '.mp4', name: 'MP4' },
  { mime: 'video/webm', ext: '.webm', name: 'WebM' },
];

export const VideoTrimmer: React.FC<VideoTrimmerProps> = ({ addToast, onNavigateHome }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoWidth, setVideoWidth] = useState<number>(0);
  const [videoHeight, setVideoHeight] = useState<number>(0);

  // Trimmer settings
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [mode, setMode] = useState<'trim' | 'cut'>('trim'); // 'trim' = keep selection, 'cut' = remove selection

  const [supportedFormats, setSupportedFormats] = useState<{ mime: string; ext: string; name: string }[]>([]);
  const [selectedFormat, setSelectedFormat] = useState<string>('');

  // Workflow / Encoding State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Result Output
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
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

  // Clean up Object URLs
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [videoUrl, resultUrl]);

  // Handle uploaded video file
  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('video/')) {
      addToast('error', 'Invalid File Type', 'Please upload a video file.');
      return;
    }

    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);

    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
    setVideoDuration(0);
    setStartTime(0);
    setEndTime(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setResultUrl(null);
    setResultSize(0);
    setErrorMsg(null);
    setProgress(0);
  };

  // Inspect video metadata
  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setVideoDuration(video.duration);
    setVideoWidth(video.videoWidth);
    setVideoHeight(video.videoHeight);
    setEndTime(video.duration);
  };

  // Track time update
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);

    if (isPlaying) {
      if (mode === 'trim') {
        if (video.currentTime >= endTime) {
          video.currentTime = startTime;
        }
      }
      // In cut mode, during live preview we loop around the cut portion
      if (mode === 'cut') {
        if (video.currentTime >= startTime && video.currentTime < endTime) {
          video.currentTime = endTime;
        }
      }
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
      if (mode === 'trim') {
        if (video.currentTime < startTime || video.currentTime >= endTime) {
          video.currentTime = startTime;
        }
      } else if (mode === 'cut') {
        if (video.currentTime >= startTime && video.currentTime < endTime) {
          video.currentTime = endTime;
        }
      }
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  // Set trimmer positions
  const handleSetStart = () => {
    setStartTime(Math.max(0, Math.min(currentTime, endTime - 0.2)));
  };

  const handleSetEnd = () => {
    setEndTime(Math.max(startTime + 0.2, Math.min(currentTime, videoDuration)));
  };

  // Cancel processing
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Process aborted.');
    if (currentVideoElementRef.current) {
      currentVideoElementRef.current.pause();
    }
    addToast('info', 'Cancelled', 'Trimming process was cancelled.');
  };

  // Trimming algorithm
  const startTrimming = async () => {
    if (!videoUrl || !videoWidth || !videoHeight || videoDuration === 0) return;

    // Pause player
    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    setStatusText('Configuring video parameters...');
    cancellationRef.current = false;

    // offscreen video element for recording
    const video = document.createElement('video');
    currentVideoElementRef.current = video;
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;

    await new Promise<void>((resolve) => {
      video.onloadeddata = () => resolve();
    });

    // Dimensions constraints: snap to even values
    const finalWidth = videoWidth % 2 === 0 ? videoWidth : videoWidth - 1;
    const finalHeight = videoHeight % 2 === 0 ? videoHeight : videoHeight - 1;

    const canvas = document.createElement('canvas');
    canvas.width = finalWidth;
    canvas.height = finalHeight;
    const ctx = canvas.getContext('2d');

    // Routing audio track
    let audioCtx: AudioContext | null = null;
    let dest: MediaStreamAudioDestinationNode | null = null;

    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaElementSource(video);
      dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
    } catch (e) {
      console.warn('Audio node connection failed:', e);
    }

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
        videoBitsPerSecond: 3000 * 1000,
        audioBitsPerSecond: 128000
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = e => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        if (cancellationRef.current) return;
        setStatusText('Wrapping video metadata...');
        const trimmedBlob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(trimmedBlob);
        setResultUrl(url);
        setResultSize(trimmedBlob.size);
        setProgress(100);
        setIsProcessing(false);
        addToast('success', 'Trimming complete!', 'Your new video clip is ready.');
      };

      if (mode === 'trim') {
        video.currentTime = startTime;

        video.onseeked = () => {
          if (cancellationRef.current) return;
          video.onseeked = null; // Unbind
          recorder.start(250);
          video.play().catch(err => {
            console.error('Playback trigger failed:', err);
          });
          setStatusText('Extracting trimmed range...');
        };

        const renderTrim = () => {
          if (cancellationRef.current) {
            if (recorder.state !== 'inactive') recorder.stop();
            if (audioCtx) audioCtx.close();
            return;
          }

          if (video.ended || video.currentTime >= endTime) {
            setProgress(100);
            if (recorder.state !== 'inactive') recorder.stop();
            if (audioCtx) audioCtx.close();
            return;
          }

          if (ctx) {
            ctx.drawImage(video, 0, 0, finalWidth, finalHeight);
          }

          const processed = video.currentTime - startTime;
          const total = endTime - startTime;
          setProgress(Math.min(99, Math.round((processed / total) * 100)));
          requestAnimationFrame(renderTrim);
        };

        video.onplay = () => {
          requestAnimationFrame(renderTrim);
        };

      } else {
        // Cut Mode: Record 0 to startTime, then resume and record endTime to duration
        video.currentTime = 0;
        let segment: 'first' | 'second' = 'first';

        video.onseeked = () => {
          if (cancellationRef.current) return;
          video.onseeked = null;
          recorder.start(250);
          video.play().catch(err => {
            console.error('Cut playback trigger failed:', err);
          });
          setStatusText('Encoding start segment...');
        };

        const renderCut = () => {
          if (cancellationRef.current) {
            if (recorder.state !== 'inactive') recorder.stop();
            if (audioCtx) audioCtx.close();
            return;
          }

          if (segment === 'first') {
            if (video.currentTime >= startTime) {
              video.pause();
              recorder.pause();
              segment = 'second';
              setStatusText('Seeking past cut boundary...');
              video.currentTime = endTime;
              
              video.onseeked = () => {
                if (cancellationRef.current) return;
                video.onseeked = null;
                recorder.resume();
                video.play().catch(err => console.error(err));
                setStatusText('Encoding end segment...');
              };
              return;
            }
          } else {
            if (video.ended || video.currentTime >= videoDuration) {
              setProgress(100);
              if (recorder.state !== 'inactive') recorder.stop();
              if (audioCtx) audioCtx.close();
              return;
            }
          }

          if (ctx) {
            ctx.drawImage(video, 0, 0, finalWidth, finalHeight);
          }

          // Calculate overall progress
          let elapsed = 0;
          const totalDuration = videoDuration - (endTime - startTime);
          if (segment === 'first') {
            elapsed = video.currentTime;
          } else {
            elapsed = startTime + (video.currentTime - endTime);
          }

          setProgress(Math.min(99, Math.round((elapsed / totalDuration) * 100)));
          requestAnimationFrame(renderCut);
        };

        video.onplay = () => {
          requestAnimationFrame(renderCut);
        };
      }

    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error starting recorder';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Process failed', msg);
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

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    const ms = Math.floor((time % 1) * 10);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms}`;
  };

  const getOutputFilename = () => {
    if (!videoFile) return 'trimmed.mp4';
    const formatObj = supportedFormats.find(f => f.mime === selectedFormat);
    const extension = formatObj ? formatObj.ext : '.mp4';
    return videoFile.name.replace(/\.[^/.]+$/, '') + '_' + mode + extension;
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
            <Scissors size={28} />
          </div>
          <h1 className="pdfc-center-title">Video Trimmer & Cutter</h1>
          <p className="pdfc-center-subtitle">
            Trim video clips to a selected range or cut out the middle segment completely offline in your browser. Maintain original resolution with no server uploads.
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
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Processing Video Clip</h2>
          <div className="pdfc-progress-bar" style={{ width: '320px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.15s ease' }} />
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
            <X size={14} /> Cancel Process
          </button>
        </div>
      )}

      {/* ── Active Workspace ── */}
      {videoUrl && !isProcessing && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Main workspace (left) */}
          <div className="pdfm-grid-area" style={{ padding: '1.5rem 1rem' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Output Preview */}
              {resultUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', background: 'var(--bg-card)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-medium)', boxShadow: 'var(--shadow-md)' }}>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10B981', fontSize: '0.9rem', fontWeight: 700 }}>
                    <CheckCircle2 size={18} />
                    <span>Video Processed Successfully!</span>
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
                      <span style={{ color: 'var(--text-secondary)' }}>Output Size:</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{formatBytes(resultSize)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Trim Another Video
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
                      <Download size={15} /> Download Trimmed Video
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Video Preview & Setup */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Video Player */}
                  <div style={{ position: 'relative', width: '100%', background: '#000', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: videoWidth && videoHeight ? `${videoWidth}/${videoHeight}` : '16/9' }}>
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      onLoadedMetadata={handleLoadedMetadata}
                      onTimeUpdate={handleTimeUpdate}
                      onClick={togglePlay}
                      style={{ width: '100%', maxHeight: '380px', objectFit: 'contain', cursor: 'pointer' }}
                      playsInline
                      muted
                    />
                    
                    {!isPlaying && (
                      <div
                        onClick={togglePlay}
                        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.35)', cursor: 'pointer' }}
                      >
                        <button style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#E11D48', border: 'none', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: 'auto', boxShadow: '0 4px 16px rgba(225, 29, 72, 0.4)', cursor: 'pointer' }}>
                          <Play size={24} fill="#fff" style={{ marginLeft: '4px' }} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Trimmer slider element */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      <span>Timeline Editor ({mode === 'trim' ? 'Keep highlighted' : 'Delete highlighted'})</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {formatTime(currentTime)} / {formatTime(videoDuration)}
                      </span>
                    </div>

                    <div
                      ref={timelineRef}
                      onClick={handleTimelineClick}
                      style={{ position: 'relative', height: '24px', background: 'var(--bg-hover)', borderRadius: '6px', border: '1px solid var(--border-medium)', overflow: 'hidden', cursor: 'pointer' }}
                    >
                      {/* Highlighted range fill */}
                      {videoDuration > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${(startTime / videoDuration) * 100}%`,
                            width: `${((endTime - startTime) / videoDuration) * 100}%`,
                            background: mode === 'trim' ? 'rgba(225, 29, 72, 0.12)' : 'rgba(239, 68, 68, 0.25)',
                            borderLeft: '2.5px solid #E11D48',
                            borderRight: '2.5px solid #E11D48',
                            boxSizing: 'border-box'
                          }}
                        />
                      )}

                      {/* Playback cursor */}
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

                  {/* Controls Row */}
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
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

                  {/* Numeric limits */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Start Time (seconds):</label>
                      <input
                        type="number"
                        min={0}
                        max={endTime - 0.1}
                        step={0.1}
                        value={parseFloat(startTime.toFixed(2))}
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
                        value={parseFloat(endTime.toFixed(2))}
                        onChange={e => setEndTime(Math.max(startTime + 0.1, Math.min(parseFloat(e.target.value) || videoDuration, videoDuration)))}
                        style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                      />
                    </div>
                  </div>

                  {/* Silent conversion information flag */}
                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      The video processing is executed 100% offline in your browser. The off-screen exporter plays the video silently to record the trimmed container layout.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar animate-fade-in">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Editor Settings
            </h2>

            {/* Mode selection (Trim vs Cut) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Action Mode:</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-medium)' }}>
                <button
                  type="button"
                  onClick={() => setMode('trim')}
                  disabled={!!resultUrl}
                  style={{
                    padding: '0.45rem',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: mode === 'trim' ? 'var(--bg-card)' : 'transparent',
                    color: mode === 'trim' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: mode === 'trim' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Trim Range
                </button>
                <button
                  type="button"
                  onClick={() => setMode('cut')}
                  disabled={!!resultUrl}
                  style={{
                    padding: '0.45rem',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: mode === 'cut' ? 'var(--bg-card)' : 'transparent',
                    color: mode === 'cut' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: mode === 'cut' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Cut Segment
                </button>
              </div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.1rem', lineHeight: 1.3 }}>
                {mode === 'trim'
                  ? 'Keep only the selected range and delete the start/end areas.'
                  : 'Delete the selected range and stitch the surrounding parts together.'}
              </p>
            </div>

            {/* Output Format selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.75rem' }}>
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
            </div>

            {/* Metadata Information */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.25rem', background: 'var(--bg-hover)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <div>
                <span>Resolution:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoWidth} × {videoHeight}</strong>
              </div>
              <div>
                <span>Original File:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoFile ? formatBytes(videoFile.size) : ''}</strong>
              </div>
              <div>
                <span>Total Duration:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoDuration.toFixed(1)}s</strong>
              </div>
              <div>
                <span>Export Duration:</span> <strong style={{ color: '#E11D48', fontWeight: 700 }}>
                  {(mode === 'trim' ? (endTime - startTime) : (videoDuration - (endTime - startTime))).toFixed(1)}s
                </strong>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
              {resultUrl ? (
                <button
                  onClick={handleReset}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={15} /> Trim Another Video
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
                    onClick={startTrimming}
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
                    <Sparkles size={16} /> {mode === 'trim' ? 'Trim Video' : 'Cut Segment'}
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

      {/* FAQ */}
      <VideoTrimmerFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
