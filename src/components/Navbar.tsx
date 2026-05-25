import React, { useState, useRef, useEffect } from 'react';
import {
  Feather, Home, Image, Maximize, Scissors, QrCode, Sliders,
  Code2, ShieldX, Smile, FileText, Video, ChevronDown, Lock,
  Crop, ImagePlus, PenLine, Wand2, Palette, Grid3x3,
  Combine, SplitSquareHorizontal, FileCode2, Layers, Key, Barcode, MonitorSmartphone,
  Mic, AudioLines, FileAudio, Music,
  Terminal, Braces, Binary, RegexIcon, Link, Captions, Menu, X
} from 'lucide-react';

type PageType = 'home' | 'compressor' | 'upscaler' | 'bg-remover' | 'qr-code' | 'converter' | 'svg-optimizer' | 'exif-stripper' | 'meme-maker' | 'image-resizer' | 'gif-maker' | 'watermark-adder' | 'ai-denoiser' | 'palette-extractor' | 'collage-maker' | 'password-gen' | 'color-palette-gen' | 'barcode-gen' | 'favicon-gen' | 'pdf-compressor' | 'pdf-merge' | 'pdf-split' | 'pdf-to-word' | 'pdf-to-jpg' | 'images-to-pdf' | 'esign-pdf' | 'video-to-gif' | 'video-compressor' | 'video-trimmer' | 'video-to-mp3' | 'video-subtitles' | 'audio-compressor' | 'audio-converter' | 'audio-trimmer' | 'noise-remover' | 'json-formatter' | 'base64' | 'regex-tester' | 'url-encoder' | 'jwt-decoder';

interface NavbarProps {
  currentPage: PageType;
  onNavigate: (page: PageType) => void;
}

interface ToolEntry {
  id: PageType | null;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  badge?: string;
}

interface Category {
  label: string;
  icon: React.ReactNode;
  tools: ToolEntry[];
  pages: PageType[];
}

const CATEGORIES: Category[] = [
  {
    label: 'Image',
    icon: <Image size={15} />,
    pages: ['compressor', 'upscaler', 'bg-remover', 'converter', 'svg-optimizer', 'image-resizer', 'gif-maker', 'watermark-adder', 'ai-denoiser', 'palette-extractor', 'collage-maker'],
    tools: [
      { id: 'compressor',     label: 'Image Compressor',      icon: <Image size={15} />,    active: true },
      { id: 'upscaler',       label: 'Image Upscaler',         icon: <Maximize size={15} />, active: true },
      { id: 'bg-remover',     label: 'AI Background Remover',  icon: <Scissors size={15} />, active: true },
      { id: 'converter',      label: 'Batch Image Converter',  icon: <Sliders size={15} />,  active: true },
      { id: 'svg-optimizer',  label: 'SVG Vector Optimizer',   icon: <Code2 size={15} />,    active: true },
      { id: 'image-resizer',  label: 'Image Resizer & Crop',   icon: <Crop size={15} />,     active: true },
      { id: 'gif-maker',      label: 'GIF Maker',              icon: <ImagePlus size={15} />, active: true },
      { id: 'watermark-adder', label: 'Watermark Adder', icon: <PenLine size={15} />, active: true },
      { id: 'ai-denoiser', label: 'AI Photo Denoiser', icon: <Wand2 size={15} />,    active: true },
      { id: 'palette-extractor', label: 'Color Palette Extractor', icon: <Palette size={15} />, active: true },
      { id: 'collage-maker', label: 'Photo Collage Maker', icon: <Grid3x3 size={15} />, active: true },
    ]
  },
  {
    label: 'PDF',
    icon: <FileText size={15} />,
    pages: ['pdf-compressor', 'pdf-merge', 'pdf-split', 'pdf-to-word', 'pdf-to-jpg', 'images-to-pdf', 'esign-pdf'],
    tools: [
      { id: 'pdf-compressor', label: 'PDF Compressor', icon: <FileText size={15} />, active: true, badge: 'New' },
      { id: 'pdf-merge',      label: 'Merge PDFs',     icon: <Combine size={15} />,  active: true, badge: 'New' },
      { id: 'pdf-split',      label: 'Split & Extract Pages', icon: <SplitSquareHorizontal size={15} />, active: true, badge: 'New' },
      { id: 'pdf-to-word',    label: 'PDF to Word',            icon: <FileCode2 size={15} />,            active: true, badge: 'New' },
      { id: 'pdf-to-jpg',     label: 'PDF to JPG',             icon: <Image size={15} />,                active: true, badge: 'New' },
      { id: 'images-to-pdf', label: 'Images to PDF', icon: <Layers size={15} />, active: true, badge: 'New' },
      { id: 'esign-pdf', label: 'E-Sign PDF', icon: <PenLine size={15} />, active: true, badge: 'New' },
    ]
  },
  {
    label: 'Video',
    icon: <Video size={15} />,
    pages: ['video-to-gif', 'video-compressor', 'video-trimmer', 'video-to-mp3', 'video-subtitles'],
    tools: [
      { id: 'video-to-gif',   label: 'Video to GIF',           icon: <Video size={15} />,    active: true, badge: 'New' },
      { id: 'video-compressor', label: 'Video Compressor',     icon: <Sliders size={15} />,  active: true, badge: 'New' },
      { id: 'video-trimmer',  label: 'Video Trimmer & Cutter', icon: <Scissors size={15} />, active: true, badge: 'New' },
      { id: 'video-to-mp3',   label: 'Extract Audio (MP3)',    icon: <Mic size={15} />,      active: true, badge: 'New' },
      { id: 'video-subtitles', label: 'Add Subtitles to Video', icon: <Captions size={15} />, active: true, badge: 'New' },
    ]
  },
  {
    label: 'Audio',
    icon: <Music size={15} />,
    pages: ['audio-compressor', 'audio-converter', 'audio-trimmer', 'noise-remover'],
    tools: [
      { id: 'audio-compressor', label: 'Audio Compressor',    icon: <AudioLines size={15} />, active: true, badge: 'New' },
      { id: 'audio-converter',  label: 'Audio Converter',     icon: <FileAudio size={15} />,  active: true, badge: 'New' },
      { id: 'audio-trimmer',    label: 'Audio Trimmer & Cutter', icon: <Scissors size={15} />,   active: true, badge: 'New' },
      { id: 'noise-remover',    label: 'Podcast Noise Remover',  icon: <Mic size={15} />,        active: true, badge: 'New' },
    ]
  },
  {
    label: 'Utility',
    icon: <QrCode size={15} />,
    pages: ['exif-stripper', 'qr-code', 'meme-maker', 'password-gen', 'color-palette-gen', 'barcode-gen', 'favicon-gen'],
    tools: [
      { id: 'exif-stripper',      label: 'EXIF Metadata Stripper', icon: <ShieldX size={15} />, active: true },
      { id: 'qr-code',            label: 'QR Code Generator',      icon: <QrCode size={15} />,  active: true },
      { id: 'meme-maker',         label: 'Quick Meme Generator',   icon: <Smile size={15} />,   active: true },
      { id: 'password-gen',       label: 'Password Generator',     icon: <Key size={15} />,     active: true },
      { id: 'color-palette-gen',  label: 'Color Palette Generator', icon: <Palette size={15} />, active: true },
      { id: 'barcode-gen', label: 'Barcode Generator', icon: <Barcode size={15} />, active: true },
      { id: 'favicon-gen', label: 'Favicon Generator', icon: <MonitorSmartphone size={15} />, active: true },
    ]
  },
  {
    label: 'Developer',
    icon: <Terminal size={15} />,
    pages: ['json-formatter', 'base64', 'regex-tester', 'url-encoder', 'jwt-decoder'],
    tools: [
      { id: 'json-formatter', label: 'JSON Formatter',       icon: <Braces size={15} />,    active: true, badge: 'New' },
      { id: 'base64',         label: 'Base64 Encoder',       icon: <Binary size={15} />,    active: true, badge: 'New' },
      { id: 'regex-tester',   label: 'Regex Tester',         icon: <RegexIcon size={15} />, active: true, badge: 'New' },
      { id: 'url-encoder',    label: 'URL Encoder',          icon: <Link size={15} />,      active: true, badge: 'New' },
      { id: 'jwt-decoder',    label: 'JWT Decoder',          icon: <Terminal size={15} />,  active: true, badge: 'New' },
    ]
  },
];

function useDropdown() {
  const [open, setOpen] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enter = (label: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setOpen(label);
  };

  const leave = () => {
    timerRef.current = setTimeout(() => setOpen(null), 120);
  };

  const cancelLeave = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return { open, enter, leave, cancelLeave };
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  const { open, enter, leave, cancelLeave } = useDropdown();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (page: PageType) => {
    onNavigate(page);
    setMobileOpen(false);
    leave();
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="brand" onClick={() => navigate('home')}>
          <Feather size={20} className="brand-accent" />
          <span>Opti<span className="brand-accent">Press</span></span>
        </div>

        <button
          className="navbar-mobile-btn"
          onClick={() => setMobileOpen(v => !v)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <div className={`nav-links-group ${mobileOpen ? 'mobile-open' : ''}`}>
          {/* Home button */}
          <button
            className={`nav-link-btn ${currentPage === 'home' ? 'active' : ''}`}
            onClick={() => navigate('home')}
            aria-label="Navigate to Home"
          >
            <Home size={16} />
            <span>Home</span>
          </button>

          {/* Category dropdowns */}
          {CATEGORIES.map(cat => {
            const isCatActive = cat.pages.includes(currentPage);
            const isOpen = open === cat.label;

            return (
              <div
                key={cat.label}
                className="nav-dropdown-root"
                onMouseEnter={() => enter(cat.label)}
                onMouseLeave={leave}
              >
                <button
                  className={`nav-link-btn nav-cat-btn ${isCatActive ? 'active' : ''} ${isOpen ? 'open' : ''}`}
                  aria-haspopup="true"
                  aria-expanded={isOpen}
                  onClick={() => isOpen ? leave() : enter(cat.label)}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                  <ChevronDown size={13} className={`nav-chevron ${isOpen ? 'rotated' : ''}`} />
                </button>

                {isOpen && (
                  <div
                    className="nav-dropdown"
                    onMouseEnter={cancelLeave}
                    onMouseLeave={leave}
                  >
                    {cat.tools.map(tool => (
                      <button
                        key={tool.label}
                        className={`nav-dropdown-item ${!tool.active ? 'disabled' : ''} ${tool.id && currentPage === tool.id ? 'active' : ''}`}
                        onClick={() => {
                          if (tool.active && tool.id) {
                            navigate(tool.id);
                          }
                        }}
                        disabled={!tool.active}
                      >
                        <span className="nav-di-icon">{tool.icon}</span>
                        <span className="nav-di-label">{tool.label}</span>
                        {tool.badge && <span className="nav-di-badge">{tool.badge}</span>}
                        {!tool.active && <Lock size={11} className="nav-di-lock" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
