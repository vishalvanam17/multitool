import React, { useState, useEffect, useCallback } from 'react';
import {
  Key, Lock, Shield, Zap, RefreshCw, Copy, Check,
  Eye, EyeOff, ArrowLeft, Sliders,
} from 'lucide-react';
import { PasswordGeneratorIllustration } from './ToolIllustration';
import { PasswordGeneratorFaq } from './PasswordGeneratorFaq';

interface PasswordGeneratorProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

const CHARS_UPPER   = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CHARS_LOWER   = 'abcdefghijklmnopqrstuvwxyz';
const CHARS_NUMBERS = '0123456789';
const CHARS_SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?/~';
const CHARS_SIMILAR = 'iIlL1oO0';

function buildCharset(
  useUpper: boolean, useLower: boolean,
  useNumbers: boolean, useSymbols: boolean,
  excludeSimilar: boolean,
): string {
  let s = '';
  if (useUpper)   s += CHARS_UPPER;
  if (useLower)   s += CHARS_LOWER;
  if (useNumbers) s += CHARS_NUMBERS;
  if (useSymbols) s += CHARS_SYMBOLS;
  if (excludeSimilar) s = s.split('').filter(c => !CHARS_SIMILAR.includes(c)).join('');
  return s;
}

function makePassword(length: number, charset: string): string {
  if (!charset) return '';
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, n => charset[n % charset.length]).join('');
}

interface Strength { score: number; label: string; color: string; pct: number }

function getStrength(pwd: string): Strength {
  if (!pwd) return { score: 0, label: 'None', color: '#9CA3AF', pct: 0 };
  let score = 0;
  if (pwd.length >= 8)  score++;
  if (pwd.length >= 12) score++;
  if (pwd.length >= 16) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  const labels = ['Very Weak', 'Weak', 'Weak', 'Fair', 'Strong', 'Strong', 'Very Strong'];
  const colors = ['#EF4444', '#F97316', '#F97316', '#F59E0B', '#22C55E', '#22C55E', '#10B981'];
  const pcts   = [8, 16, 30, 50, 68, 84, 100];
  return { score, label: labels[score], color: colors[score], pct: pcts[score] };
}

export const PasswordGenerator: React.FC<PasswordGeneratorProps> = ({ addToast, onNavigateHome }) => {
  const [length,         setLength]         = useState(16);
  const [useUpper,       setUseUpper]       = useState(true);
  const [useLower,       setUseLower]       = useState(true);
  const [useNumbers,     setUseNumbers]     = useState(true);
  const [useSymbols,     setUseSymbols]     = useState(false);
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [quantity,       setQuantity]       = useState(1);
  const [passwords,      setPasswords]      = useState<string[]>([]);
  const [copied,         setCopied]         = useState<string | null>(null);
  const [visible,        setVisible]        = useState(true);
  const [seed,           setSeed]           = useState(0);

  const regenerate = useCallback(() => setSeed(s => s + 1), []);

  useEffect(() => {
    const charset = buildCharset(useUpper, useLower, useNumbers, useSymbols, excludeSimilar);
    if (!charset) { setPasswords([]); return; }
    setPasswords(Array.from({ length: quantity }, () => makePassword(length, charset)));
  }, [length, useUpper, useLower, useNumbers, useSymbols, excludeSimilar, quantity, seed]);

  const handleCopy = async (pwd: string) => {
    try {
      await navigator.clipboard.writeText(pwd);
      setCopied(pwd);
      addToast('success', 'Copied!', 'Password copied to clipboard.');
      setTimeout(() => setCopied(null), 2000);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(passwords.join('\n'));
      addToast('success', 'Copied!', `${passwords.length} passwords copied to clipboard.`);
    } catch {
      addToast('error', 'Copy Failed', 'Could not access clipboard.');
    }
  };

  const atLeastOne = useUpper || useLower || useNumbers || useSymbols;

  const CHAR_SETS = [
    { key: 'upper',   label: 'Uppercase', sub: 'A – Z', val: useUpper,   set: setUseUpper },
    { key: 'lower',   label: 'Lowercase', sub: 'a – z', val: useLower,   set: setUseLower },
    { key: 'numbers', label: 'Numbers',   sub: '0 – 9', val: useNumbers, set: setUseNumbers },
    { key: 'symbols', label: 'Symbols',   sub: '!@#$%', val: useSymbols, set: setUseSymbols },
  ] as const;

  return (
    <div className="animate-fade-in pwd-page">

      {/* ── Split hero ───────────────────────────────────────────── */}
      <div className="tool-split-hero">
        <div className="tool-hero-left">
          <span className="tool-hero-eyebrow pwd-eyebrow">
            <Key size={12} /> Password Generator
          </span>
          <h1 className="tool-hero-h1">
            Generate Strong<br />
            <span className="pwd-gradient-text">Passwords Instantly.</span>
          </h1>
          <p className="tool-hero-p">
            Create cryptographically secure passwords with custom length, character sets, and real-time strength scoring — 100% offline, never sent to any server.
          </p>
          <div className="tool-chip-row">
            <span className="tool-chip chip-violet"><Lock size={11} /> Crypto Secure</span>
            <span className="tool-chip chip-teal"><Shield size={11} /> 100% Offline</span>
            <span className="tool-chip chip-amber"><Zap size={11} /> Instant</span>
            <span className="tool-chip chip-slate"><Sliders size={11} /> Customizable</span>
          </div>
        </div>

        <div className="tool-hero-right">
          <PasswordGeneratorIllustration />
          <div className="tool-mini-cards">
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-violet"><Lock size={16} /></div>
              <div>
                <div className="tool-mini-title">Cryptographically Secure</div>
                <div className="tool-mini-desc">Uses Web Crypto API — far stronger than Math.random().</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-teal"><Shield size={16} /></div>
              <div>
                <div className="tool-mini-title">100% Offline</div>
                <div className="tool-mini-desc">Passwords never leave your device — zero server contact.</div>
              </div>
            </div>
            <div className="tool-mini-card">
              <div className="tool-mini-icon icon-amber"><Sliders size={16} /></div>
              <div>
                <div className="tool-mini-title">Fully Customizable</div>
                <div className="tool-mini-desc">Length 4–128, mixed charset, exclude similar chars, bulk generate.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main grid ────────────────────────────────────────────── */}
      <div className="pwd-main-grid">

        {/* Left: Settings */}
        <div className="pwd-settings-col">
          <div className="pwd-settings-card">

            {/* Length */}
            <div className="pwd-section">
              <div className="pwd-section-header">
                <span className="pwd-section-title">Password Length</span>
                <span className="pwd-length-badge">{length}</span>
              </div>
              <input
                type="range"
                min={4} max={128} step={1}
                value={length}
                onChange={e => setLength(Number(e.target.value))}
                className="pwd-slider"
                style={{ '--pwd-fill': `${((length - 4) / 124) * 100}%` } as React.CSSProperties}
              />
              <div className="pwd-slider-marks">
                {[4, 16, 32, 64, 96, 128].map(v => (
                  <button key={v} className={`pwd-mark ${length === v ? 'active' : ''}`} onClick={() => setLength(v)}>{v}</button>
                ))}
              </div>
            </div>

            {/* Character sets */}
            <div className="pwd-section">
              <span className="pwd-section-title">Character Sets</span>
              <div className="pwd-char-grid">
                {CHAR_SETS.map(({ key, label, sub, val, set }) => (
                  <button
                    key={key}
                    className={`pwd-char-btn ${val ? 'active' : ''}`}
                    onClick={() => {
                      const newVal = !val;
                      const othersOn = CHAR_SETS.filter(c => c.key !== key).some(c => c.val);
                      if (!newVal && !othersOn) return;
                      set(newVal);
                    }}
                  >
                    <div className={`pwd-char-check ${val ? 'on' : ''}`}>
                      {val && <Check size={9} />}
                    </div>
                    <div className="pwd-char-info">
                      <span className="pwd-char-label">{label}</span>
                      <span className="pwd-char-sub">{sub}</span>
                    </div>
                  </button>
                ))}
              </div>
              {!atLeastOne && (
                <p className="pwd-warning">Enable at least one character set.</p>
              )}
            </div>

            {/* Advanced */}
            <div className="pwd-section">
              <span className="pwd-section-title">Advanced Options</span>
              <label className="pwd-option-row">
                <input
                  type="checkbox"
                  checked={excludeSimilar}
                  onChange={e => setExcludeSimilar(e.target.checked)}
                  className="pwd-checkbox-input"
                />
                <div className="pwd-option-text">
                  <span className="pwd-option-label">Exclude similar characters</span>
                  <span className="pwd-option-sub">Removes i, I, l, L, 1, o, O, 0 — useful for typing manually</span>
                </div>
              </label>
            </div>

            {/* Quantity */}
            <div className="pwd-section">
              <span className="pwd-section-title">How many passwords?</span>
              <div className="pwd-qty-row">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                  <button
                    key={n}
                    className={`pwd-qty-btn ${quantity === n ? 'active' : ''}`}
                    onClick={() => setQuantity(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Right: Output (sticky) */}
        <div className="pwd-output-sidebar">
          <div className="pwd-output-card">

            <div className="pwd-output-header">
              <span className="pwd-output-label">
                {quantity === 1 ? 'Generated Password' : `${quantity} Passwords`}
              </span>
              <button className="pwd-regen-btn" onClick={regenerate} title="Generate new passwords">
                <RefreshCw size={13} /> Regenerate
              </button>
            </div>

            <div className="pwd-list">
              {passwords.length === 0 ? (
                <div className="pwd-empty">Enable a character set to generate passwords.</div>
              ) : passwords.map((pwd, i) => {
                const str = getStrength(pwd);
                return (
                  <div key={i} className="pwd-item">
                    <div className="pwd-item-row">
                      <span className={`pwd-text ${visible ? '' : 'pwd-blurred'}`}>{pwd}</span>
                      <button
                        className="pwd-copy-btn"
                        onClick={() => handleCopy(pwd)}
                        title="Copy password"
                      >
                        {copied === pwd ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </div>
                    <div className="pwd-strength-row">
                      <div className="pwd-bar-track">
                        <div
                          className="pwd-bar-fill"
                          style={{ width: `${str.pct}%`, background: str.color }}
                        />
                      </div>
                      <span className="pwd-strength-label" style={{ color: str.color }}>
                        {str.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pwd-output-footer">
              <button className="pwd-visibility-btn" onClick={() => setVisible(v => !v)}>
                {visible ? <EyeOff size={13} /> : <Eye size={13} />}
                {visible ? 'Hide' : 'Show'}
              </button>
              {quantity > 1 && passwords.length > 0 && (
                <button className="pwd-copy-all-btn" onClick={handleCopyAll}>
                  <Copy size={13} /> Copy All
                </button>
              )}
            </div>

          </div>

          <button
            className="btn btn-ghost"
            onClick={onNavigateHome}
            style={{ width: '100%', gap: '0.5rem', justifyContent: 'center' }}
          >
            <ArrowLeft size={15} /> Back to Home
          </button>
        </div>

      </div>

      <PasswordGeneratorFaq />
    </div>
  );
};
