import React, { useState, useMemo } from 'react';
import {
  ArrowLeft, Info, Copy, Check, Trash2, Plus, X, Link
} from 'lucide-react';
import { UrlEncoderFaq } from './UrlEncoderFaq';

interface QueryParam {
  id: string;
  key: string;
  value: string;
}

interface UrlEncoderProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const UrlEncoder: React.FC<UrlEncoderProps> = ({ addToast, onNavigateHome }) => {
  const [inputText, setInputText] = useState<string>('');
  const [mode, setMode] = useState<'component' | 'uri'>('component');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // Query Params Editor
  const [queryParams, setQueryParams] = useState<QueryParam[]>([]);
  const [baseUrl, setBaseUrl] = useState<string>('');

  // Process encode/decode
  const outputText = useMemo(() => {
    if (!inputText.trim()) return '';
    try {
      if (direction === 'encode') {
        return mode === 'component' ? encodeURIComponent(inputText) : encodeURI(inputText);
      } else {
        return mode === 'component' ? decodeURIComponent(inputText) : decodeURI(inputText);
      }
    } catch {
      return '⚠ Error: Invalid input for this operation.';
    }
  }, [inputText, mode, direction]);

  // Parse URL into query parameters
  const parseUrlParams = (urlStr: string) => {
    try {
      // Handle both full URLs and just query strings
      let queryStr = urlStr;
      let base = '';

      const qIdx = urlStr.indexOf('?');
      if (qIdx >= 0) {
        base = urlStr.slice(0, qIdx);
        queryStr = urlStr.slice(qIdx + 1);
      } else if (urlStr.includes('://') || urlStr.startsWith('/')) {
        base = urlStr;
        queryStr = '';
      }

      setBaseUrl(base);

      if (!queryStr.trim()) {
        setQueryParams([]);
        return;
      }

      const pairs = queryStr.split('&').filter(p => p.length > 0);
      const params: QueryParam[] = pairs.map((pair, idx) => {
        const eqIdx = pair.indexOf('=');
        const key = eqIdx >= 0 ? decodeURIComponent(pair.slice(0, eqIdx)) : decodeURIComponent(pair);
        const value = eqIdx >= 0 ? decodeURIComponent(pair.slice(eqIdx + 1)) : '';
        return { id: `p-${Date.now()}-${idx}`, key, value };
      });

      setQueryParams(params);
    } catch {
      addToast('error', 'Parse Error', 'Could not parse the URL query string.');
    }
  };

  // Build URL from query params
  const builtUrl = useMemo(() => {
    if (queryParams.length === 0) return baseUrl;
    const qs = queryParams
      .filter(p => p.key.trim())
      .map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
      .join('&');
    return qs ? `${baseUrl}?${qs}` : baseUrl;
  }, [queryParams, baseUrl]);

  const handleParamChange = (id: string, field: 'key' | 'value', val: string) => {
    setQueryParams(prev => prev.map(p => p.id === id ? { ...p, [field]: val } : p));
  };

  const addParam = () => {
    setQueryParams(prev => [...prev, { id: `p-${Date.now()}-${Math.random()}`, key: '', value: '' }]);
  };

  const removeParam = (id: string) => {
    setQueryParams(prev => prev.filter(p => p.id !== id));
  };

  const copyText = (text: string) => {
    if (!text || text.startsWith('⚠')) return;
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    addToast('success', 'Copied!', 'Text copied to clipboard.');
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="pdfm-page animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="pdfc-center-title" style={{ textAlign: 'left', margin: 0, fontSize: '1.75rem' }}>URL Encoder / Decoder</h1>
          <p className="pdfc-center-subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Encode and decode URL components, parse query strings, and edit parameters — works 100% offline.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'start' }}>
        {/* Left Panel - Encode/Decode */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Direction & Mode Controls */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-medium)', flex: 1 }}>
                <button
                  onClick={() => setDirection('encode')}
                  style={{
                    padding: '0.4rem', border: 'none', borderRadius: '4px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                    background: direction === 'encode' ? 'var(--bg-card)' : 'transparent',
                    color: direction === 'encode' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: direction === 'encode' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Encode
                </button>
                <button
                  onClick={() => setDirection('decode')}
                  style={{
                    padding: '0.4rem', border: 'none', borderRadius: '4px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                    background: direction === 'decode' ? 'var(--bg-card)' : 'transparent',
                    color: direction === 'decode' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: direction === 'decode' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Decode
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.3rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-medium)', flex: 1 }}>
                <button
                  onClick={() => setMode('component')}
                  style={{
                    padding: '0.4rem', border: 'none', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer',
                    background: mode === 'component' ? 'var(--bg-card)' : 'transparent',
                    color: mode === 'component' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: mode === 'component' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Component
                </button>
                <button
                  onClick={() => setMode('uri')}
                  style={{
                    padding: '0.4rem', border: 'none', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer',
                    background: mode === 'uri' ? 'var(--bg-card)' : 'transparent',
                    color: mode === 'uri' ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: mode === 'uri' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Full URI
                </button>
              </div>
            </div>

            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.12)', padding: '0.4rem 0.6rem', borderRadius: '5px', display: 'flex', gap: '0.3rem', alignItems: 'flex-start' }}>
              <Info size={12} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '1px' }} />
              <span>
                {mode === 'component'
                  ? 'encodeURIComponent: Encodes everything except A-Z a-z 0-9 - _ . ~ ! * \' ( )'
                  : 'encodeURI: Preserves URL-safe characters like : / ? # & ='}
              </span>
            </div>
          </div>

          {/* Input */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {direction === 'encode' ? '📝 Input Text' : '🔗 Encoded URL'}
              </span>
              <button onClick={() => setInputText('')} disabled={!inputText}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                <Trash2 size={12} /> Clear
              </button>
            </div>
            <textarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={direction === 'encode' ? 'Enter text or URL to encode...' : 'Paste percent-encoded string to decode...'}
              style={{
                minHeight: '140px', width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.82rem',
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', color: 'var(--text-primary)', resize: 'vertical', outline: 'none', lineHeight: 1.5,
              }}
            />
          </div>

          {/* Output */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {direction === 'encode' ? '🔗 Encoded Output' : '📝 Decoded Text'}
              </span>
              <button onClick={() => copyText(outputText)} disabled={!outputText || outputText.startsWith('⚠')}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                {isCopied ? <Check size={12} style={{ color: '#10B981' }} /> : <Copy size={12} />}
                {isCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <textarea
              value={outputText}
              readOnly
              placeholder="Result appears here..."
              style={{
                minHeight: '140px', width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.82rem',
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', color: outputText.startsWith('⚠') ? '#EF4444' : 'var(--text-primary)',
                resize: 'vertical', outline: 'none', lineHeight: 1.5,
              }}
            />
          </div>
        </div>

        {/* Right Panel - Query Params Editor */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Link size={16} style={{ color: '#E11D48' }} /> Query Parameters Editor
            </h3>

            {/* URL Input for parsing */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="Paste URL to parse (e.g. https://api.com?key=val&sort=asc)"
                onKeyDown={e => { if (e.key === 'Enter') parseUrlParams((e.target as HTMLInputElement).value); }}
                style={{
                  flex: 1, fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem',
                  padding: '0.5rem 0.6rem', border: '1px solid var(--border-subtle)', borderRadius: '6px',
                  background: 'var(--bg-hover)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
              <button
                onClick={e => {
                  const input = (e.currentTarget.previousElementSibling as HTMLInputElement);
                  if (input?.value) parseUrlParams(input.value);
                }}
                className="btn"
                style={{
                  padding: '0.5rem 0.8rem', fontSize: '0.78rem',
                  background: 'linear-gradient(135deg, #E11D48, #BE123C)', border: 'none', color: '#fff',
                }}
              >
                Parse
              </button>
            </div>

            {/* Params Grid */}
            {queryParams.length > 0 && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '280px', overflowY: 'auto' }}>
                {queryParams.map((param) => (
                  <div key={param.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.35rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={param.key}
                      onChange={e => handleParamChange(param.id, 'key', e.target.value)}
                      placeholder="Key"
                      style={{
                        fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem',
                        padding: '0.4rem 0.5rem', border: '1px solid var(--border-subtle)', borderRadius: '5px',
                        background: 'var(--bg-hover)', color: '#E11D48', outline: 'none', fontWeight: 600
                      }}
                    />
                    <input
                      type="text"
                      value={param.value}
                      onChange={e => handleParamChange(param.id, 'value', e.target.value)}
                      placeholder="Value"
                      style={{
                        fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem',
                        padding: '0.4rem 0.5rem', border: '1px solid var(--border-subtle)', borderRadius: '5px',
                        background: 'var(--bg-hover)', color: 'var(--text-primary)', outline: 'none',
                      }}
                    />
                    <button
                      onClick={() => removeParam(param.id)}
                      style={{ border: 'none', background: 'transparent', color: '#EF4444', cursor: 'pointer', padding: '0.2rem' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button onClick={addParam} className="btn btn-secondary" style={{ fontSize: '0.78rem', padding: '0.4rem 0.6rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Plus size={13} /> Add Parameter
            </button>

            {/* Built URL Result */}
            {(baseUrl || queryParams.length > 0) && (
              <div className="animate-fade-in" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>🔗 Built URL</span>
                  <button onClick={() => copyText(builtUrl)} disabled={!builtUrl}
                    style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <Copy size={11} /> Copy
                  </button>
                </div>
                <div style={{
                  fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem',
                  padding: '0.6rem', border: '1px solid var(--border-subtle)', borderRadius: '6px',
                  background: 'var(--bg-hover)', color: 'var(--text-primary)', wordBreak: 'break-all', lineHeight: 1.5,
                }}>
                  {builtUrl || <span style={{ color: 'var(--text-secondary)' }}>No URL built yet.</span>}
                </div>
              </div>
            )}
          </div>

          {/* Common Encodings Reference */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem' }}>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.5rem' }}>📖 Common Encodings</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem', fontSize: '0.72rem', fontFamily: 'monospace' }}>
              {[
                ['Space', '%20'],
                ['!', '%21'],
                ['#', '%23'],
                ['$', '%24'],
                ['&', '%26'],
                ['+', '%2B'],
                ['/', '%2F'],
                [':', '%3A'],
                ['=', '%3D'],
                ['?', '%3F'],
                ['@', '%40'],
                ['%', '%25'],
              ].map(([char, enc]) => (
                <div key={char} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.2rem 0.4rem', background: 'var(--bg-hover)', borderRadius: '4px' }}>
                  <code style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{char}</code>
                  <code style={{ color: '#E11D48' }}>{enc}</code>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <UrlEncoderFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
