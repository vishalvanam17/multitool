import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, RefreshCw, Sparkles, CheckCircle2, AudioLines, Sliders, Volume2
} from 'lucide-react';
import { AudioCompressorFaq } from './AudioCompressorFaq';

interface AudioCompressorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const AudioCompressor: React.FC<AudioCompressorProps> = ({ addToast, onNavigateHome }) => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioSize, setAudioSize] = useState<number>(0);
  const [originalSampleRate, setOriginalSampleRate] = useState<number>(0);
  const [originalChannels, setOriginalChannels] = useState<number>(0);

  // Settings
  const [format, setFormat] = useState<'wav' | 'compressed'>('wav');
  const [channels, setChannels] = useState<'original' | 'mono'>('mono');
  const [sampleRate, setSampleRate] = useState<number>(22050);
  const [targetBitrate, setTargetBitrate] = useState<number>(64); // kbps for compressed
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
  const activeAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);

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

  // Handle uploaded file
  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('audio/')) {
      addToast('error', 'Invalid File Type', 'Please upload an audio file.');
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);

    // Initial inspect via temporary AudioContext
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const tempCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const buffer = await tempCtx.decodeAudioData(arrayBuffer);
        setAudioDuration(buffer.duration);
        setOriginalSampleRate(buffer.sampleRate);
        setOriginalChannels(buffer.numberOfChannels);
        
        // Suggest lower resample rate for compression
        if (buffer.sampleRate > 22050) {
          setSampleRate(22050);
        } else {
          setSampleRate(buffer.sampleRate);
        }

        tempCtx.close();
      } catch (err) {
        addToast('error', 'Inspect failed', 'Could not decode audio header.');
      }
    };
    reader.readAsArrayBuffer(file);

    const url = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioUrl(url);
    setAudioSize(file.size);
    setResultUrl(null);
    setResultSize(0);
    setErrorMsg(null);
    setProgress(0);
  };

  // Cancel processing
  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setStatusText('Compression cancelled.');
    if (activeAudioSourceRef.current) {
      try {
        activeAudioSourceRef.current.stop();
      } catch {}
    }
    addToast('info', 'Cancelled', 'Compression was aborted.');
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

  // Compression Pipeline
  const startCompression = async () => {
    if (!audioFile) return;

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    cancellationRef.current = false;

    try {
      setStatusText('Reading audio file...');
      const arrayBuffer = await audioFile.arrayBuffer();

      if (cancellationRef.current) return;
      setStatusText('Decoding audio channel vectors...');
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      let decodedBuffer: AudioBuffer;
      try {
        decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      } catch (err) {
        throw new Error('Decoder failed. File format might be corrupted or unsupported.');
      }

      if (cancellationRef.current) return;
      setStatusText('Resampling and downmixing audio...');
      setProgress(30);

      // Resampling parameters
      const targetChannels = channels === 'mono' ? 1 : decodedBuffer.numberOfChannels;
      const targetSampleRate = sampleRate;
      const targetDuration = decodedBuffer.duration;

      // Natively resample and mix using OfflineAudioContext
      const offlineCtx = new OfflineAudioContext(
        targetChannels,
        Math.round(targetDuration * targetSampleRate),
        targetSampleRate
      );

      const bufferSource = offlineCtx.createBufferSource();
      bufferSource.buffer = decodedBuffer;
      bufferSource.connect(offlineCtx.destination);
      bufferSource.start();

      const resampledBuffer = await offlineCtx.startRendering();
      audioCtx.close();

      if (cancellationRef.current) return;
      setProgress(60);

      if (format === 'wav') {
        setStatusText('Writing resampled WAV container...');
        setProgress(85);
        await new Promise<void>(resolve => setTimeout(resolve, 50));
        
        const compressedBlob = bufferToWav(resampledBuffer);
        const url = URL.createObjectURL(compressedBlob);

        setResultUrl(url);
        setResultSize(compressedBlob.size);
        setProgress(100);
        setIsProcessing(false);
        addToast('success', 'Compression complete!', 'Your resampled WAV file is ready.');
      } else {
        // Record using MediaRecorder in an offline loop at playback speed
        setStatusText('Routing compressed encoder...');
        
        // Secondary real-time playback context (silent)
        const recordCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const sourceNode = recordCtx.createBufferSource();
        sourceNode.buffer = resampledBuffer;
        activeAudioSourceRef.current = sourceNode;

        const destNode = recordCtx.createMediaStreamDestination();
        sourceNode.connect(destNode);

        const recorder = new MediaRecorder(destNode.stream, {
          mimeType: compressedMime,
          audioBitsPerSecond: targetBitrate * 1000,
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = e => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          if (cancellationRef.current) return;
          setStatusText('Compressing audio tracks...');
          const compressedBlob = new Blob(chunks, { type: compressedMime });
          const url = URL.createObjectURL(compressedBlob);
          setResultUrl(url);
          setResultSize(compressedBlob.size);
          setProgress(100);
          setIsProcessing(false);
          recordCtx.close();
          addToast('success', 'Compression complete!', 'Compressed audio file is ready.');
        };

        recorder.start();
        sourceNode.start();
        setStatusText('Encoding compressed blocks...');

        const startTimePoint = recordCtx.currentTime;
        const durationLimit = resampledBuffer.duration;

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
          setProgress(Math.min(99, 60 + Math.round(pct * 0.4)));
          requestAnimationFrame(progressLoop);
        };

        progressLoop();
      }
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Error compressing audio';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Compression failed', msg);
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
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getCompressionSavings = () => {
    if (!audioFile || resultSize === 0) return 0;
    const savings = ((audioFile.size - resultSize) / audioFile.size) * 100;
    return Math.max(0, parseFloat(savings.toFixed(1)));
  };

  const getOutputFilename = () => {
    if (!audioFile) return 'compressed.wav';
    if (format === 'wav') {
      return audioFile.name.replace(/\.[^/.]+$/, '') + '_compressed.wav';
    } else {
      const match = supportedMimes.find(m => m.mime === compressedMime);
      const ext = match ? match.ext : '.m4a';
      return audioFile.name.replace(/\.[^/.]+$/, '') + '_compressed' + ext;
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
            <AudioLines size={28} />
          </div>
          <h1 className="pdfc-center-title">Audio Compressor</h1>
          <p className="pdfc-center-subtitle">
            Downsample sample rates, mix channels, or adjust encoder bitrates offline in your browser to compress audio files with ease. 100% secure.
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
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Compressing Audio</h2>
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
            <X size={14} /> Cancel Compression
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
                    <span>Audio Compressed Successfully!</span>
                  </div>

                  {/* Audio player card */}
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
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{audioFile ? formatBytes(audioFile.size) : ''}</span>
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
                      <RefreshCw size={15} /> Compress Another File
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
                      <Download size={15} /> Download Compressed Audio
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Audio Preview & Setup */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Visual Waveform placeholder */}
                  <div style={{ width: '100%', height: '140px', background: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Volume2 size={32} style={{ color: '#E11D48' }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{audioFile?.name}</span>
                    <audio
                      src={audioUrl}
                      controls
                      style={{ width: '90%', maxWidth: '400px', height: '36px' }}
                    />
                  </div>

                  {/* Metadata labels */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <div>
                      <span>Duration:</span> <strong style={{ color: 'var(--text-primary)' }}>{audioDuration ? audioDuration.toFixed(1) + 's' : ''}</strong>
                    </div>
                    <div>
                      <span>Original Size:</span> <strong style={{ color: 'var(--text-primary)' }}>{formatBytes(audioSize)}</strong>
                    </div>
                    <div>
                      <span>Sample Rate:</span> <strong style={{ color: 'var(--text-primary)' }}>{originalSampleRate} Hz</strong>
                    </div>
                    <div>
                      <span>Channels:</span> <strong style={{ color: 'var(--text-primary)' }}>{originalChannels === 1 ? 'Mono' : originalChannels === 2 ? 'Stereo' : originalChannels}</strong>
                    </div>
                  </div>

                  {/* Silent conversion information flag */}
                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      Audio compression resamples audio channels directly in-memory. If you select WAV, it is processed instantly. Compressed recording executes silently via background audio nodes.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar animate-fade-in">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Compression Options
            </h2>

            {/* Format selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Output Container:</label>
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

            {/* Channels downmix */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.75rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Channels Mix:</label>
              <select
                value={channels}
                onChange={e => setChannels(e.target.value as any)}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl}
              >
                <option value="original">Original Channels ({originalChannels})</option>
                <option value="mono">Downmix to Mono (Save 50% space)</option>
              </select>
            </div>

            {/* Resample Rate selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.75rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Sample Rate:</label>
              <select
                value={sampleRate}
                onChange={e => setSampleRate(parseInt(e.target.value))}
                style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                disabled={!!resultUrl}
              >
                {originalSampleRate > 0 && <option value={originalSampleRate}>Original ({originalSampleRate} Hz)</option>}
                <option value={48000}>48,000 Hz (High Quality)</option>
                <option value={44100}>44,100 Hz (CD Quality)</option>
                <option value={32000}>32,000 Hz (FM Quality)</option>
                <option value={22050}>22,050 Hz (AM Quality)</option>
                <option value={11025}>11,025 Hz (Low Quality / Voice)</option>
              </select>
            </div>

            {/* Compressed format Mime Selector (only if format === 'compressed') */}
            {format === 'compressed' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginTop: '0.75rem' }} className="animate-fade-in">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Compressed Container:</label>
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

                {/* Target Bitrate Slider */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Target Bitrate:</span>
                    <span style={{ color: '#E11D48', fontWeight: 600 }}>{targetBitrate} kbps</span>
                  </div>
                  <input
                    type="range"
                    min={32}
                    max={192}
                    step={16}
                    value={targetBitrate}
                    onChange={e => setTargetBitrate(parseInt(e.target.value))}
                    disabled={!!resultUrl}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                    Lower bitrates produce smaller files but introduce compression noise.
                  </span>
                </div>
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
                  <RefreshCw size={15} /> Compress Another Audio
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
                    <Sparkles size={16} /> Compress Audio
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
      <AudioCompressorFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
