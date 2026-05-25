import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, RefreshCw, Sparkles, CheckCircle2, Scissors, Sliders, Play, Pause, Volume2
} from 'lucide-react';
import { AudioTrimmerFaq } from './AudioTrimmerFaq';

interface AudioTrimmerProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const AudioTrimmer: React.FC<AudioTrimmerProps> = ({ addToast, onNavigateHome }) => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioSize, setAudioSize] = useState<number>(0);

  // Buffer references for slicing
  const [decodedBuffer, setDecodedBuffer] = useState<AudioBuffer | null>(null);

  // Trimmer settings
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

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
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const cancellationRef = useRef<boolean>(false);

  // Detect supported compressed browser audio formats
  useEffect(() => {
    const list = [
      { mime: 'audio/mp4', ext: '.m4a', name: 'M4A / AAC' },
      { mime: 'audio/webm;codecs=opus', ext: '.webm', name: 'WebM / Opus' },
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
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [audioUrl, resultUrl]);

  // Draw visual amplitude waveform on canvas
  const drawWaveform = (buffer: AudioBuffer) => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const channelData = buffer.getChannelData(0);
    const step = Math.ceil(channelData.length / width);
    const amp = height / 2;

    // Peak amplitude analysis
    ctx.fillStyle = 'var(--text-secondary)';
    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;
      
      const start = i * step;
      const end = Math.min(start + step, channelData.length);

      for (let j = start; j < end; j++) {
        const val = channelData[j];
        if (val < min) min = val;
        if (val > max) max = val;
      }

      const x = i;
      const y = amp + min * amp;
      const w = 1.5;
      const h = (max - min) * amp;

      // Draw active range in red, inactive in gray
      const timePoint = (i / width) * buffer.duration;
      if (timePoint >= startTime && timePoint <= endTime) {
        ctx.fillStyle = '#E11D48'; // Red highlight range
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; // Muted gray area
      }
      ctx.fillRect(x, Math.max(2, y), w, Math.max(2, h));
    }
  };

  // Re-draw waveform when trim bounds adjust
  useEffect(() => {
    if (decodedBuffer) {
      drawWaveform(decodedBuffer);
    }
  }, [startTime, endTime, decodedBuffer]);

  // Handle uploaded file
  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('audio/')) {
      addToast('error', 'Invalid File Type', 'Please upload an audio file.');
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);

    const url = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioUrl(url);
    setAudioSize(file.size);
    setResultUrl(null);
    setResultSize(0);
    setErrorMsg(null);
    setProgress(0);
    setDecodedBuffer(null);
    setIsPlaying(false);

    // Decode audio buffer in background for slicing and drawing waveform
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const tempCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const buffer = await tempCtx.decodeAudioData(arrayBuffer);
        setDecodedBuffer(buffer);
        setAudioDuration(buffer.duration);
        setStartTime(0);
        setEndTime(buffer.duration);
        tempCtx.close();
      } catch (err) {
        addToast('error', 'Decode error', 'Could not decode audio channels.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Time updater and trimmer loop check
  const handleTimeUpdate = () => {
    const audio = audioPlayerRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);

    if (isPlaying && audio.currentTime >= endTime) {
      audio.currentTime = startTime;
    }
  };

  // Playhead seeking
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const timeline = timelineRef.current;
    const audio = audioPlayerRef.current;
    if (!timeline || !audio || audioDuration === 0) return;

    const rect = timeline.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * audioDuration;

    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Play/Pause control
  const togglePlay = () => {
    const audio = audioPlayerRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (audio.currentTime < startTime || audio.currentTime >= endTime) {
        audio.currentTime = startTime;
      }
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  // Set trimmer positions
  const handleSetStart = () => {
    setStartTime(Math.max(0, Math.min(currentTime, endTime - 0.1)));
  };

  const handleSetEnd = () => {
    setEndTime(Math.max(startTime + 0.1, Math.min(currentTime, audioDuration)));
  };

  // Cancel processing
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Process aborted.');
    addToast('info', 'Cancelled', 'Trimming was cancelled.');
  };

  // Helper: Write WAV file from AudioBuffer
  const bufferToWav = (buffer: AudioBuffer): Blob => {
    const numOfChan = buffer.numberOfChannels;
    const sRate = buffer.sampleRate;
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
    
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + result.length * 2, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numOfChan, true);
    view.setUint32(24, sRate, true);
    view.setUint32(28, sRate * numOfChan * (bitDepth / 8), true);
    view.setUint16(32, numOfChan * (bitDepth / 8), true);
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, result.length * 2, true);
    
    const lng = result.length;
    let index = 44;
    for (let i = 0; i < lng; i++) {
      let sample = Math.max(-1, Math.min(1, result[i]));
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

  // Trimming execution
  const startTrimming = async () => {
    if (!decodedBuffer) return;

    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    }

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    cancellationRef.current = false;

    try {
      setStatusText('Slicing audio samples...');
      
      // Calculate sample slices
      const sampleRate = decodedBuffer.sampleRate;
      const startSample = Math.floor(startTime * sampleRate);
      const endSample = Math.floor(endTime * sampleRate);
      const slicedLength = endSample - startSample;

      if (slicedLength <= 0) {
        throw new Error('Trim range duration must be greater than zero.');
      }

      // Create new buffer context
      const tempCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const slicedBuffer = tempCtx.createBuffer(
        decodedBuffer.numberOfChannels,
        slicedLength,
        sampleRate
      );

      // Copy samples directly (instant!)
      for (let channel = 0; channel < decodedBuffer.numberOfChannels; channel++) {
        const sourceData = decodedBuffer.getChannelData(channel);
        const targetData = slicedBuffer.getChannelData(channel);
        const slicedSlice = sourceData.subarray(startSample, endSample);
        targetData.set(slicedSlice);
      }
      tempCtx.close();

      if (cancellationRef.current) return;
      setProgress(50);

      if (format === 'wav') {
        setStatusText('Compiling trimmed WAV data...');
        setProgress(85);
        await new Promise<void>(resolve => setTimeout(resolve, 50));
        
        const trimmedBlob = bufferToWav(slicedBuffer);
        const url = URL.createObjectURL(trimmedBlob);

        setResultUrl(url);
        setResultSize(trimmedBlob.size);
        setProgress(100);
        setIsProcessing(false);
        addToast('success', 'Trimming complete!', 'Your sliced WAV clip is ready.');
      } else {
        // Record using MediaRecorder in an offline silent rendering loop
        setStatusText('Routing slice to encoder...');
        
        const recordCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const sourceNode = recordCtx.createBufferSource();
        sourceNode.buffer = slicedBuffer;

        const destNode = recordCtx.createMediaStreamDestination();
        sourceNode.connect(destNode);

        const recorder = new MediaRecorder(destNode.stream, {
          mimeType: compressedMime,
          audioBitsPerSecond: 192000,
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = e => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          if (cancellationRef.current) return;
          setStatusText('Writing compressed output...');
          const compressedBlob = new Blob(chunks, { type: compressedMime });
          const url = URL.createObjectURL(compressedBlob);
          setResultUrl(url);
          setResultSize(compressedBlob.size);
          setProgress(100);
          setIsProcessing(false);
          recordCtx.close();
          addToast('success', 'Trimming complete!', 'Your compressed audio slice is ready.');
        };

        recorder.start();
        sourceNode.start();
        setStatusText('Encoding audio tracks...');

        const startTimePoint = recordCtx.currentTime;
        const durationLimit = slicedBuffer.duration;

        const progressLoop = () => {
          if (cancellationRef.current) {
            try { sourceNode.stop(); } catch {}
            if (recorder.state !== 'inactive') recorder.stop();
            recordCtx.close();
            return;
          }

          const elapsed = recordCtx.currentTime - startTimePoint;
          if (elapsed >= durationLimit) {
            setProgress(100);
            try { sourceNode.stop(); } catch {}
            if (recorder.state !== 'inactive') recorder.stop();
            return;
          }

          const pct = Math.round((elapsed / durationLimit) * 100);
          setProgress(50 + Math.round(pct * 0.45));
          requestAnimationFrame(progressLoop);
        };

        progressLoop();
      }
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error slicing audio';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Trimming failed', msg);
    }
  };

  const handleReset = () => {
    setAudioFile(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    setResultSize(0);
    setProgress(0);
    setErrorMsg(null);
    setDecodedBuffer(null);
    setIsPlaying(false);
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
    if (!audioFile) return 'trimmed.wav';
    if (format === 'wav') {
      return audioFile.name.replace(/\.[^/.]+$/, '') + '_trimmed.wav';
    } else {
      const match = supportedMimes.find(m => m.mime === compressedMime);
      const ext = match ? match.ext : '.m4a';
      return audioFile.name.replace(/\.[^/.]+$/, '') + '_trimmed' + ext;
    }
  };

  return (
    <div className="pdfm-page animate-fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files?.[0]) handleFileChange(e.target.files[0]); e.target.value = ''; }}
      />

      {/* ── Dropzone Empty State ── */}
      {!audioUrl && (
        <div
          className="pdfc-center-hero"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); if (e.dataTransfer.files?.[0]) handleFileChange(e.dataTransfer.files[0]); }}
        >
          <div className="dropzone-icon-container" style={{ margin: '0 auto 1.5rem', display: 'flex', background: 'rgba(225, 29, 72, 0.05)', color: '#E11D48', border: '1px solid rgba(225, 29, 72, 0.15)' }}>
            <Scissors size={28} />
          </div>
          <h1 className="pdfc-center-title">Audio Trimmer & Cutter</h1>
          <p className="pdfc-center-subtitle">
            Trim songs, podcast tracks, or voice memos to custom intervals offline in your browser. Live visual waveform editing with 100% security.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'linear-gradient(135deg, #E11D48, #BE123C)', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)' }}>
            <Upload size={18} /> Select Audio File
          </button>
          <p className="pdfc-drop-hint">or drop audio here</p>
        </div>
      )}

      {/* ── Processing Panel ── */}
      {isProcessing && (
        <div className="pdfc-center-hero" style={{ pointerEvents: 'none' }}>
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Processing Audio Trimming</h2>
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
            <X size={14} /> Cancel Trim
          </button>
        </div>
      )}

      {/* ── Active Workspace ── */}
      {audioUrl && !isProcessing && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Main workspace (left) */}
          <div className="pdfm-grid-area" style={{ padding: '1.5rem 1rem' }}>
            <div style={{ maxWidth: '640px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Output Preview */}
              {resultUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', background: 'var(--bg-card)', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-medium)', boxShadow: 'var(--shadow-md)' }}>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10B981', fontSize: '0.9rem', fontWeight: 700 }}>
                    <CheckCircle2 size={18} />
                    <span>Audio Trimmed Successfully!</span>
                  </div>

                  {/* Playback widget */}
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
                      <span style={{ color: 'var(--text-secondary)' }}>Original Size:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatBytes(audioSize)}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Trimmed Size:</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{formatBytes(resultSize)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Trim Another File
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
                      <Download size={15} /> Download Sliced Audio
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Audio Preview & Waveform */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Invisible metadata audio hook */}
                  <audio
                    ref={audioPlayerRef}
                    src={audioUrl || ''}
                    onTimeUpdate={handleTimeUpdate}
                    style={{ display: 'none' }}
                  />

                  {/* Waveform Canvas */}
                  <div style={{ position: 'relative', width: '100%', background: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border-subtle)', padding: '1rem 0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {!decodedBuffer ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <RefreshCw size={20} className="animate-spin" />
                        <span>Analysing audio channels...</span>
                      </div>
                    ) : (
                      <canvas
                        ref={waveformCanvasRef}
                        width={600}
                        height={120}
                        style={{ width: '100%', height: '120px', display: 'block' }}
                      />
                    )}
                  </div>

                  {/* Trimmer visual track slider */}
                  {decodedBuffer && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                        <span>Timeline Slider (Highlighted range loops)</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {formatTime(currentTime)} / {formatTime(audioDuration)}
                        </span>
                      </div>

                      <div
                        ref={timelineRef}
                        onClick={handleTimelineClick}
                        style={{ position: 'relative', height: '24px', background: 'var(--bg-hover)', borderRadius: '6px', border: '1px solid var(--border-medium)', overflow: 'hidden', cursor: 'pointer' }}
                      >
                        {/* Trimmed range highlight */}
                        {audioDuration > 0 && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 0,
                              bottom: 0,
                              left: `${(startTime / audioDuration) * 100}%`,
                              width: `${((endTime - startTime) / audioDuration) * 100}%`,
                              background: 'rgba(225, 29, 72, 0.12)',
                              borderLeft: '2.5px solid #E11D48',
                              borderRight: '2.5px solid #E11D48',
                              boxSizing: 'border-box'
                            }}
                          />
                        )}

                        {/* Current playing line */}
                        {audioDuration > 0 && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 0,
                              bottom: 0,
                              left: `${(currentTime / audioDuration) * 100}%`,
                              width: '2px',
                              background: '#2563EB',
                              zIndex: 10,
                              boxShadow: '0 0 4px rgba(37,99,235,0.5)'
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Playback & Trim buttons */}
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                    <button
                      onClick={togglePlay}
                      disabled={!decodedBuffer}
                      className="btn btn-secondary"
                      style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}
                    >
                      {isPlaying ? (
                        <>
                          <Pause size={14} /> Pause Preview
                        </>
                      ) : (
                        <>
                          <Play size={14} /> Play Preview
                        </>
                      )}
                    </button>

                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button
                        onClick={handleSetStart}
                        disabled={!decodedBuffer}
                        className="btn btn-secondary"
                        style={{ padding: '0.45rem 0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', borderColor: 'rgba(225,29,72,0.2)', color: '#E11D48', background: 'rgba(225,29,72,0.02)' }}
                      >
                        <Scissors size={12} /> Set Start ({formatTime(startTime)})
                      </button>
                      <button
                        onClick={handleSetEnd}
                        disabled={!decodedBuffer}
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
                        disabled={!decodedBuffer}
                        style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>End Time (seconds):</label>
                      <input
                        type="number"
                        min={startTime + 0.1}
                        max={audioDuration}
                        step={0.1}
                        value={parseFloat(endTime.toFixed(2))}
                        onChange={e => setEndTime(Math.max(startTime + 0.1, Math.min(parseFloat(e.target.value) || audioDuration, audioDuration)))}
                        disabled={!decodedBuffer}
                        style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                      />
                    </div>
                  </div>

                  {/* Info notice */}
                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      Trimming audio slices the float sample buffers instantly. If WAV is selected, compilation takes less than 100ms. Compressed recordings compile silently at normal speed.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar animate-fade-in">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Output Settings
            </h2>

            {/* Format selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Container Format:</label>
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

            {/* Duration overview */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.25rem', background: 'var(--bg-hover)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              <div>
                <span>Original File:</span> <strong style={{ color: 'var(--text-primary)' }}>{audioFile ? formatBytes(audioFile.size) : ''}</strong>
              </div>
              <div>
                <span>Song Length:</span> <strong style={{ color: 'var(--text-primary)' }}>{audioDuration.toFixed(1)}s</strong>
              </div>
              <div>
                <span>Trimmed Length:</span> <strong style={{ color: '#E11D48', fontWeight: 700 }}>{(endTime - startTime).toFixed(1)}s</strong>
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
                  <RefreshCw size={15} /> Trim Another Song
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
                    disabled={!decodedBuffer}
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
                    <Sparkles size={16} /> Cut & Trim Audio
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
      <AudioTrimmerFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
