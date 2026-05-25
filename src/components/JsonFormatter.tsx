import React, { useState, useRef, useEffect } from 'react';
import {
  Upload, Download, ArrowLeft, Info, AlertCircle, Copy, Check, Sparkles, Trash2, Code, Braces
} from 'lucide-react';
import { JsonFormatterFaq } from './JsonFormatterFaq';

interface JsonFormatterProps {
  addToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
  onNavigateHome: () => void;
}

export const JsonFormatter: React.FC<JsonFormatterProps> = ({ addToast, onNavigateHome }) => {
  const [inputText, setInputText] = useState<string>('');
  const [formattedHtml, setFormattedHtml] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [errorDetails, setErrorDetails] = useState<{ message: string; line?: number; col?: number } | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // Settings
  const [indentSize, setIndentSize] = useState<'2' | '4' | 'tab'>('2');
  const [sortKeys, setSortKeys] = useState<boolean>(false);
  const [minify, setMinify] = useState<boolean>(false);
  const [jsonlMode, setJsonlMode] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Example JSON to load
  const loadExample = () => {
    const example = {
      name: "Antigravity Dev Platform",
      version: "3.2.0",
      active: true,
      technologies: ["React", "TypeScript", "Vite", "Web Audio API", "Web Assembly"],
      config: {
        server: "localhost",
        port: 5173,
        enableOfflineMode: true,
        features: {
          audioCompression: "MediaRecorder",
          pdfSigning: "Forge/SubtleCrypto",
          jwtVerification: "HS256"
        }
      },
      metadata: null
    };
    setInputText(JSON.stringify(example, null, 2));
    addToast('info', 'Example Loaded', 'Sample JSON loaded into workspace.');
  };

  // Helper: Sort object keys recursively
  const sortObjectKeys = (obj: any): any => {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(sortObjectKeys);
    }
    return Object.keys(obj)
      .sort()
      .reduce((sorted: any, key) => {
        sorted[key] = sortObjectKeys(obj[key]);
        return sorted;
      }, {});
  };

  // Escapes HTML tags
  const escapeHtml = (text: string): string => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  // Simple token regex syntax highlighting
  const syntaxHighlight = (jsonStr: string): string => {
    const escaped = escapeHtml(jsonStr);
    return escaped.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = 'json-number';
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = 'json-key';
          } else {
            cls = 'json-string';
          }
        } else if (/true|false/.test(match)) {
          cls = 'json-boolean';
        } else if (/null/.test(match)) {
          cls = 'json-null';
        }
        
        if (cls === 'json-key') {
          const keyText = match.slice(0, -1);
          return `<span class="${cls}">${keyText}</span>:`;
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  };

  // Process & Format JSON
  useEffect(() => {
    if (!inputText.trim()) {
      setFormattedHtml('');
      setErrorDetails(null);
      return;
    }

    try {
      let parsedData: any;
      
      if (jsonlMode) {
        // Parse JSON Lines
        const lines = inputText.split('\n');
        parsedData = lines
          .map((line, idx) => {
            const trimmed = line.trim();
            if (!trimmed) return null;
            try {
              return JSON.parse(trimmed);
            } catch (err: any) {
              throw new Error(`Line ${idx + 1}: ${err.message}`);
            }
          })
          .filter(x => x !== null);
      } else {
        // Standard JSON
        parsedData = JSON.parse(inputText);
      }

      setErrorDetails(null);

      // Perform Sort if toggled
      if (sortKeys) {
        parsedData = sortObjectKeys(parsedData);
      }

      // Format based on Indent and Minify settings
      let outputStr = '';
      if (minify) {
        if (jsonlMode && Array.isArray(parsedData)) {
          outputStr = parsedData.map(item => JSON.stringify(item)).join('\n');
        } else {
          outputStr = JSON.stringify(parsedData);
        }
      } else {
        const space = indentSize === 'tab' ? '\t' : parseInt(indentSize);
        if (jsonlMode && Array.isArray(parsedData)) {
          outputStr = parsedData.map(item => JSON.stringify(item, null, space)).join('\n');
        } else {
          outputStr = JSON.stringify(parsedData, null, space);
        }
      }

      // Syntax highlight the output string
      const highlighted = syntaxHighlight(outputStr);
      setFormattedHtml(highlighted);

    } catch (err: any) {
      // Find line number from standard JSON parsing error
      let line: number | undefined;
      let col: number | undefined;
      const errMsg = err.message || 'Invalid JSON syntax';

      // Look for line and column hints
      const lineMatch = errMsg.match(/line (\d+)/i) || errMsg.match(/at line (\d+)/i);
      const colMatch = errMsg.match(/column (\d+)/i) || errMsg.match(/at position (\d+)/i);

      if (lineMatch) line = parseInt(lineMatch[1]);
      if (colMatch) col = parseInt(colMatch[1]);

      // Fallback parser coordinates calculation
      if (!line && !jsonlMode) {
        const positionMatch = errMsg.match(/at position (\d+)/i);
        if (positionMatch) {
          const pos = parseInt(positionMatch[1]);
          const linesBefore = inputText.slice(0, pos).split('\n');
          line = linesBefore.length;
          col = linesBefore[linesBefore.length - 1].length + 1;
        }
      }

      setErrorDetails({
        message: errMsg,
        line,
        col
      });
      setFormattedHtml('');
    }
  }, [inputText, indentSize, sortKeys, minify, jsonlMode]);

  // Handle file uploads
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setInputText(text);
      addToast('success', 'File Loaded', `Successfully loaded "${file.name}"`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Copy to clipboard
  const handleCopy = () => {
    if (!formattedHtml) return;
    
    // We want to copy the raw text, not the HTML spans
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<body>${formattedHtml}</body>`, 'text/html');
    const plainText = doc.body.textContent || '';
    
    navigator.clipboard.writeText(plainText);
    setIsCopied(true);
    addToast('success', 'Copied!', 'JSON copied to clipboard.');
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Download formatted JSON file
  const handleDownload = () => {
    if (!formattedHtml) return;

    const parser = new DOMParser();
    const doc = parser.parseFromString(`<body>${formattedHtml}</body>`, 'text/html');
    const plainText = doc.body.textContent || '';

    const blob = new Blob([plainText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = jsonlMode ? 'formatted_data.jsonl' : 'formatted_data.json';
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Downloaded!', 'JSON file downloaded successfully.');
  };

  // Clear inputs
  const handleClear = () => {
    setInputText('');
    setFormattedHtml('');
    setErrorDetails(null);
    addToast('info', 'Workspace Cleared', 'Text inputs reset.');
  };

  // Search filter highlighted output
  const getSearchedHtml = () => {
    if (!searchQuery.trim() || !formattedHtml) return formattedHtml;

    // Escaping search query
    const escapedQuery = escapeHtml(searchQuery).replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');

    // Highlight text segments that are NOT inside HTML tags
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = formattedHtml;

    const traverse = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        if (text.match(regex)) {
          const span = document.createElement('span');
          span.innerHTML = text.replace(regex, '<mark class="json-search-match">$1</mark>');
          node.parentNode?.replaceChild(span, node);
        }
      } else {
        Array.from(node.childNodes).forEach(traverse);
      }
    };

    traverse(tempDiv);
    return tempDiv.innerHTML;
  };

  return (
    <div className="pdfm-page animate-fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.jsonl,.txt"
        style={{ display: 'none' }}
        onChange={handleFileUpload}
      />

      {/* Header Panel */}
      <div className="pdfc-center-title-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="pdfc-center-title" style={{ textAlign: 'left', margin: 0, fontSize: '1.75rem' }}>JSON Formatter & Validator</h1>
          <p className="pdfc-center-subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Format, validate, beautify, and minify your JSON data instantly. Works 100% offline.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={loadExample}>
            Load Sample
          </button>
          <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            <Upload size={14} /> Upload File
          </button>
        </div>
      </div>

      {/* Active Workspace */}
      <div className="pdfm-workspace animate-fade-in" style={{ gridTemplateColumns: '1fr 1fr 280px', display: 'grid', gap: '1rem', alignItems: 'stretch' }}>
        
        {/* Input Column (Left) */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', height: '540px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Code size={16} style={{ color: '#E11D48' }} /> Raw Input JSON
            </span>
            <button
              onClick={handleClear}
              disabled={!inputText}
              style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
            >
              <Trash2 size={13} /> Clear
            </button>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder='Paste JSON or JSON Lines here...'
            style={{
              flex: 1,
              width: '100%',
              fontFamily: '"Fira Code", Courier, monospace',
              fontSize: '0.82rem',
              padding: '0.75rem',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              background: 'var(--bg-hover)',
              color: 'var(--text-primary)',
              resize: 'none',
              outline: 'none',
              lineHeight: 1.5
            }}
          />

          {errorDetails && (
            <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '8px', color: '#EF4444', fontSize: '0.78rem', lineHeight: 1.4 }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ fontWeight: 600 }}>Syntax Error:</strong> {errorDetails.message}
                {errorDetails.line && (
                  <span style={{ marginLeft: '0.5rem', opacity: 0.85 }}>
                    (Line {errorDetails.line}{errorDetails.col ? `, Col ${errorDetails.col}` : ''})
                  </span>
                )}
              </div>
            </div>
          )}

          {!errorDetails && inputText.trim() && (
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', color: '#10B981', fontSize: '0.78rem', fontWeight: 600 }}>
              <Check size={14} /> Valid JSON structure
            </div>
          )}
        </div>

        {/* Output Column (Middle) */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', height: '540px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Braces size={16} style={{ color: '#E11D48' }} /> Formatted JSON
            </span>
            
            {/* Search filter input */}
            {formattedHtml && (
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search keys/values..."
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.5rem',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  background: 'var(--bg-hover)',
                  color: 'var(--text-primary)',
                  outline: 'none',
                  width: '140px'
                }}
              />
            )}
          </div>

          <div
            style={{
              flex: 1,
              width: '100%',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              background: 'var(--bg-hover)',
              overflow: 'auto',
              padding: '0.75rem'
            }}
          >
            {formattedHtml ? (
              <pre
                className="json-pre"
                dangerouslySetInnerHTML={{ __html: getSearchedHtml() }}
                style={{
                  margin: 0,
                  fontFamily: '"Fira Code", Courier, monospace',
                  fontSize: '0.82rem',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              />
            ) : (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem', gap: '0.5rem' }}>
                <Braces size={32} style={{ opacity: 0.3 }} />
                <span>Formatted code will appear here.</span>
              </div>
            )}
          </div>

          {/* Bottom Action bar */}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button
              onClick={handleCopy}
              disabled={!formattedHtml}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.8rem', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              {isCopied ? <Check size={13} style={{ color: '#10B981' }} /> : <Copy size={13} />}
              {isCopied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={handleDownload}
              disabled={!formattedHtml}
              className="btn"
              style={{
                padding: '0.45rem 0.8rem',
                fontSize: '0.78rem',
                background: 'linear-gradient(135deg, #E11D48, #BE123C)',
                border: 'none',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <Download size={13} /> Download
            </button>
          </div>
        </div>

        {/* Sidebar Configuration (Right) */}
        <aside style={{ background: 'var(--bg-card)', border: '1px solid var(--border-medium)', borderRadius: '12px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', height: '540px' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={16} style={{ color: '#E11D48' }} /> Formatting Setup
          </h2>

          {/* Indent Sizes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>Tab Spacing:</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.35rem', background: 'var(--bg-hover)', padding: '0.2rem', borderRadius: '6px', border: '1px solid var(--border-medium)' }}>
              {(['2', '4', 'tab'] as const).map((opt) => (
                <button
                  key={opt}
                  onClick={() => setIndentSize(opt)}
                  disabled={minify}
                  style={{
                    padding: '0.35rem 0',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: indentSize === opt && !minify ? 'var(--bg-card)' : 'transparent',
                    color: indentSize === opt && !minify ? '#E11D48' : 'var(--text-secondary)',
                    boxShadow: indentSize === opt && !minify ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  {opt === 'tab' ? 'Tab' : `${opt} Spaces`}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
            
            {/* Minify Toggle */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={minify}
                onChange={(e) => setMinify(e.target.checked)}
                style={{ width: '15px', height: '15px', accentColor: '#E11D48' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Minify JSON</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>Compresses JSON stripping all whitespaces</span>
              </div>
            </label>

            {/* Sort Keys Toggle */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(e) => setSortKeys(e.target.checked)}
                style={{ width: '15px', height: '15px', accentColor: '#E11D48' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Sort Keys Alphabetically</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>Sorts object properties recursively</span>
              </div>
            </label>

            {/* JSONL Mode Toggle */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={jsonlMode}
                onChange={(e) => setJsonlMode(e.target.checked)}
                style={{ width: '15px', height: '15px', accentColor: '#E11D48' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>Parse JSON Lines (JSONL)</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>Evaluates each line as separate JSON</span>
              </div>
            </label>
          </div>

          {/* Info Banner */}
          <div style={{ marginTop: 'auto', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.74rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.35rem', lineHeight: 1.4 }}>
            <Info size={14} style={{ color: '#3B82F6', flexShrink: 0, marginTop: '2px' }} />
            <span>
              Validation runs instantly inside browser sandbox. Data remains secure.
            </span>
          </div>
        </aside>

      </div>

      {/* FAQ */}
      <JsonFormatterFaq />

      {/* Back button */}
      <div className="tool-back-row">
        <button className="tool-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={16} /> Back to All Tools
        </button>
      </div>
    </div>
  );
};
