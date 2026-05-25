import React, { useState, useMemo } from 'react';
import {
  ArrowLeft, Info, Copy, Check, AlertCircle, Sparkles, Clock, Shield, Key, User, Terminal
} from 'lucide-react';
import { JwtDecoderFaq } from './JwtDecoderFaq';

interface JwtDecoderProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

interface DecodedJwt {
  header: Record<string, any>;
  payload: Record<string, any>;
  signature: string;
  isExpired: boolean;
  expiresAt: Date | null;
  issuedAt: Date | null;
}

// Base64URL decode helper
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  return atob(base64);
}

export const JwtDecoder: React.FC<JwtDecoderProps> = ({ addToast, onNavigateHome }) => {
  const [tokenInput, setTokenInput] = useState<string>('');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  // Decode the JWT
  const { decoded, error } = useMemo((): { decoded: DecodedJwt | null; error: string | null } => {
    const trimmed = tokenInput.trim();
    if (!trimmed) return { decoded: null, error: null };

    const parts = trimmed.split('.');
    if (parts.length !== 3) {
      return { decoded: null, error: 'Invalid JWT format. A JWT must have exactly 3 parts separated by dots (header.payload.signature).' };
    }

    try {
      const headerJson = base64UrlDecode(parts[0]);
      const payloadJson = base64UrlDecode(parts[1]);

      const header = JSON.parse(headerJson);
      const payload = JSON.parse(payloadJson);

      const isExpired = payload.exp ? (payload.exp * 1000) < Date.now() : false;
      const expiresAt = payload.exp ? new Date(payload.exp * 1000) : null;
      const issuedAt = payload.iat ? new Date(payload.iat * 1000) : null;

      return {
        decoded: {
          header,
          payload,
          signature: parts[2],
          isExpired,
          expiresAt,
          issuedAt,
        },
        error: null,
      };
    } catch (err: any) {
      return { decoded: null, error: `Could not decode JWT: ${err.message || 'malformed Base64 or JSON content.'}` };
    }
  }, [tokenInput]);

  const loadExample = () => {
    // Sample JWT with HS256 algorithm
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).replace(/=/g, '');
    const payload = btoa(JSON.stringify({
      sub: 'user_1234567890',
      name: 'Vishal Kumar',
      email: 'vishal@example.com',
      role: 'admin',
      iat: Math.floor(Date.now() / 1000) - 3600,
      exp: Math.floor(Date.now() / 1000) + 86400,
      iss: 'antigravity-tools.dev',
      aud: 'web-client'
    })).replace(/=/g, '');
    const sig = 'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    setTokenInput(`${header}.${payload}.${sig}`);
    addToast('info', 'Example Loaded', 'Sample JWT token loaded.');
  };

  const copySection = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    addToast('success', 'Copied!', `${section} copied to clipboard.`);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const formatJson = (obj: Record<string, any>) => JSON.stringify(obj, null, 2);

  // Known claim labels
  const claimLabels: Record<string, { label: string; icon: React.ReactNode }> = {
    sub: { label: 'Subject', icon: <User size={13} /> },
    iss: { label: 'Issuer', icon: <Shield size={13} /> },
    aud: { label: 'Audience', icon: <User size={13} /> },
    exp: { label: 'Expiration', icon: <Clock size={13} /> },
    iat: { label: 'Issued At', icon: <Clock size={13} /> },
    nbf: { label: 'Not Before', icon: <Clock size={13} /> },
    jti: { label: 'JWT ID', icon: <Key size={13} /> },
  };

  const isTimeClaim = (key: string) => ['exp', 'iat', 'nbf'].includes(key);

  // Colorize JWT parts in the input
  const colorizedParts = useMemo(() => {
    const trimmed = tokenInput.trim();
    if (!trimmed) return null;
    const parts = trimmed.split('.');
    if (parts.length !== 3) return null;
    return parts;
  }, [tokenInput]);

  return (
    <div className="pdfm-page animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="pdfc-center-title" style={{ textAlign: 'left', margin: 0, fontSize: '1.75rem' }}>JWT Decoder</h1>
          <p className="pdfc-center-subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Decode and inspect JSON Web Tokens — header, payload, and signature — without any server calls.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadExample}>
          <Sparkles size={14} /> Load Example
        </button>
      </div>

      {/* Token Input */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Terminal size={16} style={{ color: '#E11D48' }} /> Paste JWT Token
          </span>
          {decoded && !decoded.isExpired && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 600, color: '#10B981', background: 'rgba(16, 185, 129, 0.08)', padding: '0.2rem 0.6rem', borderRadius: '20px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <Check size={12} /> Valid Token
            </span>
          )}
          {decoded && decoded.isExpired && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 600, color: '#EF4444', background: 'rgba(239, 68, 68, 0.08)', padding: '0.2rem 0.6rem', borderRadius: '20px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
              <AlertCircle size={12} /> Expired
            </span>
          )}
        </div>

        {/* Colorized display */}
        {colorizedParts ? (
          <div style={{
            fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.8rem', lineHeight: 1.7,
            padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
            background: 'var(--bg-hover)', wordBreak: 'break-all', cursor: 'text', minHeight: '60px',
          }}>
            <span style={{ color: '#E11D48', fontWeight: 600 }}>{colorizedParts[0]}</span>
            <span style={{ color: 'var(--text-secondary)' }}>.</span>
            <span style={{ color: '#8B5CF6', fontWeight: 600 }}>{colorizedParts[1]}</span>
            <span style={{ color: 'var(--text-secondary)' }}>.</span>
            <span style={{ color: '#06B6D4', fontWeight: 600 }}>{colorizedParts[2]}</span>
          </div>
        ) : null}

        <textarea
          value={tokenInput}
          onChange={e => setTokenInput(e.target.value)}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0..."
          style={{
            marginTop: colorizedParts ? '0.5rem' : 0,
            width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.8rem',
            padding: '0.6rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
            background: 'var(--bg-hover)', color: 'var(--text-primary)', resize: 'vertical', outline: 'none',
            minHeight: '60px', lineHeight: 1.5,
          }}
        />

        {error && (
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '8px', color: '#EF4444', fontSize: '0.78rem', lineHeight: 1.4 }}>
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Decoded Sections */}
      {decoded && (
        <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', alignItems: 'start' }}>
          
          {/* Header Card */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', borderTop: '3px solid #E11D48' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#E11D48', margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Shield size={16} /> Header
              </h3>
              <button onClick={() => copySection(formatJson(decoded.header), 'Header')}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                {copiedSection === 'Header' ? <Check size={12} style={{ color: '#10B981' }} /> : <Copy size={12} />}
              </button>
            </div>

            <pre style={{
              fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem', lineHeight: 1.6,
              padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
              background: 'var(--bg-hover)', whiteSpace: 'pre-wrap', margin: 0, color: 'var(--text-primary)',
            }}>
              {formatJson(decoded.header)}
            </pre>

            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem' }}>
              {decoded.header.alg && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Algorithm:</span>
                  <span style={{ fontWeight: 700, color: '#E11D48', fontFamily: 'monospace' }}>{decoded.header.alg}</span>
                </div>
              )}
              {decoded.header.typ && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Type:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{decoded.header.typ}</span>
                </div>
              )}
            </div>
          </div>

          {/* Payload Card */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', borderTop: '3px solid #8B5CF6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#8B5CF6', margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Key size={16} /> Payload
              </h3>
              <button onClick={() => copySection(formatJson(decoded.payload), 'Payload')}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                {copiedSection === 'Payload' ? <Check size={12} style={{ color: '#10B981' }} /> : <Copy size={12} />}
              </button>
            </div>

            <pre style={{
              fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.78rem', lineHeight: 1.6,
              padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
              background: 'var(--bg-hover)', whiteSpace: 'pre-wrap', margin: 0, color: 'var(--text-primary)',
              maxHeight: '200px', overflowY: 'auto',
            }}>
              {formatJson(decoded.payload)}
            </pre>

            {/* Claims breakdown */}
            <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.78rem' }}>
              {Object.entries(decoded.payload).map(([key, value]) => {
                const claimInfo = claimLabels[key];
                const displayValue = isTimeClaim(key) && typeof value === 'number'
                  ? new Date(value * 1000).toLocaleString()
                  : typeof value === 'object' ? JSON.stringify(value) : String(value);

                return (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', padding: '0.25rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: '0.72rem' }}>
                      {claimInfo?.icon}
                      {claimInfo ? `${claimInfo.label} (${key})` : key}
                    </span>
                    <span style={{ fontWeight: 600, color: key === 'exp' && decoded.isExpired ? '#EF4444' : 'var(--text-primary)', fontSize: '0.72rem', textAlign: 'right', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      title={displayValue}
                    >
                      {displayValue}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Signature Card */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', borderTop: '3px solid #06B6D4' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#06B6D4', margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Shield size={16} /> Signature
              </h3>
              <button onClick={() => copySection(decoded.signature, 'Signature')}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                {copiedSection === 'Signature' ? <Check size={12} style={{ color: '#10B981' }} /> : <Copy size={12} />}
              </button>
            </div>

            <div style={{
              fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.75rem', lineHeight: 1.6,
              padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
              background: 'var(--bg-hover)', wordBreak: 'break-all', color: '#06B6D4',
            }}>
              {decoded.signature}
            </div>

            {/* Expiration Status */}
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {decoded.expiresAt && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', borderRadius: '8px',
                  background: decoded.isExpired ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.06)',
                  border: `1px solid ${decoded.isExpired ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)'}`,
                }}>
                  <Clock size={16} style={{ color: decoded.isExpired ? '#EF4444' : '#10B981' }} />
                  <div style={{ fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 600, color: decoded.isExpired ? '#EF4444' : '#10B981' }}>
                      {decoded.isExpired ? 'Token Expired' : 'Token Active'}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.72rem' }}>
                      {decoded.isExpired ? 'Expired' : 'Expires'}: {decoded.expiresAt.toLocaleString()}
                    </div>
                  </div>
                </div>
              )}

              {decoded.issuedAt && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', padding: '0 0.25rem' }}>
                  <span>Issued:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{decoded.issuedAt.toLocaleString()}</span>
                </div>
              )}

              {decoded.header.alg && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', padding: '0 0.25rem' }}>
                  <span>Algorithm:</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>{decoded.header.alg}</span>
                </div>
              )}
            </div>

            {/* Info Banner */}
            <div style={{ marginTop: '0.75rem', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.5rem 0.6rem', borderRadius: '6px', fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.3rem', lineHeight: 1.4 }}>
              <Info size={12} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '2px' }} />
              <span>Signature verification requires the server's secret key, which is not available client-side.</span>
            </div>
          </div>
        </div>
      )}

      {/* FAQ */}
      <JwtDecoderFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
