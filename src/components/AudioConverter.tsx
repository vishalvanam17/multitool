import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, Info, AlertCircle, Sparkles, CheckCircle2, FileAudio, Sliders, Trash2, FileArchive
} from 'lucide-react';
import JSZip from 'jszip';
import { AudioConverterFaq } from './AudioConverterFaq';

interface ConversionQueueItem {
  id: string;
  file: File;
  status: 'pending' | 'decoding' | 'encoding' | 'completed' | 'failed';
  progress: number;
  error?: string;
  resultUrl?: string;
  resultSize?: number;
  resultName?: string;
}

interface AudioConverterProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const AudioConverter: React.FC<AudioConverterProps> = ({ addToast, onNavigateHome }) => {
  const [queue, setQueue] = useState<ConversionQueueItem[]>([]);
  const [targetFormat, setTargetFormat] = useState<'wav' | 'compressed'>('wav');
  const [compressedMime, setCompressedMime] = useState<string>('');
  const [supportedMimes, setSupportedMimes] = useState<{ mime: string; ext: string; name: string }[]>([]);
  const [isConvertingBatch, setIsConvertingBatch] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancellationRef = useRef<boolean>(false);
  const activeAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Detect supported compressed browser audio formats
  useEffect(() => {
    const list = [
      { mime: 'audio/mp4', ext: '.m4a', name: 'M4A / AAC (MPEG)' },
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
      queue.forEach(item => {
        if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
      });
    };
  }, [queue]);

  // Handle uploaded files
  const handleFilesAdded = (files: FileList) => {
    const newItems: ConversionQueueItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('audio/')) {
        addToast('error', 'Invalid File Type', `"${file.name}" is not an audio file.`);
        continue;
      }
      newItems.push({
        id: `item-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 5)}`,
        file,
        status: 'pending',
        progress: 0,
      });
    }

    if (newItems.length > 0) {
      setQueue(prev => [...prev, ...newItems]);
      addToast('success', 'Files Added', `Added ${newItems.length} audio file(s) to queue.`);
    }
  };

  const handleRemoveItem = (id: string) => {
    setQueue(prev => {
      const item = prev.find(i => i.id === id);
      if (item?.resultUrl) URL.revokeObjectURL(item.resultUrl);
      return prev.filter(i => i.id !== id);
    });
  };

  const handleClearQueue = () => {
    queue.forEach(item => {
      if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
    });
    setQueue([]);
    setIsConvertingBatch(false);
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

  // Convert Single Queue Item
  const convertItem = async (item: ConversionQueueItem): Promise<ConversionQueueItem> => {
    const updateProgress = (status: ConversionQueueItem['status'], progress: number) => {
      setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status, progress } : q));
    };

    try {
      updateProgress('decoding', 10);
      const arrayBuffer = await item.file.arrayBuffer();
      
      if (cancellationRef.current) throw new Error('Cancelled');
      updateProgress('decoding', 40);

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      
      if (cancellationRef.current) {
        audioCtx.close();
        throw new Error('Cancelled');
      }
      updateProgress('decoding', 90);

      let outputBlob: Blob;
      let outExt = '.wav';

      if (targetFormat === 'wav') {
        updateProgress('encoding', 10);
        outputBlob = bufferToWav(decodedBuffer);
        updateProgress('encoding', 100);
        audioCtx.close();
      } else {
        updateProgress('encoding', 10);
        // Play silently and record using MediaRecorder
        const recordCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const sourceNode = recordCtx.createBufferSource();
        sourceNode.buffer = decodedBuffer;
        activeAudioSourceRef.current = sourceNode;

        const destNode = recordCtx.createMediaStreamDestination();
        sourceNode.connect(destNode);

        const recorder = new MediaRecorder(destNode.stream, {
          mimeType: compressedMime,
          audioBitsPerSecond: 192000,
        });

        const chunks: Blob[] = [];
        const resultPromise = new Promise<Blob>((resolve, reject) => {
          recorder.ondataavailable = e => {
            if (e.data && e.data.size > 0) chunks.push(e.data);
          };
          recorder.onstop = () => {
            resolve(new Blob(chunks, { type: compressedMime }));
          };
          recorder.onerror = () => reject(new Error('Recorder encountered an error.'));
        });

        recorder.start();
        sourceNode.start();

        const duration = decodedBuffer.duration;
        const startCtxTime = recordCtx.currentTime;

        const syncLoop = async () => {
          return new Promise<void>((resolve, reject) => {
            const check = () => {
              if (cancellationRef.current) {
                try { sourceNode.stop(); } catch {}
                if (recorder.state !== 'inactive') recorder.stop();
                recordCtx.close();
                reject(new Error('Cancelled'));
                return;
              }

              const elapsed = recordCtx.currentTime - startCtxTime;
              if (elapsed >= duration) {
                try { sourceNode.stop(); } catch {}
                if (recorder.state !== 'inactive') recorder.stop();
                resolve();
                return;
              }

              updateProgress('encoding', Math.min(99, Math.round((elapsed / duration) * 100)));
              requestAnimationFrame(check);
            };
            check();
          });
        };

        await syncLoop();
        outputBlob = await resultPromise;
        recordCtx.close();
        audioCtx.close();

        const match = supportedMimes.find(m => m.mime === compressedMime);
        outExt = match ? match.ext : '.m4a';
      }

      const resultUrl = URL.createObjectURL(outputBlob);
      const resultName = item.file.name.replace(/\.[^/.]+$/, '') + outExt;

      return {
        ...item,
        status: 'completed',
        progress: 100,
        resultUrl,
        resultSize: outputBlob.size,
        resultName
      };

    } catch (err) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : 'Conversion failed';
      return {
        ...item,
        status: 'failed',
        progress: 0,
        error: errMsg
      };
    }
  };

  // Convert Queue Batch (Sequentially)
  const startConversion = async () => {
    if (queue.length === 0) return;

    setIsConvertingBatch(true);
    cancellationRef.current = false;

    // Reset non-completed items in queue
    setQueue(prev => prev.map(item => item.status !== 'completed' ? { ...item, status: 'pending', progress: 0 } : item));

    const pendingItems = queue.filter(item => item.status !== 'completed');

    for (let i = 0; i < pendingItems.length; i++) {
      if (cancellationRef.current) break;
      const currentItem = pendingItems[i];
      const updatedItem = await convertItem(currentItem);
      setQueue(prev => prev.map(q => q.id === currentItem.id ? updatedItem : q));
    }

    setIsConvertingBatch(false);
    if (!cancellationRef.current) {
      addToast('success', 'Batch Finished!', 'All pending audio items have been converted.');
    }
  };

  const handleCancelBatch = () => {
    cancellationRef.current = true;
    setIsConvertingBatch(false);
    if (activeAudioSourceRef.current) {
      try { activeAudioSourceRef.current.stop(); } catch {}
    }
    setQueue(prev => prev.map(q => q.status === 'decoding' || q.status === 'encoding' ? { ...q, status: 'failed', error: 'Cancelled by user' } : q));
    addToast('info', 'Process Interrupted', 'Queue batch conversion was aborted.');
  };

  // Bundle ZIP Download
  const downloadAllAsZip = async () => {
    const completed = queue.filter(q => q.status === 'completed' && q.resultUrl);
    if (completed.length === 0) return;

    try {
      const zip = new JSZip();
      for (const item of completed) {
        const res = await fetch(item.resultUrl!);
        const blob = await res.blob();
        zip.file(item.resultName || 'audio.wav', blob);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);

      const a = document.createElement('a');
      a.href = url;
      a.download = 'converted_audio_bundle.zip';
      a.click();
      URL.revokeObjectURL(url);
      addToast('success', 'ZIP Created', 'Your ZIP archive bundle has been downloaded.');
    } catch (err) {
      addToast('error', 'Bundle Failed', 'Could not compile files into ZIP.');
    }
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
        multiple
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files) handleFilesAdded(e.target.files); e.target.value = ''; }}
      />

      {/* ── Dropzone Empty State ── */}
      {queue.length === 0 && (
        <div
          className="pdfc-center-hero"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); if (e.dataTransfer.files) handleFilesAdded(e.dataTransfer.files); }}
        >
          <div className="dropzone-icon-container" style={{ margin: '0 auto 1.5rem', display: 'flex', background: 'rgba(225, 29, 72, 0.05)', color: '#E11D48', border: '1px solid rgba(225, 29, 72, 0.15)' }}>
            <FileAudio size={28} />
          </div>
          <h1 className="pdfc-center-title">Audio Format Converter</h1>
          <p className="pdfc-center-subtitle">
            Convert batch of audio files from MP3, WAV, OGG, M4A, or FLAC into WAV or compressed audio tracks completely offline. Secure and fast.
          </p>
          <button className="pdfc-select-btn" onClick={() => fileInputRef.current?.click()} style={{ background: 'linear-gradient(135deg, #E11D48, #BE123C)', boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)' }}>
            <Upload size={18} /> Select Audio Files
          </button>
          <p className="pdfc-drop-hint">or drop multiple files here</p>
        </div>
      )}

      {/* ── Active Workspace ── */}
      {queue.length > 0 && (
        <div className="pdfm-workspace animate-fade-in">
          {/* Main workspace queue table (left) */}
          <div className="pdfm-grid-area" style={{ padding: '1.5rem 1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Batch Queue ({queue.length} files)</h2>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isConvertingBatch}
                  className="btn btn-secondary"
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                >
                  Add Files
                </button>
                <button
                  onClick={handleClearQueue}
                  disabled={isConvertingBatch}
                  className="btn btn-secondary"
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                >
                  Clear Queue
                </button>
              </div>
            </div>

            {/* Scrollable list queue */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: '420px', padding: '0.2rem' }}>
              {queue.map(item => (
                <div
                  key={item.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    alignItems: 'center',
                    gap: '1rem',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-medium)',
                    borderRadius: '10px',
                    padding: '1rem',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  {/* File Info */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <FileAudio size={18} style={{ color: '#E11D48', flexShrink: 0 }} />
                      <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }}>
                        {item.file.name}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>({formatBytes(item.file.size)})</span>
                    </div>

                    {/* Progress details */}
                    {item.status !== 'pending' && item.status !== 'completed' && item.status !== 'failed' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%' }}>
                        <div style={{ flex: 1, height: '4px', background: 'rgba(0,0,0,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ width: `${item.progress}%`, height: '100%', background: '#E11D48', transition: 'width 0.1s ease' }} />
                        </div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, minWidth: '45px', textAlign: 'right' }}>
                          {item.status === 'decoding' ? `Decoding` : `Encoding`} {item.progress}%
                        </span>
                      </div>
                    )}

                    {/* Completion tags */}
                    {item.status === 'completed' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10B981', fontSize: '0.75rem', fontWeight: 600 }}>
                        <CheckCircle2 size={14} />
                        <span>Converted: {item.resultName} ({formatBytes(item.resultSize || 0)})</span>
                      </div>
                    )}

                    {item.status === 'failed' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#EF4444', fontSize: '0.75rem', fontWeight: 600 }}>
                        <AlertCircle size={14} />
                        <span>Failed: {item.error || 'Unknown error'}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions buttons */}
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {item.status === 'completed' && item.resultUrl && (
                      <a
                        href={item.resultUrl}
                        download={item.resultName}
                        className="btn"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', background: '#10B981', border: 'none', color: '#fff' }}
                      >
                        <Download size={12} /> Download
                      </a>
                    )}
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={isConvertingBatch}
                      style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.2rem' }}
                      className="btn-hover-delete"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Banner details */}
            <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '1.25rem' }}>
              <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
              <span>
                WAV files are compiled instantly. M4A/WebM conversions record audio silently at playback speed. We recommend converting multiple files sequentially using the sidebar settings.
              </span>
            </div>
          </div>

          {/* Settings Sidebar (right) */}
          <aside className="pdfm-sidebar animate-fade-in">
            <h2 className="pdfm-sidebar-title" style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={18} style={{ color: '#E11D48' }} /> Target Format
            </h2>

            {/* Target selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Export Format:</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-medium)' }}>
                <button
                  type="button"
                  onClick={() => setTargetFormat('wav')}
                  disabled={isConvertingBatch}
                  style={{
                    padding: '0.45rem',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: targetFormat === 'wav' ? 'var(--bg-card)' : 'transparent',
                    color: targetFormat === 'wav' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: targetFormat === 'wav' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  WAV (Lossless)
                </button>
                <button
                  type="button"
                  onClick={() => setTargetFormat('compressed')}
                  disabled={isConvertingBatch || supportedMimes.length === 0}
                  style={{
                    padding: '0.45rem',
                    borderRadius: '4px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: targetFormat === 'compressed' ? 'var(--bg-card)' : 'transparent',
                    color: targetFormat === 'compressed' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: targetFormat === 'compressed' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Compressed
                </button>
              </div>
            </div>

            {/* Compressed select */}
            {targetFormat === 'compressed' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.75rem' }} className="animate-fade-in">
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Compressed Container:</label>
                <select
                  value={compressedMime}
                  onChange={e => setCompressedMime(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid var(--border-medium)', borderRadius: '6px', fontSize: '0.85rem', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none' }}
                  disabled={isConvertingBatch}
                >
                  {supportedMimes.map(m => (
                    <option key={m.mime} value={m.mime}>{m.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
              {isConvertingBatch ? (
                <button
                  onClick={handleCancelBatch}
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '0.75rem', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                >
                  Cancel Batch Convert
                </button>
              ) : (
                <>
                  {queue.filter(q => q.status === 'completed').length > 0 && (
                    <button
                      onClick={downloadAllAsZip}
                      className="btn btn-secondary"
                      style={{ width: '100%', padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', borderColor: '#10B981', color: '#10B981' }}
                    >
                      <FileArchive size={16} /> Download Bundle (ZIP)
                    </button>
                  )}

                  <button
                    onClick={startConversion}
                    className="pdfm-merge-btn"
                    disabled={queue.length === 0}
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
                    <Sparkles size={16} /> Convert Queue
                  </button>
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* FAQ */}
      <AudioConverterFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
