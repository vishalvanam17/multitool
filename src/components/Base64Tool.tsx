import React, { useState, useRef } from 'react';
import {
  Upload, Download, ArrowLeft, Info, Copy, Check, Binary, Type, FileUp, ArrowRightLeft
} from 'lucide-react';
import { Base64ToolFaq } from './Base64ToolFaq';

interface Base64ToolProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const Base64Tool: React.FC<Base64ToolProps> = ({ addToast, onNavigateHome }) => {
  const [mode, setMode] = useState<'text' | 'file'>('text');

  // Text mode state
  const [textInput, setTextInput] = useState<string>('');
  const [textOutput, setTextOutput] = useState<string>('');
  const [textDirection, setTextDirection] = useState<'encode' | 'decode'>('encode');
  const [urlSafe, setUrlSafe] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // File mode state
  const [fileResult, setFileResult] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [fileType, setFileType] = useState<string>('');
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isFileCopied, setIsFileCopied] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Text Mode Logic ──
  const handleTextProcess = (input: string, direction: 'encode' | 'decode') => {
    setTextInput(input);
    setTextDirection(direction);

    if (!input.trim()) {
      setTextOutput('');
      return;
    }

    try {
      if (direction === 'encode') {
        // Standard Base64 encode using btoa with UTF-8 support
        const utf8Bytes = new TextEncoder().encode(input);
        let base64 = '';
        const bytes = new Uint8Array(utf8Bytes);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          base64 += String.fromCharCode(bytes[i]);
        }
        let encoded = btoa(base64);

        if (urlSafe) {
          encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        }
        setTextOutput(encoded);
      } else {
        let b64 = input.trim();
        if (urlSafe) {
          b64 = b64.replace(/-/g, '+').replace(/_/g, '/');
          // Add padding
          while (b64.length % 4 !== 0) b64 += '=';
        }
        const binaryStr = atob(b64);
        const bytes = Uint8Array.from(binaryStr, c => c.charCodeAt(0));
        const decoded = new TextDecoder().decode(bytes);
        setTextOutput(decoded);
      }
    } catch (err) {
      setTextOutput('⚠ Error: Invalid input for this operation.');
    }
  };

  const handleDirectionSwap = () => {
    const newDir = textDirection === 'encode' ? 'decode' : 'encode';
    setTextDirection(newDir);
    // Swap input/output
    const oldOutput = textOutput;
    setTextInput(oldOutput.startsWith('⚠') ? '' : oldOutput);
    handleTextProcess(oldOutput.startsWith('⚠') ? '' : oldOutput, newDir);
  };

  const copyText = (text: string, setter: (v: boolean) => void) => {
    if (!text || text.startsWith('⚠')) return;
    navigator.clipboard.writeText(text);
    setter(true);
    addToast('success', 'Copied!', 'Text copied to clipboard.');
    setTimeout(() => setter(false), 2000);
  };

  // ── File Mode Logic ──
  const handleFileUpload = (file: File) => {
    setFileName(file.name);
    setFileSize(file.size);
    setFileType(file.type || 'application/octet-stream');

    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setFileResult(dataUrl);

      // Preview for images
      if (file.type.startsWith('image/')) {
        setFilePreviewUrl(URL.createObjectURL(file));
      } else {
        setFilePreviewUrl(null);
      }
    };
    reader.readAsDataURL(file);
    addToast('success', 'File Encoded', `"${file.name}" encoded to Base64.`);
  };

  const handleDecodeBase64ToFile = () => {
    if (!fileResult.trim()) return;

    try {
      let b64Data = fileResult.trim();
      let mimeType = 'application/octet-stream';
      let ext = '.bin';

      // Check for data URL header
      const dataUrlMatch = b64Data.match(/^data:([^;]+);base64,(.+)$/);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1];
        b64Data = dataUrlMatch[2];
        const extMap: Record<string, string> = {
          'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/webp': '.webp',
          'image/svg+xml': '.svg', 'application/pdf': '.pdf', 'text/plain': '.txt',
          'application/json': '.json', 'text/html': '.html', 'text/css': '.css',
        };
        ext = extMap[mimeType] || '.bin';
      }

      const binaryStr = atob(b64Data);
      const bytes = Uint8Array.from(binaryStr, c => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: mimeType });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `decoded_file${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      addToast('success', 'File Downloaded', 'Decoded binary file has been saved.');
    } catch (err) {
      addToast('error', 'Decode Failed', 'Could not decode the Base64 string to a file.');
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
        style={{ display: 'none' }}
        onChange={e => { if (e.target.files?.[0]) handleFileUpload(e.target.files[0]); e.target.value = ''; }}
      />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="pdfc-center-title" style={{ textAlign: 'left', margin: 0, fontSize: '1.75rem' }}>Base64 Encoder / Decoder</h1>
          <p className="pdfc-center-subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Encode text & files to Base64 or decode Base64 strings back — works 100% offline.
          </p>
        </div>

        {/* Mode Toggle */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '8px', border: '1px solid var(--border-medium)', minWidth: '220px' }}>
          <button
            onClick={() => setMode('text')}
            style={{
              padding: '0.5rem 1rem', border: 'none', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem',
              background: mode === 'text' ? 'var(--bg-card)' : 'transparent',
              color: mode === 'text' ? '#E11D48' : 'var(--text-secondary)',
              boxShadow: mode === 'text' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            <Type size={14} /> Text Mode
          </button>
          <button
            onClick={() => setMode('file')}
            style={{
              padding: '0.5rem 1rem', border: 'none', borderRadius: '6px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem',
              background: mode === 'file' ? 'var(--bg-card)' : 'transparent',
              color: mode === 'file' ? '#E11D48' : 'var(--text-secondary)',
              boxShadow: mode === 'file' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            <FileUp size={14} /> File Mode
          </button>
        </div>
      </div>

      {/* ── TEXT MODE ── */}
      {mode === 'text' && (
        <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '1rem', alignItems: 'stretch' }}>
          {/* Input Side */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {textDirection === 'encode' ? '📝 Plain Text' : '🔐 Base64 String'}
              </span>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={urlSafe}
                  onChange={e => { setUrlSafe(e.target.checked); handleTextProcess(textInput, textDirection); }}
                  style={{ width: '13px', height: '13px', accentColor: '#E11D48' }}
                />
                URL-Safe
              </label>
            </div>
            <textarea
              value={textInput}
              onChange={(e) => handleTextProcess(e.target.value, textDirection)}
              placeholder={textDirection === 'encode' ? 'Enter plain text to encode...' : 'Paste Base64 string to decode...'}
              style={{
                flex: 1, minHeight: '300px', width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.82rem',
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', color: 'var(--text-primary)', resize: 'vertical', outline: 'none', lineHeight: 1.5
              }}
            />
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {textInput.length} characters
            </div>
          </div>

          {/* Center Swap Button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <button
              onClick={handleDirectionSwap}
              title="Swap direction"
              style={{
                width: '40px', height: '40px', borderRadius: '50%', border: '1px solid var(--border-medium)',
                background: 'var(--bg-card)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#E11D48', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', transition: 'transform 0.2s'
              }}
              onMouseEnter={e => (e.currentTarget.style.transform = 'rotate(180deg)')}
              onMouseLeave={e => (e.currentTarget.style.transform = 'rotate(0deg)')}
            >
              <ArrowRightLeft size={18} />
            </button>
          </div>

          {/* Output Side */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {textDirection === 'encode' ? '🔐 Base64 Output' : '📝 Decoded Text'}
              </span>
              <button
                onClick={() => copyText(textOutput, setIsCopied)}
                disabled={!textOutput || textOutput.startsWith('⚠')}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
              >
                {isCopied ? <Check size={13} style={{ color: '#10B981' }} /> : <Copy size={13} />}
                {isCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <textarea
              value={textOutput}
              readOnly
              placeholder="Result will appear here..."
              style={{
                flex: 1, minHeight: '300px', width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.82rem',
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', color: textOutput.startsWith('⚠') ? '#EF4444' : 'var(--text-primary)',
                resize: 'vertical', outline: 'none', lineHeight: 1.5
              }}
            />
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {textOutput.length} characters
              {textDirection === 'encode' && textInput && !textOutput.startsWith('⚠') && (
                <span style={{ marginLeft: '0.5rem' }}>
                  (size increase: {textOutput.length > 0 ? ((textOutput.length / Math.max(textInput.length, 1)) * 100 - 100).toFixed(0) : 0}%)
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── FILE MODE ── */}
      {mode === 'file' && (
        <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'start' }}>
          {/* Upload / Encode Panel */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Upload size={18} style={{ color: '#E11D48' }} /> Encode File to Base64
            </h3>

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]); }}
              style={{
                padding: '2rem', border: '2px dashed var(--border-medium)', borderRadius: '10px',
                textAlign: 'center', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.85rem',
                transition: 'border-color 0.2s, background 0.2s', background: 'var(--bg-hover)'
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#E11D48'; e.currentTarget.style.background = 'rgba(225,29,72,0.03)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-medium)'; e.currentTarget.style.background = 'var(--bg-hover)'; }}
            >
              <FileUp size={28} style={{ margin: '0 auto 0.5rem', display: 'block', color: '#E11D48' }} />
              <p style={{ margin: 0, fontWeight: 600 }}>Click or drop a file to encode</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem' }}>Any file type supported</p>
            </div>

            {fileName && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>File:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{fileName}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Type:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{fileType}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Original Size:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatBytes(fileSize)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Base64 Length:</span>
                  <span style={{ fontWeight: 600, color: '#E11D48' }}>{fileResult.length.toLocaleString()} chars</span>
                </div>
                {filePreviewUrl && (
                  <div style={{ marginTop: '0.5rem', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
                    <img src={filePreviewUrl} alt="preview" style={{ width: '100%', maxHeight: '160px', objectFit: 'contain', background: 'var(--bg-hover)' }} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Result Panel */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Binary size={18} style={{ color: '#E11D48' }} /> Base64 Data
              </h3>
              <button
                onClick={() => copyText(fileResult, setIsFileCopied)}
                disabled={!fileResult}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
              >
                {isFileCopied ? <Check size={13} style={{ color: '#10B981' }} /> : <Copy size={13} />}
                {isFileCopied ? 'Copied' : 'Copy All'}
              </button>
            </div>

            <textarea
              value={fileResult}
              onChange={e => setFileResult(e.target.value)}
              placeholder="Encoded Base64 data will appear here, or paste a Base64 data URL to decode..."
              style={{
                minHeight: '260px', width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem',
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', color: 'var(--text-primary)', resize: 'vertical', outline: 'none', lineHeight: 1.5
              }}
            />

            <button
              onClick={handleDecodeBase64ToFile}
              disabled={!fileResult.trim()}
              className="btn"
              style={{
                padding: '0.6rem 1rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                background: 'linear-gradient(135deg, #E11D48, #BE123C)', border: 'none', color: '#fff',
                boxShadow: '0 4px 12px rgba(225, 29, 72, 0.25)', width: '100%'
              }}
            >
              <Download size={15} /> Decode & Download as File
            </button>

            <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.55rem 0.7rem', borderRadius: '6px', fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              <Info size={13} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '2px' }} />
              <span>Paste a data URL (data:image/png;base64,...) or raw Base64 text above, then click decode to reconstruct the original binary file.</span>
            </div>
          </div>
        </div>
      )}

      {/* FAQ */}
      <Base64ToolFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
