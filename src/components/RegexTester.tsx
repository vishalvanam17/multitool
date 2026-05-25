import React, { useState, useMemo } from 'react';
import {
  ArrowLeft, Info, Copy, Check, Trash2, Sparkles
} from 'lucide-react';
import { RegexTesterFaq } from './RegexTesterFaq';

interface MatchInfo {
  fullMatch: string;
  index: number;
  groups: string[];
}

interface RegexTesterProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const RegexTester: React.FC<RegexTesterProps> = ({ addToast, onNavigateHome }) => {
  const [pattern, setPattern] = useState<string>('');
  const [testString, setTestString] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // Flags
  const [flagG, setFlagG] = useState<boolean>(true);
  const [flagI, setFlagI] = useState<boolean>(false);
  const [flagM, setFlagM] = useState<boolean>(false);
  const [flagS, setFlagS] = useState<boolean>(false);
  const [flagU, setFlagU] = useState<boolean>(false);

  const flagString = useMemo(() => {
    let f = '';
    if (flagG) f += 'g';
    if (flagI) f += 'i';
    if (flagM) f += 'm';
    if (flagS) f += 's';
    if (flagU) f += 'u';
    return f;
  }, [flagG, flagI, flagM, flagS, flagU]);

  // Compile regex and find matches
  const { regex, error, matches } = useMemo(() => {
    if (!pattern.trim()) return { regex: null, error: null, matches: [] as MatchInfo[] };

    try {
      const re = new RegExp(pattern, flagString);
      const found: MatchInfo[] = [];

      if (testString && flagG) {
        let m: RegExpExecArray | null;
        let safety = 0;
        while ((m = re.exec(testString)) !== null && safety < 5000) {
          found.push({
            fullMatch: m[0],
            index: m.index,
            groups: m.slice(1),
          });
          if (m[0].length === 0) re.lastIndex++;
          safety++;
        }
      } else if (testString) {
        const m = re.exec(testString);
        if (m) {
          found.push({
            fullMatch: m[0],
            index: m.index,
            groups: m.slice(1),
          });
        }
      }

      return { regex: re, error: null, matches: found };
    } catch (err: any) {
      return { regex: null, error: err.message || 'Invalid regex pattern', matches: [] as MatchInfo[] };
    }
  }, [pattern, flagString, testString]);

  // Build highlighted HTML for the test string
  const highlightedHtml = useMemo(() => {
    if (!testString || !regex || error || matches.length === 0) return null;

    const parts: { text: string; isMatch: boolean }[] = [];
    let lastEnd = 0;

    // Sort matches by index
    const sortedMatches = [...matches].sort((a, b) => a.index - b.index);

    for (const match of sortedMatches) {
      if (match.index > lastEnd) {
        parts.push({ text: testString.slice(lastEnd, match.index), isMatch: false });
      }
      parts.push({ text: match.fullMatch, isMatch: true });
      lastEnd = match.index + match.fullMatch.length;
    }
    if (lastEnd < testString.length) {
      parts.push({ text: testString.slice(lastEnd), isMatch: false });
    }

    return parts;
  }, [testString, regex, error, matches]);

  const loadExample = () => {
    setPattern('(\\d{4})-(\\d{2})-(\\d{2})');
    setTestString('Today is 2026-05-25, and the deadline was 2026-01-15. Next meeting: 2026-06-01.');
    setFlagG(true);
    addToast('info', 'Example Loaded', 'Date pattern regex loaded.');
  };

  const handleCopy = () => {
    if (!pattern) return;
    navigator.clipboard.writeText(`/${pattern}/${flagString}`);
    setIsCopied(true);
    addToast('success', 'Copied!', 'Regex pattern copied to clipboard.');
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="pdfm-page animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="pdfc-center-title" style={{ textAlign: 'left', margin: 0, fontSize: '1.75rem' }}>Regex Tester</h1>
          <p className="pdfc-center-subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Write and test regular expressions with live match highlighting and capture group extraction.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={loadExample}>
            <Sparkles size={14} /> Load Example
          </button>
          <button className="btn btn-secondary" onClick={handleCopy} disabled={!pattern}>
            {isCopied ? <Check size={14} style={{ color: '#10B981' }} /> : <Copy size={14} />}
            {isCopied ? 'Copied' : 'Copy Pattern'}
          </button>
        </div>
      </div>

      {/* Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '1rem', alignItems: 'start' }}>
        {/* Main Area */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Pattern Input */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              🧪 Regular Expression Pattern
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.1rem', color: '#E11D48', fontWeight: 700, fontFamily: 'monospace' }}>/</span>
              <input
                type="text"
                value={pattern}
                onChange={e => setPattern(e.target.value)}
                placeholder="Enter regex pattern..."
                style={{
                  flex: 1, fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.9rem',
                  padding: '0.6rem 0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '6px',
                  background: 'var(--bg-hover)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
              <span style={{ fontSize: '1.1rem', color: '#E11D48', fontWeight: 700, fontFamily: 'monospace' }}>/{flagString}</span>
            </div>
            {error && (
              <div style={{ display: 'flex', gap: '0.35rem', color: '#EF4444', fontSize: '0.78rem', fontWeight: 500 }}>
                ⚠ {error}
              </div>
            )}
          </div>

          {/* Test String Input */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                📄 Test String
              </label>
              <button
                onClick={() => { setTestString(''); }}
                disabled={!testString}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
              >
                <Trash2 size={12} /> Clear
              </button>
            </div>
            <textarea
              value={testString}
              onChange={e => setTestString(e.target.value)}
              placeholder="Enter test string to match against..."
              style={{
                minHeight: '120px', width: '100%', fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.82rem',
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', color: 'var(--text-primary)', resize: 'vertical', outline: 'none', lineHeight: 1.6,
              }}
            />
          </div>

          {/* Highlighted Preview */}
          {highlightedHtml && highlightedHtml.length > 0 && (
            <div className="animate-fade-in" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'block' }}>
                🎯 Match Highlights
              </label>
              <div style={{
                fontFamily: '"Fira Code", Courier, monospace', fontSize: '0.82rem', lineHeight: 1.7,
                padding: '0.75rem', border: '1px solid var(--border-subtle)', borderRadius: '8px',
                background: 'var(--bg-hover)', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
              }}>
                {highlightedHtml.map((part, idx) => (
                  part.isMatch ? (
                    <mark key={idx} style={{ background: 'rgba(225, 29, 72, 0.2)', color: '#E11D48', fontWeight: 700, padding: '1px 2px', borderRadius: '3px', border: '1px solid rgba(225, 29, 72, 0.3)' }}>
                      {part.text}
                    </mark>
                  ) : (
                    <span key={idx}>{part.text}</span>
                  )
                ))}
              </div>
            </div>
          )}

          {/* Matches Table */}
          {matches.length > 0 && (
            <div className="animate-fade-in" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.75rem', display: 'block' }}>
                📊 {matches.length} Match{matches.length !== 1 ? 'es' : ''} Found
              </label>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border-medium)' }}>
                      <th style={{ textAlign: 'left', padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>#</th>
                      <th style={{ textAlign: 'left', padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Match</th>
                      <th style={{ textAlign: 'left', padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Index</th>
                      {matches.some(m => m.groups.length > 0) && (
                        <th style={{ textAlign: 'left', padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Capture Groups</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((m, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)' }}>{idx + 1}</td>
                        <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'monospace', color: '#E11D48', fontWeight: 600 }}>{m.fullMatch}</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)' }}>{m.index}</td>
                        {matches.some(m2 => m2.groups.length > 0) && (
                          <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'monospace' }}>
                            {m.groups.length > 0
                              ? m.groups.map((g, gi) => (
                                  <span key={gi} style={{ display: 'inline-block', marginRight: '0.35rem', padding: '0.15rem 0.4rem', background: 'rgba(139, 92, 246, 0.1)', color: '#8B5CF6', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600, border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                                    ${gi + 1}: {g}
                                  </span>
                                ))
                              : <span style={{ color: 'var(--text-secondary)' }}>—</span>
                            }
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'sticky', top: '6rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            🚩 Regex Flags
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {[
              { key: 'g', label: 'Global', desc: 'Find all matches', value: flagG, setter: setFlagG },
              { key: 'i', label: 'Case-Insensitive', desc: 'Ignore letter case', value: flagI, setter: setFlagI },
              { key: 'm', label: 'Multiline', desc: '^ and $ match line starts/ends', value: flagM, setter: setFlagM },
              { key: 's', label: 'DotAll', desc: '. matches newlines too', value: flagS, setter: setFlagS },
              { key: 'u', label: 'Unicode', desc: 'Full Unicode support', value: flagU, setter: setFlagU },
            ].map((flag) => (
              <label key={flag.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={flag.value}
                  onChange={e => flag.setter(e.target.checked)}
                  style={{ width: '15px', height: '15px', accentColor: '#E11D48' }}
                />
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <code style={{ background: 'rgba(225, 29, 72, 0.08)', color: '#E11D48', padding: '0 4px', borderRadius: '3px', fontSize: '0.75rem' }}>{flag.key}</code>
                    {flag.label}
                  </div>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>{flag.desc}</span>
                </div>
              </label>
            ))}
          </div>

          {/* Quick Reference */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.5rem' }}>📖 Quick Reference</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.72rem', fontFamily: 'monospace' }}>
              {[
                ['.', 'Any character'],
                ['\\d', 'Digit [0-9]'],
                ['\\w', 'Word char [a-zA-Z0-9_]'],
                ['\\s', 'Whitespace'],
                ['[abc]', 'Character class'],
                ['(abc)', 'Capture group'],
                ['a|b', 'Alternation'],
                ['a{2,4}', 'Quantifier'],
                ['^', 'Start of string'],
                ['$', 'End of string'],
              ].map(([token, desc]) => (
                <div key={token} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <code style={{ color: '#E11D48', fontWeight: 600 }}>{token}</code>
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'inherit', textAlign: 'right' }}>{desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Info Banner */}
          <div style={{ marginTop: 'auto', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.55rem 0.7rem', borderRadius: '6px', fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.35rem', lineHeight: 1.4 }}>
            <Info size={13} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '2px' }} />
            <span>Uses JavaScript RegExp engine. All matching runs locally.</span>
          </div>
        </aside>
      </div>

      {/* FAQ */}
      <RegexTesterFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
