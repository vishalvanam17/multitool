import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, X, Info, AlertCircle, RefreshCw, Sparkles, CheckCircle2, Mic, Sliders, Volume2
} from 'lucide-react';
import { NoiseRemoverFaq } from './NoiseRemoverFaq';

interface NoiseRemoverProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const NoiseRemover: React.FC<NoiseRemoverProps> = ({ addToast, onNavigateHome }) => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioSize, setAudioSize] = useState<number>(0);

  // Settings
  const [lowCut, setLowCut] = useState<number>(80); // Highpass frequency (Hz)
  const [highCut, setHighCut] = useState<number>(8000); // Lowpass frequency (Hz)
  const [thresholdDb, setThresholdDb] = useState<number>(-45); // Gate threshold (dB)
  const [gateDepth, setGateDepth] = useState<number>(80); // 0-100% attenuation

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

  // Denoising Algorithm (Highpass + Lowpass filters + dynamic Noise Gate follower)
  const processDenoise = async () => {
    if (!audioFile) return;

    setIsProcessing(true);
    setProgress(0);
    setErrorMsg(null);
    cancellationRef.current = false;

    try {
      setStatusText('Reading audio file...');
      const arrayBuffer = await audioFile.arrayBuffer();

      if (cancellationRef.current) return;
      setStatusText('Decoding voice track...');
      setProgress(15);

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      let decodedBuffer: AudioBuffer;
      try {
        decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      } catch (err) {
        audioCtx.close();
        throw new Error('Could not decode audio channels.');
      }

      if (cancellationRef.current) {
        audioCtx.close();
        return;
      }
      setStatusText('Applying highpass and lowpass filters...');
      setProgress(40);

      const sampleRate = decodedBuffer.sampleRate;
      const channels = decodedBuffer.numberOfChannels;
      const length = decodedBuffer.length;

      // 1. Render filters via OfflineAudioContext
      const offlineCtx = new OfflineAudioContext(channels, length, sampleRate);
      
      const source = offlineCtx.createBufferSource();
      source.buffer = decodedBuffer;

      // Low frequency cut filter
      const hpFilter = offlineCtx.createBiquadFilter();
      hpFilter.type = 'highpass';
      hpFilter.frequency.value = lowCut;

      // High frequency cut filter
      const lpFilter = offlineCtx.createBiquadFilter();
      lpFilter.type = 'lowpass';
      lpFilter.frequency.value = highCut;

      source.connect(hpFilter);
      hpFilter.connect(lpFilter);
      lpFilter.connect(offlineCtx.destination);
      source.start();

      const filteredBuffer = await offlineCtx.startRendering();
      audioCtx.close();

      if (cancellationRef.current) return;
      setStatusText('Running dynamic soft-knee Noise Gate...');
      setProgress(70);

      // 2. Apply Custom Soft-Knee Envelope follower Noise Gate on the filtered buffers
      const threshold = Math.pow(10, thresholdDb / 20); // convert dB to linear amplitude
      const attackCoeff = Math.exp(-1 / (sampleRate * 0.01)); // 10ms attack constant
      const releaseCoeff = Math.exp(-1 / (sampleRate * 0.15)); // 150ms release constant
      let envelope = 0;

      // Attenuation factor when gated (depth 0 to 1)
      const maxAttenuation = 1.0 - (gateDepth / 100) * 0.98; // depth 100% = 0.02 gate floor (34dB cut)

      const numChannels = filteredBuffer.numberOfChannels;
      const channelData = [];
      for (let c = 0; c < numChannels; c++) {
        channelData.push(filteredBuffer.getChannelData(c));
      }

      // Single-pass envelope follower + gain multiplier
      for (let i = 0; i < length; i++) {
        if (i % 20000 === 0 && cancellationRef.current) return;

        // Peak signal value across channels to preserve stereo alignment
        let peakSample = 0;
        for (let c = 0; c < numChannels; c++) {
          const absVal = Math.abs(channelData[c][i]);
          if (absVal > peakSample) peakSample = absVal;
        }

        // Envelope smooth filter
        if (peakSample > envelope) {
          envelope = attackCoeff * envelope + (1 - attackCoeff) * peakSample;
        } else {
          envelope = releaseCoeff * envelope + (1 - releaseCoeff) * peakSample;
        }

        // Gate Gain curve (soft-knee transition)
        let gain = 1.0;
        if (envelope < threshold) {
          const ratio = envelope / threshold; // 0.0 to 1.0
          // Interpolate soft gain from max attenuation floor up to 1.0
          gain = maxAttenuation + (1.0 - maxAttenuation) * Math.pow(ratio, 2);
        }

        // Apply gain to sample
        for (let c = 0; c < numChannels; c++) {
          channelData[c][i] *= gain;
        }
      }

      if (cancellationRef.current) return;
      setStatusText('Compiling enhanced WAV container...');
      setProgress(90);
      await new Promise<void>(resolve => setTimeout(resolve, 50));

      const processedBlob = bufferToWav(filteredBuffer);
      const url = URL.createObjectURL(processedBlob);

      setResultUrl(url);
      setResultSize(processedBlob.size);
      setProgress(100);
      setIsProcessing(false);
      addToast('success', 'Voice Enhanced!', 'Background noise has been successfully removed.');

    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'Denoising failed';
      setErrorMsg(msg);
      setIsProcessing(false);
      addToast('error', 'Denoise failed', msg);
    }
  };

  const handleCancel = () => {
    cancellationRef.current = true;
    setIsProcessing(false);
    setProgress(0);
    addToast('info', 'Process Interrupted', 'Audio denoising was cancelled.');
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
            <Mic size={28} />
          </div>
          <h1 className="pdfc-center-title">Podcast Noise Remover (AI)</h1>
          <p className="pdfc-center-subtitle">
            Enhance voice recordings on-device. Apply low-cut hum filters, high-cut hiss filters, and custom envelope noise gates instantly offline.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'linear-gradient(135deg, #E11D48, #BE123C)', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)' }}>
            <Upload size={18} /> Select Voice Recording
          </button>
          <p className="pdfc-drop-hint">or drop audio here</p>
        </div>
      )}

      {/* ── Processing Panel ── */}
      {isProcessing && (
        <div className="pdfc-center-hero" style={{ pointerEvents: 'none' }}>
          <h2 className="pdfc-center-title" style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Denoising Audio Track</h2>
          <div className="pdfc-progress-bar" style={{ width: '320px', margin: '0.5rem auto 1.5rem', height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
            <div className="pdfc-progress-fill" style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #E11D48, #F97316)', transition: 'width 0.15s ease' }} />
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500, margin: 0 }}>{statusText}</p>
          <p className="pdfc-drop-hint" style={{ marginTop: '0.25rem' }}>Filtering signals in browser… {progress}%</p>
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
                    <span>Background Noise Removed Successfully!</span>
                  </div>

                  {/* Playback widget */}
                  <div style={{ width: '100%', padding: '1.5rem', background: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                      <Volume2 size={20} className="animate-pulse" style={{ color: '#E11D48' }} />
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{audioFile?.name.replace(/\.[^/.]+$/, '') + '_denoised.wav'}</span>
                    </div>
                    <audio
                      src={resultUrl}
                      controls
                      style={{ width: '100%' }}
                    />
                  </div>

                  {/* File details card */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', width: '100%', background: 'var(--bg-hover)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-subtle)', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Original File Size:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatBytes(audioSize)}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Enhanced File Size:</span>
                      <span style={{ fontWeight: 700, color: '#10B981' }}>{formatBytes(resultSize)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <button
                      onClick={handleReset}
                      className="btn btn-secondary"
                      style={{ padding: '0.6rem 1.25rem' }}
                    >
                      <RefreshCw size={15} /> Denoise Another Recording
                    </button>
                    <a
                      href={resultUrl}
                      download={audioFile ? audioFile.name.replace(/\.[^/.]+$/, '') + '_denoised.wav' : 'enhanced.wav'}
                      className="btn"
                      style={{
                        padding: '0.6rem 1.5rem',
                        background: 'linear-gradient(135deg, #10B981, #059669)',
                        color: '#fff',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                      }}
                    >
                      <Download size={15} /> Download Enhanced Audio
                    </a>
                  </div>

                </div>
              ) : (
                /* Source Audio Preview & Controls */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', background: 'var(--bg-card)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-medium)' }}>
                  
                  {/* Waveform wrapper */}
                  <div style={{ width: '100%', height: '140px', background: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <Mic size={32} style={{ color: '#E11D48' }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{audioFile?.name}</span>
                    <audio
                      src={audioUrl || ''}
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
                      <span>File Size:</span> <strong style={{ color: 'var(--text-primary)' }}>{formatBytes(audioSize)}</strong>
                    </div>
                  </div>

                  {/* Silent conversion information flag */}
                  <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                    <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
                    <span>
                      Denoising uses on-device DSP filters. Low-cut cuts low AC rumble, high-cut removes background hiss, and the dynamic noise gate attenuates ambient hum during pauses.
                    </span>
                  </div>

                </div>
              )}
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar animate-fade-in">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> DSP Filters Setup
            </h2>

            {/* Low-Cut High-pass filter */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Low-Cut (Rumble Cut):</span>
                <span style={{ color: '#E11D48', fontWeight: 600 }}>{lowCut} Hz</span>
              </div>
              <input
                type="range"
                min={20}
                max={250}
                step={5}
                value={lowCut}
                onChange={e => setLowCut(parseInt(e.target.value))}
                disabled={!!resultUrl}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                Eliminates heating rumble, wind, and low hums below this frequency.
              </span>
            </div>

            {/* High-Cut Low-pass filter */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                <span style={{ color: 'var(--text-secondary)' }}>High-Cut (Hiss Cut):</span>
                <span style={{ color: '#E11D48', fontWeight: 600 }}>{highCut} Hz</span>
              </div>
              <input
                type="range"
                min={4000}
                max={12000}
                step={250}
                value={highCut}
                onChange={e => setHighCut(parseInt(e.target.value))}
                disabled={!!resultUrl}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                Eliminates whistling, electrical whistling, and line hiss.
              </span>
            </div>

            {/* Noise Gate threshold */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Gate Threshold (Mute floor):</span>
                <span style={{ color: '#E11D48', fontWeight: 600 }}>{thresholdDb} dB</span>
              </div>
              <input
                type="range"
                min={-60}
                max={-20}
                step={1}
                value={thresholdDb}
                onChange={e => setThresholdDb(parseInt(e.target.value))}
                disabled={!!resultUrl}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                Signals quieter than this limit will be muted during speech silences.
              </span>
            </div>

            {/* Noise Gate attenuation depth */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 500 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Gate Reduction Strength:</span>
                <span style={{ color: '#E11D48', fontWeight: 600 }}>{gateDepth}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={gateDepth}
                onChange={e => setGateDepth(parseInt(e.target.value))}
                disabled={!!resultUrl}
              />
              <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                Percentage of attenuation to apply to background noise. 100% is full silence.
              </span>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
              {resultUrl ? (
                <button
                  onClick={handleReset}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={15} /> Denoise Another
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
                    onClick={processDenoise}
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
                    <Sparkles size={16} /> Enhance Podcast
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
      <NoiseRemoverFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
