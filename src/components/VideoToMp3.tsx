import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, RefreshCw, Sparkles, CheckCircle2, Music, Sliders, Volume2
} from 'lucide-react';
import { VideoToMp3Faq } from './VideoToMp3Faq';

interface VideoToMp3Props {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const VideoToMp3: React.FC<VideoToMp3Props> = ({ addToast, onNavigateHome }) => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoSize, setVideoSize] = useState<number>(0);

  // Audio Stats
  const [sampleRate, setSampleRate] = useState<number>(0);
  const [channels, setChannels] = useState<number>(0);

  // Settings
  const [format, setFormat] = useState<'wav' | 'compressed'>('wav');
  const [compressedMime, setCompressedMime] = useState<string>('');
  const [supportedMimes, setSupportedMimes] = useState<{ mime: string; ext: string; name: string }[]>([]);

  // Workflow / Encoding State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Result Output
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancellationRef = useRef<boolean>(false);
  const currentVideoRef = useRef<HTMLVideoElement | null>(null);

  // Detect supported browser audio formats
  useEffect(() => {
    const list = [
      { mime: 'audio/mp4', ext: '.m4a', name: 'M4A / AAC (Safari/iOS compatible)' },
      { mime: 'audio/webm;codecs=opus', ext: '.webm', name: 'WebM / Opus (High efficiency)' },
      { mime: 'audio/webm', ext: '.webm', name: 'WebM Audio' },
      { mime: 'audio/ogg;codecs=opus', ext: '.ogg', name: 'Ogg / Opus' },
    ].filter(item => {
      try {
        return MediaRecorder.isTypeSupported(item.mime);
      } catch {
        return false;
      }
    });

    setSupportedMimes(list);
    if (list.length > 0) {
      setCompressedMime(list[0].mime);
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
    setVideoSize(file.size);
    setVideoDuration(0);
    setSampleRate(0);
    setChannels(0);
    setResultUrl(null);
    setResultSize(0);
    setErrorMsg(null);
    setProgress(0);
  };

  // Inspect video duration
  const handleVideoLoad = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    setVideoDuration(video.duration);
  };

  // Cancel running extraction
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Extraction aborted.');
    if (currentVideoRef.current) {
      currentVideoRef.current.pause();
    }
    addToast('info', 'Cancelled', 'Extraction was cancelled.');
  };

  // Helper: Write WAV file from AudioBuffer
  const bufferToWav = (buffer: AudioBuffer): Blob => {
    const numOfChan = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // 1 = 16-bit signed integer PCM
    const bitDepth = 16;
    
    let result;
    if (numOfChan === 2) {
      result = interleave(buffer.getChannelData(0), buffer.getChannelData(1));
    } else {
      result = buffer.getChannelData(0);
    }
    
    const bufferArr = new ArrayBuffer(44 + result.length * 2);
    const view = new DataView(bufferArr);
    
    /* RIFF identifier */
    writeString(view, 0, 'RIFF');
    /* file length */
    view.setUint32(4, 36 + result.length * 2, true);
    /* RIFF type */
    writeString(view, 8, 'WAVE');
    /* format chunk identifier */
    writeString(view, 12, 'fmt ');
    /* format chunk length */
    view.setUint32(16, 16, true);
    /* sample format (raw PCM) */
    view.setUint16(20, format, true);
    /* channel count */
    view.setUint16(22, numOfChan, true);
    /* sample rate */
    view.setUint32(24, sampleRate, true);
    /* byte rate (sample rate * block align) */
    view.setUint32(28, sampleRate * numOfChan * (bitDepth / 8), true);
    /* block align (channel count * bytes per sample) */
    view.setUint16(32, numOfChan * (bitDepth / 8), true);
    /* bits per sample */
    view.setUint16(34, bitDepth, true);
    /* data chunk identifier */
    writeString(view, 36, 'data');
    /* data chunk length */
    view.setUint32(40, result.length * 2, true);
    
    // Write samples
    const lng = result.length;
    let index = 44;
    for (let i = 0; i < lng; i++) {
      let sample = Math.max(-1, Math.min(1, result[i]));
      // Scale to 16-bit signed integer
      const sampleVal = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
      view.setInt16(index, sampleVal, true);
      index += 2;
    }
    
    return new Blob([bufferArr], { type: 'audio/wav' });

    function writeString(view: DataView, offset: number, string: string) {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    }

    function interleave(inputL: Float32Array, inputR: Float32Array) {
      const length = inputL.length + inputR.length;
      const result = new Float32Array(length);
      
      let index = 0;
      let inputIndex = 0;
      
      while (index < length) {
        result[index++] = inputL[inputIndex];
        result[index++] = inputR[inputIndex];
        inputIndex++;
      }
      return result;
    }
  };

  // Run the audio extraction
  const startExtraction = async () => {
    if (!videoFile) return;

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    cancellationRef.current = false;

    try {
      if (format === 'wav') {
        setStatusText('Reading video file into memory...');
        const arrayBuffer = await videoFile.arrayBuffer();

        if (cancellationRef.current) return;
        setStatusText('Decoding audio track (this may take a few seconds)...');
        
        // Dynamic progress fake update for UX
        const interval = setInterval(() => {
          setProgress(prev => Math.min(90, prev + 15));
        }, 300);

        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        
        let audioBuffer: AudioBuffer;
        try {
          audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        } catch (err) {
          clearInterval(interval);
          throw new Error('This video contains no audiotrack or the format is unsupported by your browser.');
        }

        clearInterval(interval);
        if (cancellationRef.current) return;

        setSampleRate(audioBuffer.sampleRate);
        setChannels(audioBuffer.numberOfChannels);
        setStatusText('Compiling lossless WAV data...');
        setProgress(95);

        // WAV compile is fast, execute in next tick
        await new Promise<void>((resolve) => setTimeout(resolve, 50));

        const wavBlob = bufferToWav(audioBuffer);
        const url = URL.createObjectURL(wavBlob);

        setResultUrl(url);
        setResultSize(wavBlob.size);
        setProgress(100);
        setIsProcessing(false);
        audioCtx.close();
        addToast('success', 'Extraction complete!', 'Your lossless WAV file is ready.');
      } else {
        // Compressed audio recording via MediaRecorder (real-time extraction)
        setStatusText('Setting up audio recorder...');
        
        const video = document.createElement('video');
        currentVideoRef.current = video;
        video.src = videoUrl!;
        video.muted = true;
        video.playsInline = true;

        await new Promise<void>((resolve) => {
          video.onloadeddata = () => resolve();
        });

        let audioCtx: AudioContext | null = null;
        let dest: MediaStreamAudioDestinationNode | null = null;

        try {
          audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const source = audioCtx.createMediaElementSource(video);
          dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
        } catch (e) {
          throw new Error('Could not open audio capture channel in browser.');
        }

        const recorder = new MediaRecorder(dest.stream, {
          mimeType: compressedMime,
          audioBitsPerSecond: 192000,
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = e => {
          if (e.data && e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = () => {
          if (cancellationRef.current) return;
          setStatusText('Saving audio file...');
          const compressedBlob = new Blob(chunks, { type: compressedMime });
          const url = URL.createObjectURL(compressedBlob);
          setResultUrl(url);
          setResultSize(compressedBlob.size);
          setProgress(100);
          setIsProcessing(false);
          addToast('success', 'Extraction complete!', 'Your compressed audio track is ready.');
        };

        recorder.start();
        video.play();
        setStatusText('Extracting audio track...');

        const checkLoop = () => {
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

          const percentage = Math.round((video.currentTime / videoDuration) * 100);
          setProgress(Math.min(99, percentage));
          requestAnimationFrame(checkLoop);
        };

        checkLoop();
      }
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error extracting audio';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Extraction failed', msg);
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

  const getOutputFilename = () => {
    if (!videoFile) return 'audio.wav';
    if (format === 'wav') {
      return videoFile.name.replace(/\.[^/.]+$/, '') + '.wav';
    } else {
      const match = supportedMimes.find(m => m.mime === compressedMime);
      const ext = match ? match.ext : '.m4a';
      return videoFile.name.replace(/\.[^/.]+$/, '') + ext;
    }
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
            <Music size={28} />
          </div>
          <h1 className="pdfc-center-title">Extract Audio track</h1>
          <p className="pdfc-center-subtitle">
            Extract the audio track from any video clip and download it as a high-quality audio file. Works 100% offline in your browser.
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
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Extracting Audio</h2>
          <div className="pdfc-progress-bar" style={{ width: '320px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.15s ease' }} />
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, margin: 0 }}>{statusText}</p>
          <p className="pdfc-drop-hint" style={{ marginTop: '0.25rem' }}>Processing offline… {progress}%</p>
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
            <X size={14} /> Cancel Extraction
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
                    <span>Audio Extracted Successfully!</span>
                  </div>

                  {/* Audio Player */}
                  <div style={{ width: '100%', padding: '1.5rem', background: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                      <Volume2 size={20} className="animate-pulse" style={{ color: '#E11D48' }} />
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{getOutputFilename()}</span>
                    </div>
                    <audio
                      src={resultUrl}
                      controls
                      style={{ width: '100%' }}
                    />
                  </div>

                  {/* File savings details card */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', width: '100%', background: 'var(--bg-hover)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Source Video Size:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatBytes(videoSize)}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Extracted Audio Size:</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{formatBytes(resultSize)}</span>
                    </div>
                  </div>

                  {sampleRate > 0 && (
                    <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <div>
                        Sample Rate: <strong style={{ color: 'var(--text-primary)' }}>{sampleRate} Hz</strong>
                      </div>
                      <div>
                        Channels: <strong style={{ color: 'var(--text-primary)' }}>{channels === 1 ? 'Mono' : 'Stereo'}</strong>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Extract Another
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
                      <Download size={15} /> Download Audio File
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Video Preview & Setup */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Video Player */}
                  <div style={{ width: '100%', background: '#000', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: '16/9' }}>
                    <video
                      src={videoUrl}
                      onLoadedMetadata={handleVideoLoad}
                      controls
                      style={{ width: '100%', maxHeight: '380px', objectFit: 'contain' }}
                      muted
                    />
                  </div>

                  {/* Metadata labels */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <div>
                      <span>Video Name:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoFile?.name}</strong>
                    </div>
                    <div>
                      <span>Duration:</span> <strong style={{ color: 'var(--text-primary)' }}>{videoDuration ? videoDuration.toFixed(1) + 's' : ''}</strong>
                    </div>
                    <div>
                      <span>Size:</span> <strong style={{ color: 'var(--text-primary)' }}>{formatBytes(videoSize)}</strong>
                    </div>
                  </div>

                  {/* Silent conversion information flag */}
                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      {format === 'wav'
                        ? 'Lossless WAV extraction parses the audio track in memory. It is extremely fast and completes in a fraction of a second.'
                        : 'Compressed audio recording runs in real-time. The audio plays silently while recording runs in the background.'}
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar animate-fade-in">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Extraction Settings
            </h2>

            {/* Format selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Output Audio Format:</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-medium)' }}>
                <button
                  type="button"
                  onClick={() => setFormat('wav')}
                  disabled={!!resultUrl}
                  style={{
                    padding: '0.45rem',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: format === 'wav' ? 'var(--bg-card)' : 'transparent',
                    color: format === 'wav' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: format === 'wav' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  WAV (Lossless)
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('compressed')}
                  disabled={!!resultUrl || supportedMimes.length === 0}
                  style={{
                    padding: '0.45rem',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: format === 'compressed' ? 'var(--bg-card)' : 'transparent',
                    color: format === 'compressed' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: format === 'compressed' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Compressed
                </button>
              </div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.1rem', lineHeight: 1.3 }}>
                {format === 'wav'
                  ? 'Highly compatible CD-quality format. Extracted instantaneously in less than 1 second.'
                  : 'Highly compressed files (M4A/WebM) extracted at 192kbps quality via browser audio recorder.'}
              </p>
            </div>

            {/* Compressed format Mime Selector (only if format === 'compressed') */}
            {format === 'compressed' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.75rem' }} className="animate-fade-in">
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Compressed format:</label>
                <select
                  value={compressedMime}
                  onChange={e => setCompressedMime(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                  disabled={!!resultUrl}
                >
                  {supportedMimes.map(m => (
                    <option key={m.mime} value={m.mime}>{m.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
              {resultUrl ? (
                <button
                  onClick={handleReset}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={15} /> Extract Another Video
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
                    onClick={startExtraction}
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
                    <Sparkles size={16} /> Extract Audio track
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
      <VideoToMp3Faq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
