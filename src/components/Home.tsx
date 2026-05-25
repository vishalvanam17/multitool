import React, { useState } from 'react';
import {
  Image, FileText, Video, Sliders, Sparkles, Shield, Smile, Search, Zap,
  ArrowRight, Lock, Cpu, Maximize, Crop, ImagePlus, Wand2, Palette, Grid3x3,
  Layers, SplitSquareHorizontal, FileCode2, PenLine, Combine,
  Scissors, Mic, AudioLines, FileAudio,
  Key, MonitorSmartphone, Barcode,
  Terminal, Braces, Binary, RegexIcon, Link, Captions
} from 'lucide-react';

type PageType = 'home' | 'compressor' | 'upscaler' | 'bg-remover' | 'qr-code' | 'converter' | 'svg-optimizer' | 'exif-stripper' | 'meme-maker' | 'image-resizer' | 'gif-maker' | 'watermark-adder' | 'ai-denoiser' | 'palette-extractor' | 'collage-maker' | 'password-gen' | 'color-palette-gen' | 'barcode-gen' | 'favicon-gen' | 'pdf-compressor' | 'pdf-merge' | 'pdf-split' | 'pdf-to-word' | 'pdf-to-jpg' | 'images-to-pdf' | 'esign-pdf' | 'video-to-gif' | 'video-compressor' | 'video-trimmer' | 'video-to-mp3' | 'video-subtitles' | 'audio-compressor' | 'audio-converter' | 'audio-trimmer' | 'noise-remover' | 'json-formatter' | 'base64' | 'regex-tester' | 'url-encoder' | 'jwt-decoder';

interface HomeProps {
  onSelectTool: (tool: PageType) => void;
}

interface ToolItem {
  id: string;
  title: string;
  description: string;
  category: 'image' | 'pdf' | 'video' | 'utility' | 'audio' | 'developer';
  icon: React.ReactNode;
  badge?: {
    text: string;
    type: 'accent' | 'secondary' | 'coming-soon' | 'new';
  };
  isActive: boolean;
}

type CategoryFilter = 'all' | 'image' | 'pdf' | 'video' | 'utility' | 'audio' | 'developer';

export const Home: React.FC<HomeProps> = ({ onSelectTool }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');

  const tools: ToolItem[] = [
    // ── IMAGE ──────────────────────────────────────────────────────────────
    {
      id: 'compressor',
      title: 'Image Compressor',
      description: 'Compress JPG, PNG, and WebP images up to 90% without losing quality. Fully local and private.',
      category: 'image',
      icon: <Image size={24} />,
      badge: { text: 'Instant', type: 'accent' },
      isActive: true
    },
    {
      id: 'upscaler',
      title: 'Image Upscaler',
      description: 'Increase image resolution 2x or 4x with edge sharpening, detail enhancement, and vivid color optimization.',
      category: 'image',
      icon: <Maximize size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'bg-remover',
      title: 'AI Background Remover',
      description: 'Remove backgrounds from portraits and product shots using an on-device AI model. Transparent PNG, zero uploads.',
      category: 'image',
      icon: <Sparkles size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'converter',
      title: 'Batch Image Converter',
      description: 'Convert dozens of images simultaneously between PNG, JPG, WEBP, and AVIF formats.',
      category: 'image',
      icon: <Sliders size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'svg-optimizer',
      title: 'SVG Vector Optimizer',
      description: 'Clean up vector paths, strip editor metadata, and minify SVG files safely.',
      category: 'image',
      icon: <Cpu size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'image-resizer',
      title: 'Image Resizer & Crop',
      description: 'Resize images to exact pixel dimensions or percentages, and crop to any aspect ratio — losslessly, in-browser.',
      category: 'image',
      icon: <Crop size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'gif-maker',
      title: 'GIF Maker',
      description: 'Turn a series of still images into a smooth animated GIF with adjustable frame delay and loop count.',
      category: 'image',
      icon: <ImagePlus size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'watermark-adder',
      title: 'Watermark Adder',
      description: 'Stamp your logo or custom text onto images in batch — full control over position, opacity, and size.',
      category: 'image',
      icon: <PenLine size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'ai-denoiser',
      title: 'AI Photo Denoiser',
      description: 'Remove grain, sensor noise, and JPEG artifacts from photos using a bilateral edge-preserving filter — zero uploads.',
      category: 'image',
      icon: <Wand2 size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'palette-extractor',
      title: 'Color Palette Extractor',
      description: 'Extract the dominant color palette from any image. Export hex codes, CSS variables, or a swatch PNG.',
      category: 'image',
      icon: <Palette size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'collage-maker',
      title: 'Photo Collage Maker',
      description: 'Arrange multiple photos into grid and feature layouts. Drag to reorder, set gap and background, download as high-res JPEG.',
      category: 'image',
      icon: <Grid3x3 size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },

    // ── PDF ───────────────────────────────────────────────────────────────
    {
      id: 'pdf-compressor',
      title: 'PDF Compressor',
      description: 'Reduce PDF file size by up to 80% using browser-based rendering — no uploads, fully private.',
      category: 'pdf',
      icon: <FileText size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'pdf-merge',
      title: 'Merge PDFs',
      description: 'Combine multiple PDF files into one document — drag to reorder, then download the merged PDF instantly.',
      category: 'pdf',
      icon: <Combine size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'pdf-split',
      title: 'Split & Extract PDF Pages',
      description: 'Split a PDF into individual pages or extract a custom page range into a new document.',
      category: 'pdf',
      icon: <SplitSquareHorizontal size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'pdf-to-word',
      title: 'PDF to Word',
      description: 'Convert PDF files to editable DOCX documents with layout, fonts, and formatting preserved.',
      category: 'pdf',
      icon: <FileCode2 size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'pdf-to-jpg',
      title: 'PDF to JPG',
      description: 'Export every page of a PDF as a high-resolution JPG or PNG image, zipped for easy download.',
      category: 'pdf',
      icon: <Image size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'images-to-pdf',
      title: 'Images to PDF',
      description: 'Pack any number of JPG, PNG, or WebP images into a single PDF document, with page size control.',
      category: 'pdf',
      icon: <Layers size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'esign-pdf',
      title: 'E-Sign PDF',
      description: 'Draw, type, or upload a signature and place it on any PDF page — then download the signed document.',
      category: 'pdf',
      icon: <PenLine size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },

    // ── VIDEO ─────────────────────────────────────────────────────────────
    {
      id: 'video-to-gif',
      title: 'Video to GIF Converter',
      description: 'Convert video clips to animated GIFs offline. Set frame rate, speed multiplier, scale resolution, and trim timeline.',
      category: 'video',
      icon: <Video size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'video-compressor',
      title: 'Video Compressor',
      description: 'Reduce video file sizes offline using hardware-accelerated browser encoders. Set custom resolution, bitrate, and format presets.',
      category: 'video',
      icon: <Sliders size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'video-trimmer',
      title: 'Video Trimmer & Cutter',
      description: 'Trim video clips to exact in/out points or cut out a middle section — entirely in your browser.',
      category: 'video',
      icon: <Scissors size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'video-to-mp3',
      title: 'Extract Audio (MP3)',
      description: 'Pull the audio track out of any MP4, MOV, or WebM video and save it as an MP3 or WAV file.',
      category: 'video',
      icon: <Mic size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'video-subtitles',
      title: 'Add Subtitles to Video',
      description: 'Upload an SRT or VTT file and burn subtitles directly into your video — client-side, no server.',
      category: 'video',
      icon: <Captions size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },

    // ── UTILITY ───────────────────────────────────────────────────────────
    {
      id: 'exif-stripper',
      title: 'EXIF Metadata Stripper',
      description: 'Remove camera settings, GPS coordinates, and private device tags from your photos.',
      category: 'utility',
      icon: <Shield size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'qr-code',
      title: 'QR Code Generator',
      description: 'Create QR codes for URLs, WiFi, vCards, emails, social profiles, and more. 16 types with custom styles, colors, and logo embedding.',
      category: 'utility',
      icon: <Cpu size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'meme-maker',
      title: 'Quick Meme Generator',
      description: 'Add text overlays and stickers to popular templates to create and download memes instantly.',
      category: 'utility',
      icon: <Smile size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'password-gen',
      title: 'Password Generator',
      description: 'Generate cryptographically strong passwords with custom length, symbols, and strength scoring — fully offline.',
      category: 'utility',
      icon: <Key size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'color-palette-gen',
      title: 'Color Palette Generator',
      description: 'Generate harmonious color palettes from a seed color — complementary, triadic, analogous, and more.',
      category: 'utility',
      icon: <Palette size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'barcode-gen',
      title: 'Barcode Generator',
      description: 'Create CODE-128, EAN-13, UPC-A, and other 1D barcodes for products, labels, and inventory.',
      category: 'utility',
      icon: <Barcode size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'favicon-gen',
      title: 'Favicon & App Icon Generator',
      description: 'Upload any image and get all icon sizes — favicon.ico, 192px, 512px, Apple touch icon, and more.',
      category: 'utility',
      icon: <MonitorSmartphone size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },

    // ── AUDIO ─────────────────────────────────────────────────────────────
    {
      id: 'audio-compressor',
      title: 'Audio Compressor',
      description: 'Reduce MP3 and WAV file sizes while preserving audio quality — ideal for podcasts and music files.',
      category: 'audio',
      icon: <AudioLines size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'audio-converter',
      title: 'Audio Format Converter',
      description: 'Convert between MP3, WAV, OGG, FLAC, and AAC formats — batch supported, no uploads required.',
      category: 'audio',
      icon: <FileAudio size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'audio-trimmer',
      title: 'Audio Trimmer & Cutter',
      description: 'Trim audio to exact timestamps, cut sections, or loop a clip — perfect for ringtones and samples.',
      category: 'audio',
      icon: <Scissors size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },
    {
      id: 'noise-remover',
      title: 'Podcast Noise Remover',
      description: 'Remove background hiss, hum, and room noise from voice recordings using an on-device AI model.',
      category: 'audio',
      icon: <Mic size={24} />,
      badge: { text: 'New', type: 'accent' },
      isActive: true
    },

    // ── DEVELOPER ─────────────────────────────────────────────────────────
    {
      id: 'json-formatter',
      title: 'JSON Formatter & Validator',
      description: 'Paste or upload JSON to instantly format, validate, and minify it — with syntax highlighting and error highlighting.',
      category: 'developer',
      icon: <Braces size={24} />,
      badge: { text: 'New', type: 'new' },
      isActive: true
    },
    {
      id: 'base64',
      title: 'Base64 Encoder / Decoder',
      description: 'Encode text, files, or images to Base64 and decode Base64 strings — handles binary data correctly.',
      category: 'developer',
      icon: <Binary size={24} />,
      badge: { text: 'New', type: 'new' },
      isActive: true
    },
    {
      id: 'regex-tester',
      title: 'Regex Tester',
      description: 'Write and test regular expressions with live match highlighting, capture group display, and flags control.',
      category: 'developer',
      icon: <RegexIcon size={24} />,
      badge: { text: 'New', type: 'new' },
      isActive: true
    },
    {
      id: 'url-encoder',
      title: 'URL Encoder / Decoder',
      description: 'Encode and decode URL components and full URLs — handles percent-encoding edge cases correctly.',
      category: 'developer',
      icon: <Link size={24} />,
      badge: { text: 'New', type: 'new' },
      isActive: true
    },
    {
      id: 'jwt-decoder',
      title: 'JWT Decoder',
      description: 'Decode and inspect JWT tokens — header, payload, and signature — without sending them to any server.',
      category: 'developer',
      icon: <Terminal size={24} />,
      badge: { text: 'New', type: 'new' },
      isActive: true
    },
  ];

  // Filter tools based on category and search query
  const filteredTools = tools.filter(tool => {
    const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
    const matchesSearch = tool.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const CATEGORY_TABS: { value: CategoryFilter; label: string }[] = [
    { value: 'all',       label: 'All' },
    { value: 'image',     label: 'Image' },
    { value: 'pdf',       label: 'PDF' },
    { value: 'video',     label: 'Video' },
    { value: 'audio',     label: 'Audio' },
    { value: 'utility',   label: 'Utility' },
    { value: 'developer', label: 'Developer' },
  ];

  return (
    <div className="home-container animate-fade-in">
      {/* Hero Banner */}
      <div className="home-hero">
        <span className="hero-tag">
          <Zap size={12} style={{ fill: 'currentColor' }} /> 100% Client-Side Web Tools
        </span>
        <h1>Free Tools, Simplified.</h1>
        <p>
          OptiPress provides premium, secure utilities that process files entirely in your browser.
          Zero server uploads. Zero data leakage. 100% privacy.
        </p>
      </div>

      {/* Search and Filters Panel */}
      <div className="search-filter-panel">
        <div className="search-bar-container">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search for a tool (e.g. Compressor, GIF...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="categories-row">
          {CATEGORY_TABS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setActiveCategory(value)}
              className={`category-tab ${activeCategory === value ? 'active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tools Grid */}
      <div className="tools-grid">
        {filteredTools.map((tool) => {
          const CardContent = (
            <>
              <div className="tool-card-header">
                <div className={`tool-icon-wrapper ${tool.isActive ? 'active' : 'disabled'}`}>
                  {tool.icon}
                </div>
                {tool.badge && (
                  <span className={`tool-badge ${tool.badge.type}`}>
                    {tool.badge.text}
                  </span>
                )}
              </div>
              <h3 className="tool-title">{tool.title}</h3>
              <p className="tool-desc">{tool.description}</p>
              {tool.isActive && (
                <span className="tool-action-link">
                  Launch Tool <ArrowRight size={14} className="action-arrow" />
                </span>
              )}
            </>
          );

          if (tool.isActive && (tool.id === 'compressor' || tool.id === 'upscaler' || tool.id === 'bg-remover' || tool.id === 'qr-code' || tool.id === 'converter' || tool.id === 'svg-optimizer' || tool.id === 'exif-stripper' || tool.id === 'meme-maker' || tool.id === 'image-resizer' || tool.id === 'gif-maker' || tool.id === 'video-to-gif' || tool.id === 'video-compressor' || tool.id === 'video-trimmer' || tool.id === 'video-to-mp3' || tool.id === 'video-subtitles' || tool.id === 'watermark-adder' || tool.id === 'ai-denoiser' || tool.id === 'palette-extractor' || tool.id === 'collage-maker' || tool.id === 'password-gen' || tool.id === 'color-palette-gen' || tool.id === 'barcode-gen' || tool.id === 'favicon-gen' || tool.id === 'pdf-compressor' || tool.id === 'pdf-merge' || tool.id === 'pdf-split' || tool.id === 'pdf-to-word' || tool.id === 'pdf-to-jpg' || tool.id === 'images-to-pdf' || tool.id === 'esign-pdf' || tool.id === 'audio-compressor' || tool.id === 'audio-converter' || tool.id === 'audio-trimmer' || tool.id === 'noise-remover')) {
            return (
              <div
                key={tool.id}
                onClick={() => onSelectTool(tool.id as PageType)}
                className="tool-card active-card"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    onSelectTool(tool.id as PageType);
                  }
                }}
              >
                {CardContent}
              </div>
            );
          }

          return (
            <div key={tool.id} className="tool-card disabled-card">
              <div className="card-lock-overlay">
                <Lock size={16} />
              </div>
              {CardContent}
            </div>
          );
        })}
      </div>

      {/* Info Cards / Features */}
      <div className="features-section">
        <div className="feature-card">
          <div className="feature-icon"><Lock size={20} /></div>
          <h4>Secure & Private</h4>
          <p>Files are read and processed directly on your computer. Your sensitive documents never leave your browser.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon"><Zap size={20} /></div>
          <h4>Zero Limits</h4>
          <p>Perform compression runs without daily queues, subscription caps, or size restrictions completely free.</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon"><Cpu size={20} /></div>
          <h4>High Performance</h4>
          <p>Compiled client-side Web APIs perform mathematical quantization directly on CPU/GPU threads instantly.</p>
        </div>
      </div>
    </div>
  );
};
