import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, AlertCircle, Film, Sliders, RefreshCw, Sparkles, CheckCircle2, Play, Pause, Plus, Trash2, Edit2, Check
} from 'lucide-react';
import { VideoSubtitlesFaq } from './VideoSubtitlesFaq';

interface Subtitle {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
}

interface VideoSubtitlesProps {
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

export const VideoSubtitles: React.FC<VideoSubtitlesProps> = ({ addToast, onNavigateHome }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoWidth, setVideoWidth] = useState<number>(0);
  const [videoHeight, setVideoHeight] = useState<number>(0);

  // Subtitle State
  const [subtitles, setSubtitles] = useState<Subtitle[]>([]);
  const [activeSubtitle, setActiveSubtitle] = useState<Subtitle | null>(null);

  // Subtitle Styling
  const [fontSize, setFontSize] = useState<number>(24);
  const [textColor, setTextColor] = useState<string>('#FFFFFF');
  const [outlineColor, setOutlineColor] = useState<string>('#000000');
  const [bgOpacity, setBgOpacity] = useState<number>(0.4); // Semi-transparent black box

  // Editor states
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);

  // Supported containers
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
  const subFileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cancellationRef = useRef<boolean>(false);
  const currentVideoElementRef = useRef<HTMLVideoElement | null>(null);

  // Detect supported formats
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

  // Clean up Object URLs on unmount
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
    setSubtitles([]);
    setActiveSubtitle(null);
    setResultUrl(null);
    setResultSize(0);
    setErrorMsg(null);
    setProgress(0);
  };

  // Inspect video duration
  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setVideoDuration(video.duration);
    setVideoWidth(video.videoWidth);
    setVideoHeight(video.videoHeight);
  };

  // Track time update and find active subtitle
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const time = video.currentTime;
    setCurrentTime(time);

    const active = subtitles.find(sub => time >= sub.startTime && time <= sub.endTime);
    setActiveSubtitle(active || null);
  };

  // Parse time stamps (HH:MM:SS.mmm or MM:SS.mmm)
  const parseTime = (timeStr: string): number => {
    const parts = timeStr.trim().replace(',', '.').split(':');
    if (parts.length === 3) {
      const hrs = parseFloat(parts[0]) || 0;
      const mins = parseFloat(parts[1]) || 0;
      const secs = parseFloat(parts[2]) || 0;
      return hrs * 3600 + mins * 60 + secs;
    } else if (parts.length === 2) {
      const mins = parseFloat(parts[0]) || 0;
      const secs = parseFloat(parts[1]) || 0;
      return mins * 60 + secs;
    }
    return parseFloat(timeStr) || 0;
  };

  // Subtitle parser (SRT/WebVTT)
  const handleSubtitleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsedSubs: Subtitle[] = [];

      // Split file content into blocks
      const blocks = text.split(/\r?\n\r?\n/);
      let idCounter = 1;

      blocks.forEach(block => {
        const lines = block.trim().split(/\r?\n/);
        if (lines.length < 2) return;

        let timeLineIdx = 0;
        let id = '';

        // WebVTT lines might not have IDs or have "WEBVTT" text header
        if (lines[0].includes('-->')) {
          timeLineIdx = 0;
          id = `sub-${idCounter++}`;
        } else if (lines[0].trim() !== '' && lines[1] && lines[1].includes('-->')) {
          timeLineIdx = 1;
          id = lines[0].trim();
        } else {
          return; // Ignore other blocks (header, notes)
        }

        const timesStr = lines[timeLineIdx].split('-->');
        if (timesStr.length !== 2) return;

        const startTime = parseTime(timesStr[0]);
        const endTime = parseTime(timesStr[1]);
        const textStr = lines.slice(timeLineIdx + 1).join('\n');

        parsedSubs.push({
          id: id || `sub-${idCounter++}`,
          startTime,
          endTime,
          text: textStr
        });
      });

      // Sort by start time
      parsedSubs.sort((a, b) => a.startTime - b.startTime);
      setSubtitles(parsedSubs);
      addToast('success', 'Subtitles Loaded', `Successfully parsed ${parsedSubs.length} subtitle rows.`);
    } catch (err) {
      addToast('error', 'Parse Error', 'Could not read or parse subtitle file.');
    }
    e.target.value = '';
  };

  // Edit sub item helpers
  const handleSubChange = (id: string, field: keyof Subtitle, value: any) => {
    setSubtitles(prev => prev.map(sub => {
      if (sub.id === id) {
        let val = value;
        if (field === 'startTime' || field === 'endTime') {
          val = parseFloat(value) || 0;
        }
        return { ...sub, [field]: val };
      }
      return sub;
    }));
  };

  const handleAddSubtitle = () => {
    const newId = `sub-new-${Date.now()}`;
    const newSub: Subtitle = {
      id: newId,
      startTime: currentTime,
      endTime: Math.min(currentTime + 3, videoDuration || 5),
      text: 'New Caption Text'
    };
    const updated = [...subtitles, newSub].sort((a, b) => a.startTime - b.startTime);
    setSubtitles(updated);
    setEditingSubId(newId);
  };

  const handleDeleteSubtitle = (id: string) => {
    setSubtitles(prev => prev.filter(s => s.id !== id));
  };

  // Play/Pause control
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const seekTo = (seconds: number) => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = seconds;
      setCurrentTime(seconds);
    }
  };

  // Text wrapper for drawing text on canvas
  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const linesStr = text.split('\n');
    const resultLines: string[] = [];

    linesStr.forEach(paragraph => {
      const words = paragraph.split(' ');
      let currentLine = words[0] || '';

      for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = ctx.measureText(currentLine + ' ' + word).width;
        if (width < maxWidth) {
          currentLine += ' ' + word;
        } else {
          resultLines.push(currentLine);
          currentLine = word;
        }
      }
      if (currentLine) {
        resultLines.push(currentLine);
      }
    });

    return resultLines;
  };

  // Drawing helper
  const drawSubtitlesOnCanvas = (ctx: CanvasRenderingContext2D, text: string, width: number, height: number) => {
    // Canvas dimensions scaling: scale font size based on rendering height
    const displayFontSize = Math.round(fontSize * (height / 480));
    ctx.font = `600 ${displayFontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    const padding = 12;
    const maxWidth = width - 80;
    const lines = wrapText(ctx, text, maxWidth);

    const lineHeight = displayFontSize * 1.25;
    const boxHeight = lines.length * lineHeight + padding * 2;
    const boxY = height - boxHeight - displayFontSize;

    // Draw background block
    if (bgOpacity > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${bgOpacity})`;
      ctx.fillRect((width - maxWidth) / 2 - 10, boxY, maxWidth + 20, boxHeight);
    }

    // Draw each line of text
    lines.forEach((line, index) => {
      const textY = boxY + padding + (index + 1) * lineHeight;
      
      // Outline stroke
      if (outlineColor) {
        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = Math.max(2, displayFontSize * 0.15);
        ctx.strokeText(line, width / 2, textY);
      }

      // Fill text
      ctx.fillStyle = textColor;
      ctx.fillText(line, width / 2, textY);
    });
  };

  // Abort burning process
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Process aborted.');
    if (currentVideoElementRef.current) {
      currentVideoElementRef.current.pause();
    }
    addToast('info', 'Cancelled', 'Subtitle burn was cancelled.');
  };

  // Burning pipeline using Canvas + MediaRecorder
  const startBurning = async () => {
    if (!videoUrl || !videoWidth || !videoHeight || videoDuration === 0) return;

    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    setStatusText('Preparing subtitles overlay...');
    cancellationRef.current = false;

    const video = document.createElement('video');
    currentVideoElementRef.current = video;
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;

    await new Promise<void>((resolve) => {
      video.onloadeddata = () => resolve();
    });

    // Snapping dimensions to even values
    const finalWidth = videoWidth % 2 === 0 ? videoWidth : videoWidth - 1;
    const finalHeight = videoHeight % 2 === 0 ? videoHeight : videoHeight - 1;

    const canvas = document.createElement('canvas');
    canvas.width = finalWidth;
    canvas.height = finalHeight;
    const ctx = canvas.getContext('2d');

    // Route audio channel
    let audioCtx: AudioContext | null = null;
    let dest: MediaStreamAudioDestinationNode | null = null;

    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaElementSource(video);
      dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
    } catch (e) {
      console.warn('Audio connection failed:', e);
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
        setStatusText('Saving final file...');
        const compositeBlob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(compositeBlob);
        setResultUrl(url);
        setResultSize(compositeBlob.size);
        setProgress(100);
        setIsProcessing(false);
        addToast('success', 'Burning complete!', 'Your video with subtitles is ready to download.');
      };

      video.currentTime = 0;
      video.onseeked = () => {
        if (cancellationRef.current) return;
        video.onseeked = null;
        recorder.start(250);
        video.play();
        setStatusText('Burning captions into frames...');
      };

      const render = () => {
        if (cancellationRef.current) {
          if (recorder.state !== 'inactive') recorder.stop();
          if (audioCtx) audioCtx.close();
          return;
        }

        if (video.ended || video.currentTime >= videoDuration) {
          setProgress(100);
          if (recorder.state !== 'inactive') recorder.stop();
          if (audioCtx) audioCtx.close();
          return;
        }

        if (ctx) {
          ctx.clearRect(0, 0, finalWidth, finalHeight);
          ctx.drawImage(video, 0, 0, finalWidth, finalHeight);

          // Find active subtitle overlay
          const sub = subtitles.find(s => video.currentTime >= s.startTime && video.currentTime <= s.endTime);
          if (sub) {
            drawSubtitlesOnCanvas(ctx, sub.text, finalWidth, finalHeight);
          }
        }

        const percentage = Math.round((video.currentTime / videoDuration) * 100);
        setProgress(Math.min(99, percentage));
        requestAnimationFrame(render);
      };

      video.onplay = () => {
        requestAnimationFrame(render);
      };

    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error burning subtitles';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Burning failed', msg);
    }
  };

  // Formatter for downloading subtitles (.srt / .vtt)
  const formatTime = (secs: number, isVtt = false) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 1000);
    
    const delim = isVtt ? '.' : ',';
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}${delim}${ms.toString().padStart(3, '0')}`;
  };

  const downloadSubtitleFile = (format: 'srt' | 'vtt') => {
    let output = '';
    const isVtt = format === 'vtt';

    if (isVtt) {
      output = 'WEBVTT\n\n';
    }

    subtitles.forEach((sub, index) => {
      if (isVtt) {
        output += `${sub.id}\n`;
      } else {
        output += `${index + 1}\n`;
      }
      output += `${formatTime(sub.startTime, isVtt)} --> ${formatTime(sub.endTime, isVtt)}\n`;
      output += `${sub.text}\n\n`;
    });

    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = videoFile ? videoFile.name.replace(/\.[^/.]+$/, '') + `.${format}` : `subtitles.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setVideoFile(null);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    setResultSize(0);
    setSubtitles([]);
    setActiveSubtitle(null);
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

  const formatSecs = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const ms = Math.floor((secs % 1) * 10);
    return `${m}:${s.toString().padStart(2, '0')}.${ms}`;
  };

  const getOutputFilename = () => {
    if (!videoFile) return 'captioned.mp4';
    const formatObj = supportedFormats.find(f => f.mime === selectedFormat);
    const extension = formatObj ? formatObj.ext : '.mp4';
    return videoFile.name.replace(/\.[^/.]+$/, '') + '_subtitled' + extension;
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
      <input
        ref={subFileInputRef}
        type="file"
        accept=".srt,.vtt"
        style={{ display: 'none' }}
        onChange={handleSubtitleUpload}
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
          <h1 className="pdfc-center-title">Add Subtitles to Video</h1>
          <p className="pdfc-center-subtitle">
            Upload a subtitle file (.srt or .vtt), edit timestamps visually, customize text styling, and burn captions directly into your video clip. Runs 100% offline.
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
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Burning Subtitles</h2>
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
            <X size={14} /> Cancel Burning
          </button>
        </div>
      )}

      {/* ── Active Workspace ── */}
      {videoUrl && !isProcessing && (
        <div className="pdfm-workspace animate-fade-in" style={{ gridTemplateColumns: '1fr 340px' }}>
          {/* Main workspace (left) */}
          <div className="pdfm-grid-area" style={{ padding: '1.5rem 1rem' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Output Preview */}
              {resultUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', background: 'var(--bg-card)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-medium)', boxShadow: 'var(--shadow-md)' }}>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10B981', fontSize: '0.9rem', fontWeight: 700 }}>
                    <CheckCircle2 size={18} />
                    <span>Subtitles Burned Successfully!</span>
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
                      <span style={{ color: 'var(--text-secondary)' }}>Original Video:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{videoFile ? formatBytes(videoFile.size) : ''}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Subtitled Video:</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{formatBytes(resultSize)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Burn Another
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
                      <Download size={15} /> Download Burned Video
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Video Preview & Setup */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Video Player + Subtitle Overlay */}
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

                    {/* Live Subtitle Overlay */}
                    {activeSubtitle && (
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '30px',
                          left: '5%',
                          width: '90%',
                          textAlign: 'center',
                          pointerEvents: 'none',
                          userSelect: 'none',
                          zIndex: 5
                        }}
                      >
                        <span
                          style={{
                            fontSize: `${fontSize}px`,
                            color: textColor,
                            fontFamily: 'sans-serif',
                            fontWeight: 600,
                            padding: '6px 12px',
                            background: bgOpacity > 0 ? `rgba(0, 0, 0, ${bgOpacity})` : 'transparent',
                            borderRadius: '4px',
                            textShadow: outlineColor ? `
                              -1.5px -1.5px 0 ${outlineColor},  
                               1.5px -1.5px 0 ${outlineColor},
                              -1.5px  1.5px 0 ${outlineColor},
                               1.5px  1.5px 0 ${outlineColor}
                            ` : 'none',
                            lineHeight: 1.3,
                            display: 'inline-block',
                            wordBreak: 'break-word',
                            whiteSpace: 'pre-wrap'
                          }}
                        >
                          {activeSubtitle.text}
                        </span>
                      </div>
                    )}
                    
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

                  {/* Playback controller */}
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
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

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {formatSecs(currentTime)} / {formatSecs(videoDuration)}
                    </div>
                  </div>

                  {/* Load tracks row */}
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                    <button
                      onClick={() => subFileInputRef.current?.click()}
                      className="btn btn-secondary"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Upload size={14} /> Load SRT / WebVTT File
                    </button>

                    {subtitles.length > 0 && (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => downloadSubtitleFile('srt')}
                          className="btn btn-secondary"
                          style={{ padding: '0.5rem 0.8rem', fontSize: '0.8rem' }}
                        >
                          Export SRT
                        </button>
                        <button
                          onClick={() => downloadSubtitleFile('vtt')}
                          className="btn btn-secondary"
                          style={{ padding: '0.5rem 0.8rem', fontSize: '0.8rem' }}
                        >
                          Export VTT
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Subtitles sidebar / Editor (right) */}
          <aside className="pdfm-sidebar animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: '520px', padding: '1.25rem 1rem' }}>
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.15rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Subtitle settings
            </h2>

            {/* Styling Panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', background: 'var(--bg-hover)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', marginBottom: '1rem' }}>
              {/* Font Size */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Font Size:</span>
                  <span style={{ fontWeight: 600 }}>{fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={48}
                  step={1}
                  value={fontSize}
                  onChange={e => setFontSize(parseInt(e.target.value))}
                />
              </div>

              {/* Color pickers */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Text Color:</span>
                  <input
                    type="color"
                    value={textColor}
                    onChange={e => setTextColor(e.target.value)}
                    style={{ width: '100%', height: '24px', border: '1px solid var(--border-medium)', borderRadius: '4px', cursor: 'pointer', background: 'transparent' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Outline Color:</span>
                  <input
                    type="color"
                    value={outlineColor}
                    onChange={e => setOutlineColor(e.target.value)}
                    style={{ width: '100%', height: '24px', border: '1px solid var(--border-medium)', borderRadius: '4px', cursor: 'pointer', background: 'transparent' }}
                  />
                </div>
              </div>

              {/* Background opacity */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Background opacity:</span>
                  <span style={{ fontWeight: 600 }}>{Math.round(bgOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.0}
                  step={0.1}
                  value={bgOpacity}
                  onChange={e => setBgOpacity(parseFloat(e.target.value))}
                />
              </div>
            </div>

            {/* List editor */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>Caption Tracks ({subtitles.length})</span>
              <button
                onClick={handleAddSubtitle}
                className="btn btn-secondary"
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
              >
                <Plus size={12} /> Add line
              </button>
            </div>

            {/* Captions scroll block */}
            <div style={{ flex: 1, overflowY: 'auto', border: '1px solid var(--border-medium)', borderRadius: '6px', background: 'var(--bg-hover)', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '220px' }}>
              {subtitles.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem 1rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  No caption tracks. Upload an SRT file or click "Add line" to type manually.
                </div>
              ) : (
                subtitles.map(sub => {
                  const isEditing = editingSubId === sub.id;
                  const isActive = activeSubtitle?.id === sub.id;
                  return (
                    <div
                      key={sub.id}
                      onClick={() => !isEditing && seekTo(sub.startTime)}
                      style={{
                        padding: '0.5rem',
                        borderRadius: '6px',
                        background: 'var(--bg-card)',
                        border: isEditing ? '1px solid #E11D48' : isActive ? '1px solid #3B82F6' : '1px solid var(--border-subtle)',
                        cursor: isEditing ? 'default' : 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem',
                        transition: 'border 0.15s ease'
                      }}
                    >
                      {/* Timestamps */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                        {isEditing ? (
                          <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                            <input
                              type="number"
                              step={0.1}
                              value={sub.startTime}
                              onChange={e => handleSubChange(sub.id, 'startTime', e.target.value)}
                              style={{ width: '45px', padding: '0.1rem 0.25rem', border: '1px solid var(--border-medium)', background: 'var(--bg-hover)', borderRadius: '3px', color: 'var(--text-primary)', fontSize: '0.7rem' }}
                            />
                            <span>→</span>
                            <input
                              type="number"
                              step={0.1}
                              value={sub.endTime}
                              onChange={e => handleSubChange(sub.id, 'endTime', e.target.value)}
                              style={{ width: '45px', padding: '0.1rem 0.25rem', border: '1px solid var(--border-medium)', background: 'var(--bg-hover)', borderRadius: '3px', color: 'var(--text-primary)', fontSize: '0.7rem' }}
                            />
                          </div>
                        ) : (
                          <span>{formatSecs(sub.startTime)} → {formatSecs(sub.endTime)}</span>
                        )}

                        <div style={{ display: 'flex', gap: '0.3rem' }}>
                          {isEditing ? (
                            <button
                              onClick={(e) => { e.stopPropagation(); setEditingSubId(null); }}
                              style={{ border: 'none', background: 'transparent', color: '#10B981', cursor: 'pointer' }}
                            >
                              <Check size={12} />
                            </button>
                          ) : (
                            <button
                              onClick={(e) => { e.stopPropagation(); setEditingSubId(sub.id); }}
                              style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}
                            >
                              <Edit2 size={12} />
                            </button>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteSubtitle(sub.id); }}
                            style={{ border: 'none', background: 'transparent', color: '#EF4444', cursor: 'pointer' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Text */}
                      {isEditing ? (
                        <textarea
                          value={sub.text}
                          onChange={e => handleSubChange(sub.id, 'text', e.target.value)}
                          rows={2}
                          style={{ width: '100%', padding: '0.2rem 0.4rem', border: '1px solid var(--border-medium)', background: 'var(--bg-hover)', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--text-primary)', outline: 'none', resize: 'vertical' }}
                        />
                      ) : (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {sub.text}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Output format selector */}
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

            {/* Burn action */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              {resultUrl ? (
                <button
                  onClick={handleReset}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={15} /> Burn Another Video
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
                    onClick={startBurning}
                    className="pdfm-merge-btn"
                    disabled={subtitles.length === 0 || supportedFormats.length === 0}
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
                    <Sparkles size={16} /> Burn Subtitles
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
      <VideoSubtitlesFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
