import { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { Home } from './components/Home';
import { Compressor } from './components/Compressor';
import { ControlPanel } from './components/ControlPanel';
import { ResultsList } from './components/ResultsList';
import type { QueueItem } from './components/ResultsList';
import { ComparisonModal } from './components/ComparisonModal';
import { ImageUpscaler } from './components/ImageUpscaler';
import { BackgroundRemover } from './components/BackgroundRemover';
import { QRCodeGenerator } from './components/QRCodeGenerator';
import { BatchConverter } from './components/BatchConverter';
import { SvgOptimizer } from './components/SvgOptimizer';
import { ExifStripper } from './components/ExifStripper';
import { MemeGenerator } from './components/MemeGenerator';
import { ImageResizer } from './components/ImageResizer';
import { GifMaker } from './components/GifMaker';
import { WatermarkAdder } from './components/WatermarkAdder';
import { PhotoDenoiser } from './components/PhotoDenoiser';
import { ColorPaletteExtractor } from './components/ColorPaletteExtractor';
import { PhotoCollageMaker } from './components/PhotoCollageMaker';
import { PasswordGenerator } from './components/PasswordGenerator';
import { ColorPaletteGenerator } from './components/ColorPaletteGenerator';
import { BarcodeGenerator } from './components/BarcodeGenerator';
import { FaviconGenerator } from './components/FaviconGenerator';
import { PdfCompressor } from './components/PdfCompressor';
import { MergePdf } from './components/MergePdf';
import { SplitPdf } from './components/SplitPdf';
import { PdfToWord } from './components/PdfToWord';
import { PdfToJpg } from './components/PdfToJpg';
import { ImagesToPdf } from './components/ImagesToPdf';
import { ESignPdf } from './components/ESignPdf';
import { VideoToGif } from './components/VideoToGif';
import { VideoCompressor } from './components/VideoCompressor';
import { VideoTrimmer } from './components/VideoTrimmer';
import { VideoToMp3 } from './components/VideoToMp3';
import { VideoSubtitles } from './components/VideoSubtitles';
import { AudioCompressor } from './components/AudioCompressor';
import { AudioConverter } from './components/AudioConverter';
import { AudioTrimmer } from './components/AudioTrimmer';
import { NoiseRemover } from './components/NoiseRemover';
import { JsonFormatter } from './components/JsonFormatter';
import { Base64Tool } from './components/Base64Tool';
import { RegexTester } from './components/RegexTester';
import { UrlEncoder } from './components/UrlEncoder';
import { JwtDecoder } from './components/JwtDecoder';
import { ToastContainer } from './components/Toast';
import type { ToastItem } from './components/Toast';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { compressImageFile } from './utils/compression';
import { Zap, TrendingDown, Lock } from 'lucide-react';
import JSZip from 'jszip';
import { HeroIllustration } from './components/HeroIllustration';

type PageType = 'home' | 'compressor' | 'upscaler' | 'bg-remover' | 'qr-code' | 'converter' | 'svg-optimizer' | 'exif-stripper' | 'meme-maker' | 'image-resizer' | 'gif-maker' | 'watermark-adder' | 'ai-denoiser' | 'palette-extractor' | 'collage-maker' | 'password-gen' | 'color-palette-gen' | 'barcode-gen' | 'favicon-gen' | 'pdf-compressor' | 'pdf-merge' | 'pdf-split' | 'pdf-to-word' | 'pdf-to-jpg' | 'images-to-pdf' | 'esign-pdf' | 'video-to-gif' | 'video-compressor' | 'video-trimmer' | 'video-to-mp3' | 'video-subtitles' | 'audio-compressor' | 'audio-converter' | 'audio-trimmer' | 'noise-remover' | 'json-formatter' | 'base64' | 'regex-tester' | 'url-encoder' | 'jwt-decoder';

function getPageFromPath(pathname: string): PageType {
  if (pathname === '/image-compressor') return 'compressor';
  if (pathname === '/image-upscaler') return 'upscaler';
  if (pathname === '/background-remover') return 'bg-remover';
  if (pathname === '/qr-code-generator') return 'qr-code';
  if (pathname === '/image-converter') return 'converter';
  if (pathname === '/svg-optimizer') return 'svg-optimizer';
  if (pathname === '/exif-stripper') return 'exif-stripper';
  if (pathname === '/meme-generator') return 'meme-maker';
  if (pathname === '/image-resizer') return 'image-resizer';
  if (pathname === '/gif-maker') return 'gif-maker';
  if (pathname === '/watermark-adder') return 'watermark-adder';
  if (pathname === '/ai-denoiser') return 'ai-denoiser';
  if (pathname === '/palette-extractor') return 'palette-extractor';
  if (pathname === '/collage-maker') return 'collage-maker';
  if (pathname === '/password-generator') return 'password-gen';
  if (pathname === '/color-palette-generator') return 'color-palette-gen';
  if (pathname === '/barcode-generator') return 'barcode-gen';
  if (pathname === '/favicon-generator') return 'favicon-gen';
  if (pathname === '/pdf-compressor') return 'pdf-compressor';
  if (pathname === '/pdf-merger') return 'pdf-merge';
  if (pathname === '/split-pdf') return 'pdf-split';
  if (pathname === '/pdf-to-word') return 'pdf-to-word';
  if (pathname === '/pdf-to-jpg') return 'pdf-to-jpg';
  if (pathname === '/images-to-pdf') return 'images-to-pdf';
  if (pathname === '/esign-pdf') return 'esign-pdf';
  if (pathname === '/video-to-gif') return 'video-to-gif';
  if (pathname === '/video-compressor') return 'video-compressor';
  if (pathname === '/video-trimmer') return 'video-trimmer';
  if (pathname === '/extract-audio') return 'video-to-mp3';
  if (pathname === '/add-subtitles') return 'video-subtitles';
  if (pathname === '/audio-compressor') return 'audio-compressor';
  if (pathname === '/audio-converter') return 'audio-converter';
  if (pathname === '/audio-trimmer') return 'audio-trimmer';
  if (pathname === '/noise-remover') return 'noise-remover';
  if (pathname === '/json-formatter') return 'json-formatter';
  if (pathname === '/base64-encode-decode') return 'base64';
  if (pathname === '/regex-tester') return 'regex-tester';
  if (pathname === '/url-encoder-decoder') return 'url-encoder';
  if (pathname === '/jwt-decoder') return 'jwt-decoder';
  return 'home';
}

function getPathFromPage(page: PageType): string {
  if (page === 'compressor') return '/image-compressor';
  if (page === 'upscaler') return '/image-upscaler';
  if (page === 'bg-remover') return '/background-remover';
  if (page === 'qr-code')   return '/qr-code-generator';
  if (page === 'converter') return '/image-converter';
  if (page === 'svg-optimizer') return '/svg-optimizer';
  if (page === 'exif-stripper') return '/exif-stripper';
  if (page === 'meme-maker') return '/meme-generator';
  if (page === 'image-resizer') return '/image-resizer';
  if (page === 'gif-maker') return '/gif-maker';
  if (page === 'watermark-adder') return '/watermark-adder';
  if (page === 'ai-denoiser') return '/ai-denoiser';
  if (page === 'palette-extractor') return '/palette-extractor';
  if (page === 'collage-maker') return '/collage-maker';
  if (page === 'password-gen') return '/password-generator';
  if (page === 'color-palette-gen') return '/color-palette-generator';
  if (page === 'barcode-gen') return '/barcode-generator';
  if (page === 'favicon-gen') return '/favicon-generator';
  if (page === 'pdf-compressor') return '/pdf-compressor';
  if (page === 'pdf-merge') return '/pdf-merger';
  if (page === 'pdf-split') return '/split-pdf';
  if (page === 'pdf-to-word') return '/pdf-to-word';
  if (page === 'pdf-to-jpg') return '/pdf-to-jpg';
  if (page === 'images-to-pdf') return '/images-to-pdf';
  if (page === 'esign-pdf') return '/esign-pdf';
  if (page === 'video-to-gif') return '/video-to-gif';
  if (page === 'video-compressor') return '/video-compressor';
  if (page === 'video-trimmer') return '/video-trimmer';
  if (page === 'video-to-mp3') return '/extract-audio';
  if (page === 'video-subtitles') return '/add-subtitles';
  if (page === 'audio-compressor') return '/audio-compressor';
  if (page === 'audio-converter') return '/audio-converter';
  if (page === 'audio-trimmer') return '/audio-trimmer';
  if (page === 'noise-remover') return '/noise-remover';
  if (page === 'json-formatter') return '/json-formatter';
  if (page === 'base64') return '/base64-encode-decode';
  if (page === 'regex-tester') return '/regex-tester';
  if (page === 'url-encoder') return '/url-encoder-decoder';
  if (page === 'jwt-decoder') return '/jwt-decoder';
  return '/';
}

function App() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [quality, setQuality] = useState<number | 'auto'>('auto');
  const [targetFormat, setTargetFormat] = useState<string>('original');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeCompareItem, setActiveCompareItem] = useState<QueueItem | null>(null);
  const [isDownloadingAll, setIsDownloadingAll] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<PageType>(() => {
    return getPageFromPath(window.location.pathname);
  });

  const compressorRef = useRef<HTMLDivElement>(null);
  const compressingIdRef = useRef<string | null>(null);

  // Sync back/forward navigation popstate
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPage(getPageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Update URL state and push history
  const handleNavigate = (page: PageType) => {
    const path = getPathFromPage(page);
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0 });
  };

  // Dynamic SEO Tag and JSON-LD Schema updates
  useEffect(() => {
    const existingScripts = document.querySelectorAll('script[data-seo="optipress"]');
    existingScripts.forEach(el => el.remove());

    let title = 'OptiPress — Premium Local Web Tools Platform';
    let description = 'OptiPress is a secure, 100% local web utility suite featuring high-performance image compression, upscaling, converters, and browser tools.';
    let schema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "name": "OptiPress",
      "url": window.location.origin,
      "description": "Secure, offline-first client-side toolset for high-speed file optimization and image compression."
    };

    if (currentPage === 'compressor') {
      title = 'Free Image Compressor — Reduce JPG, PNG & WebP Size Up to 90% | OptiPress';
      description = 'Compress JPG, PNG and WebP images up to 90% smaller without visible quality loss — right in your browser. Bulk compression, ZIP download, format conversion. No uploads, 100% private.';
      schema = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "OptiPress Image Compressor",
        "url": window.location.href,
        "operatingSystem": "All",
        "applicationCategory": "MultimediaApplication",
        "applicationSubCategory": "Photo Editing",
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
        "description": "Free browser-based image compressor. Reduces JPEG, PNG, and WebP file sizes up to 90% using Canvas APIs and UPNG colour quantisation. Supports bulk processing, format conversion, and one-click ZIP download — all processed locally with zero server uploads.",
        "featureList": "Bulk image compression, JPG compression, PNG compression, WebP compression, Format conversion, ZIP download, Auto smart mode, Manual quality slider, 100% local processing, No file size limits",
        "keywords": "image compressor, compress image online, reduce image size, jpg compressor, png compressor, webp compressor, bulk image optimizer, free image compression"
      };
    } else if (currentPage === 'qr-code') {
      title = 'Free QR Code Generator — URL, WiFi, vCard, Email, Social & More | OptiPress';
      description = 'Create custom QR codes free — 16 types including URL, WiFi, vCard, Email, Phone, WhatsApp, Location, Events and social profiles. Custom dot styles, colors, logo embedding. Download PNG or SVG instantly. No account, never expires.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress QR Code Generator",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "UtilitiesApplication",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based QR code generator supporting 16 data types including URL, WiFi, vCard, Email, SMS, WhatsApp, Location, Calendar Event, and social profiles. Supports custom dot styles, corner shapes, foreground and background colors, and logo embedding. Exports PNG (1024px), SVG (vector), and WebP. Static QR codes — never expire, no account required, 100% processed in-browser.",
            "featureList": "URL QR code, WiFi QR code, vCard contact QR code, MeCard QR code, Email QR code, Phone QR code, SMS QR code, WhatsApp QR code, GPS Location QR code, Calendar Event QR code, Twitter X QR code, Instagram QR code, LinkedIn QR code, YouTube QR code, Facebook QR code, Custom dot styles (Square Rounded Dots Classy Soft), Logo embedding, PNG SVG WebP download, Error correction L M Q H, Foreground background color picker, Corner style selector",
            "keywords": "QR code generator, free QR code, create QR code online, WiFi QR code generator, vCard QR code, URL to QR code, custom QR code design, QR code with logo, QR code maker, social media QR code, free QR code no expiry"
          },
          {
            "@type": "HowTo",
            "name": "How to create a free custom QR code",
            "description": "Generate any type of QR code with custom colors and logo in under a minute using OptiPress.",
            "totalTime": "PT1M",
            "tool": [{ "@type": "HowToTool", "name": "OptiPress QR Code Generator — free, browser-based" }],
            "step": [
              {
                "@type": "HowToStep", "position": 1,
                "name": "Select a QR code type",
                "text": "Choose from 16 types: URL, WiFi, vCard, Email, Phone, SMS, WhatsApp, Location, Event, Twitter/X, Instagram, LinkedIn, YouTube, or Facebook. Each type has its own dedicated input form."
              },
              {
                "@type": "HowToStep", "position": 2,
                "name": "Enter your content",
                "text": "Fill in the relevant fields — for example, a website URL, WiFi network name and password, or contact details for a vCard. The QR preview updates in real time as you type."
              },
              {
                "@type": "HowToStep", "position": 3,
                "name": "Customize the design (optional)",
                "text": "Open the Customize panel to change dot style (Rounded, Dots, Classy, etc.), corner style, foreground and background colors, and upload a center logo. Set error correction to H when using a logo."
              },
              {
                "@type": "HowToStep", "position": 4,
                "name": "Download your QR code",
                "text": "Click PNG for digital use (websites, social media, email) or SVG for print and signage. A 1024px high-resolution PNG is generated automatically. No account or signup required."
              }
            ]
          },
          {
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "How do I create a free QR code online?",
                "acceptedAnswer": { "@type": "Answer", "text": "Go to OptiPress QR Code Generator, select a type (URL, WiFi, vCard, etc.), fill in the content fields, and the QR code appears instantly in the preview. Click Download PNG or SVG to save it. No account, no watermark, and no expiry date — completely free." }
              },
              {
                "@type": "Question",
                "name": "What types of QR codes can I create with OptiPress?",
                "acceptedAnswer": { "@type": "Answer", "text": "OptiPress supports 16 QR code types: URL, plain Text, Email (with subject and body), Phone, SMS, WhatsApp, vCard contact card, MeCard, WiFi network credentials, GPS Location, Calendar Event (iCal VCALENDAR format), Twitter/X, Instagram, LinkedIn, YouTube, and Facebook." }
              },
              {
                "@type": "Question",
                "name": "Do QR codes created with OptiPress ever expire?",
                "acceptedAnswer": { "@type": "Answer", "text": "No. OptiPress generates static QR codes — all data is encoded directly into the dot pattern itself. There is no server, redirect link, or tracking involved, so the codes never expire and have no scan limits. They will continue to work indefinitely regardless of whether OptiPress is online." }
              },
              {
                "@type": "Question",
                "name": "How do I create a WiFi QR code?",
                "acceptedAnswer": { "@type": "Answer", "text": "Select 'WiFi' from the type selector, enter your network name (SSID), password, and security type (WPA/WPA2 for most modern routers). The QR code generates automatically. When someone scans it with their phone camera, they are prompted to join the network without typing the password manually." }
              },
              {
                "@type": "Question",
                "name": "What is the difference between static and dynamic QR codes?",
                "acceptedAnswer": { "@type": "Answer", "text": "Static QR codes (like those OptiPress generates) encode data permanently in the pattern — they never expire and require no server, but editing requires generating a new code. Dynamic QR codes store a redirect URL on a third-party server, allowing destination changes after printing; however, they require paid subscriptions and stop working if the service is discontinued." }
              },
              {
                "@type": "Question",
                "name": "What size should a QR code be for printing?",
                "acceptedAnswer": { "@type": "Answer", "text": "The minimum recommended print size is 2 × 2 cm (0.8 × 0.8 in) for scanning at close range (under 20 cm). For A4 flyers, business cards, and posters, 3–5 cm ensures reliable scanning from 30–50 cm away. Always download as SVG from OptiPress for print — SVG is vector-based and stays perfectly sharp at any size." }
              },
              {
                "@type": "Question",
                "name": "Can I add my logo to the center of a QR code?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. In the Customize panel, click Upload Logo and select a PNG, JPG, or SVG file. The logo is composited into the center of the QR canvas. For best results, set error correction to H (30% recovery) so the code remains scannable even with the logo covering the center modules. The logo occupies approximately 22% of the QR area." }
              },
              {
                "@type": "Question",
                "name": "Can I use a colored QR code and will it still scan?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. You can freely change both the foreground (dot) and background colors. The critical requirement is sufficient contrast — dark foreground on a light background. Avoid light-on-light or near-identical brightness values, as low-contrast QR codes fail in poor lighting. Colored QR codes work correctly with all major smartphone camera scanners." }
              },
              {
                "@type": "Question",
                "name": "What do the error correction levels L, M, Q, H mean?",
                "acceptedAnswer": { "@type": "Answer", "text": "Error correction allows a QR code to be scanned even if part of the pattern is damaged or obscured. L (Low) recovers up to 7% damage — lightest, smallest code. M (Medium) recovers 15% — good default. Q (Quartile) recovers 25% — robust for outdoor use. H (High) recovers 30% — required when adding a logo. Higher correction produces a denser, larger QR code." }
              },
              {
                "@type": "Question",
                "name": "Is my data private when using OptiPress QR Code Generator?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. All QR code generation happens entirely in your browser using JavaScript. The text, URLs, contact details, or WiFi passwords you enter are never sent to any server. OptiPress has no backend for QR generation — the encoded data exists only in your browser session and in the downloaded image file." }
              }
            ]
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "QR Code Generator", "item": `${window.location.origin}/qr-code-generator` }
            ]
          }
        ]
      };
    } else if (currentPage === 'exif-stripper') {
      title = 'Free EXIF Metadata Stripper — Remove GPS & Camera Data from Photos | OptiPress';
      description = 'Remove GPS coordinates, camera model, timestamps, and all hidden EXIF metadata from your photos before sharing. Lossless for JPEG and PNG — fully in-browser, zero uploads.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress EXIF Metadata Stripper",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "UtilitiesApplication",
            "applicationSubCategory": "Privacy",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based EXIF metadata stripper. Removes GPS coordinates, camera make and model, timestamps, IPTC data, XMP metadata, and comments from JPEG and PNG photos using binary segment surgery — no re-encoding, no quality loss. Supports batch processing and ZIP download. All processing is done in-browser; no photos are uploaded.",
            "featureList": "Remove GPS coordinates from photos, Remove EXIF camera metadata, Remove IPTC metadata, Remove XMP metadata, Remove JPEG comments, Lossless binary stripping for JPEG, Lossless binary stripping for PNG, Metadata preview before stripping, Batch photo processing, ZIP download, 100% local browser processing",
            "keywords": "EXIF metadata remover, remove GPS from photo, strip EXIF data, photo metadata remover, remove location from photo, EXIF stripper online, privacy photo cleaner, remove camera data from image"
          },
          {
            "@type": "HowTo",
            "name": "How to remove EXIF metadata from photos",
            "description": "Strip GPS, camera data, and private metadata from photos before sharing using OptiPress.",
            "totalTime": "PT1M",
            "tool": [{ "@type": "HowToTool", "name": "OptiPress EXIF Metadata Stripper — free, browser-based" }],
            "step": [
              { "@type": "HowToStep", "position": 1, "name": "Drop your photos", "text": "Drag and drop JPEG, PNG, or WebP photos onto the dropzone, or click to browse. OptiPress immediately scans each photo and shows detected metadata — GPS coordinates, camera model, date taken, and software." },
              { "@type": "HowToStep", "position": 2, "name": "Review detected metadata", "text": "Each photo card shows what private data was found: GPS coordinates are highlighted in red, camera make/model, timestamp, and any IPTC or XMP data. This lets you see exactly what you are about to remove." },
              { "@type": "HowToStep", "position": 3, "name": "Strip metadata", "text": "Click Strip All. For JPEG and PNG files, metadata is removed using binary surgery — the image data is left completely untouched, so there is zero quality loss. WebP and other formats are re-exported via canvas." },
              { "@type": "HowToStep", "position": 4, "name": "Download clean photos", "text": "Download each cleaned photo individually, or click Download ZIP to get all stripped photos in a single archive. The output filenames are identical to the originals for easy replacement." }
            ]
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "EXIF Metadata Stripper", "item": `${window.location.origin}/exif-stripper` }
            ]
          }
        ]
      };
    } else if (currentPage === 'svg-optimizer') {
      title = 'Free SVG Optimizer — Minify & Clean SVG Files Online | OptiPress';
      description = 'Strip Inkscape and Illustrator bloat, remove metadata, minify path coordinates, and reduce SVG file size — instantly in your browser. No uploads, no limits.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress SVG Optimizer",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "DeveloperApplication",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based SVG optimizer. Removes editor metadata (Inkscape, Adobe Illustrator, Sketch), comments, empty groups, default attributes, and DOCTYPE — then minifies path coordinate precision and collapses whitespace. All processing is done in-browser via the DOM API; no files are uploaded.",
            "featureList": "Remove Inkscape metadata, Remove Illustrator metadata, Strip SVG comments, Remove metadata title desc elements, Remove empty groups, Remove default attribute values, Numeric precision control, Minify SVG output, ZIP download, Copy SVG to clipboard, 100% local processing",
            "keywords": "SVG optimizer, minify SVG, clean SVG, remove SVG metadata, Inkscape SVG cleaner, reduce SVG file size, SVG compressor online, free SVG optimizer"
          },
          {
            "@type": "HowTo",
            "name": "How to optimize an SVG file",
            "description": "Reduce SVG file size and strip editor metadata in seconds using OptiPress.",
            "totalTime": "PT1M",
            "tool": [{ "@type": "HowToTool", "name": "OptiPress SVG Optimizer — free, browser-based" }],
            "step": [
              { "@type": "HowToStep", "position": 1, "name": "Configure optimization options", "text": "Choose which elements to remove: editor data (Inkscape, Illustrator), comments, metadata, empty groups, and default attributes. Set the numeric precision for path coordinates (1–5 decimal places)." },
              { "@type": "HowToStep", "position": 2, "name": "Drop your SVG files", "text": "Drag and drop one or more .svg files onto the dropzone, or click to browse. Any SVG file is accepted." },
              { "@type": "HowToStep", "position": 3, "name": "Optimize", "text": "Click Optimize All. Each file is processed in-browser — no upload required. The original and optimized file sizes are shown with a percentage reduction." },
              { "@type": "HowToStep", "position": 4, "name": "Download or copy", "text": "Click the download button to save the optimized SVG, or click the copy button to copy the SVG code directly to your clipboard for inline use in HTML." }
            ]
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "SVG Optimizer", "item": `${window.location.origin}/svg-optimizer` }
            ]
          }
        ]
      };
    } else if (currentPage === 'converter') {
      title = 'Free Batch Image Converter — Convert PNG JPG WEBP AVIF Online | OptiPress';
      description = 'Convert dozens of images at once between PNG, JPG, WEBP, and AVIF formats — right in your browser. No uploads, no limits, no watermarks. 100% private.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress Batch Image Converter",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "applicationSubCategory": "Photo Editing",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based batch image converter. Convert any number of images between PNG, JPG, WEBP, and AVIF formats using the Canvas API — entirely client-side. Supports quality control for lossy formats and one-click ZIP download of all converted files.",
            "featureList": "Batch image conversion, PNG to WEBP, JPG to WEBP, PNG to AVIF, WEBP to PNG, JPG to PNG, Quality control for lossy formats, ZIP download of all converted images, 100% local browser processing, Zero server uploads",
            "keywords": "batch image converter, convert png to webp, convert jpg to webp, convert to avif, image format converter online, free image converter, bulk image converter, webp converter, avif converter"
          },
          {
            "@type": "HowTo",
            "name": "How to batch convert images between formats",
            "description": "Convert multiple images to a new format in seconds using OptiPress.",
            "totalTime": "PT1M",
            "tool": [{ "@type": "HowToTool", "name": "OptiPress Batch Image Converter — free, browser-based" }],
            "step": [
              { "@type": "HowToStep", "position": 1, "name": "Select output format", "text": "Choose PNG, JPG, WEBP, or AVIF as the output format. WEBP is recommended for web use — it produces files 25–34% smaller than JPEG at equivalent quality." },
              { "@type": "HowToStep", "position": 2, "name": "Set quality (optional)", "text": "For lossy formats (JPG, WEBP, AVIF), adjust the quality slider. 85% is a good default that balances size and visual fidelity. PNG is lossless and has no quality setting." },
              { "@type": "HowToStep", "position": 3, "name": "Drop your images", "text": "Drag and drop any number of images onto the dropzone, or click to browse your files. Any image format is accepted as input." },
              { "@type": "HowToStep", "position": 4, "name": "Convert and download", "text": "Click Convert All. Each image is processed in your browser. Download individual files or click Download ZIP to get all converted images in a single archive." }
            ]
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "Batch Image Converter", "item": `${window.location.origin}/image-converter` }
            ]
          }
        ]
      };
    } else if (currentPage === 'bg-remover') {
      title = 'Free Background Remover — Remove Image Background Online Instantly | OptiPress';
      description = 'Remove backgrounds from portraits, products, and photos instantly in your browser. AI-powered precision, transparent PNG output, custom background colors. No uploads, 100% private.';
      schema = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "OptiPress Background Remover",
        "url": window.location.href,
        "operatingSystem": "All",
        "applicationCategory": "MultimediaApplication",
        "applicationSubCategory": "Photo Editing",
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
        "description": "Free browser-based AI background remover. Uses an on-device ONNX segmentation model to detect and remove image backgrounds with pixel-level accuracy. Supports JPEG, PNG, and WebP. Outputs transparent PNG or any custom background color — fully local, zero server uploads.",
        "featureList": "AI background removal, Transparent PNG output, Custom background colors, Portrait background remover, Product photo background remover, On-device ONNX model, Zero server uploads, 100% browser processing",
        "keywords": "background remover, remove background from image, transparent background, remove image background online, free background remover, AI background remover, product photo background, portrait background removal",
        "mainEntity": {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "How do I remove a background from an image for free?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Upload your image to OptiPress Background Remover. The on-device AI model automatically detects the subject and removes the background, producing a transparent PNG in seconds — completely free with no account required."
              }
            },
            {
              "@type": "Question",
              "name": "Is the background remover really free and private?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. OptiPress processes your image entirely in your browser using WebAssembly. Your photo is never uploaded to any server. The only external request is a one-time download of the AI model (~15 MB) cached locally."
              }
            },
            {
              "@type": "Question",
              "name": "Can I add a white or custom background after removal?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. After background removal you can choose Transparent, White, Black, Light Gray, or any custom hex color in the settings panel. The chosen background is composited when you download."
              }
            }
          ]
        }
      };
    } else if (currentPage === 'image-resizer') {
      title = 'Free Image Resizer & Crop — Resize Images Online Without Quality Loss | OptiPress';
      description = 'Resize images to exact pixel dimensions, scale by percentage, or crop to any aspect ratio. Batch process, ZIP download, 100% in-browser — no uploads, no limits.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress Image Resizer & Crop",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "applicationSubCategory": "Photo Editing",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based image resizer and cropper. Resize images to exact pixels or percentages, crop to any aspect ratio with anchor control, and batch-process multiple images at once. Supports Fit, Fill, Crop, and Stretch modes. Exports PNG, JPG, WEBP, or original format. All processing is done client-side — no uploads.",
            "featureList": "Resize by pixels, Resize by percentage, Crop to aspect ratio, Fit mode, Fill mode, Stretch mode, Aspect ratio lock, Crop anchor control, Aspect ratio presets (1:1 16:9 4:3), Batch processing, ZIP download, PNG JPG WEBP output, 100% browser processing"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "Image Resizer & Crop", "item": `${window.location.origin}/image-resizer` }
            ]
          }
        ]
      };
    } else if (currentPage === 'gif-maker') {
      title = 'Free GIF Maker — Create Animated GIFs from Images Online | OptiPress';
      description = 'Turn a series of photos or frames into an animated GIF — adjust delay, max width, and loop count. Pure browser-based encoding, no uploads, no limits.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress GIF Maker",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based GIF maker. Upload image frames, set frame delay and max width, then encode a GIF89a animated GIF entirely in-browser using pure TypeScript — no server uploads, no libraries.",
            "featureList": "Animated GIF creation, Frame reordering, Custom frame delay, FPS presets, Max width scaling, Loop forever or play once, Median-cut colour quantisation, Pure TypeScript LZW encoder, 100% browser processing",
            "keywords": "GIF maker, create animated GIF, GIF creator online, images to GIF, free GIF maker, animated GIF generator"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "GIF Maker", "item": `${window.location.origin}/gif-maker` }
            ]
          }
        ]
      };
    } else if (currentPage === 'watermark-adder') {
      title = 'Free Watermark Adder — Stamp Text or Logo on Photos in Batch | OptiPress';
      description = 'Add text or logo watermarks to images in batch — choose position, opacity, size, and rotation. Tile across the whole image or place precisely at any corner. 100% in-browser, zero uploads.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress Watermark Adder",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "applicationSubCategory": "Photo Editing",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based watermark tool. Stamp custom text or logo images onto photos with full control over position (9 grid points), opacity, font, colour, rotation, margin, and tile mode. Supports batch processing and ZIP download. All processing is done client-side via the Canvas API — no files are uploaded.",
            "featureList": "Text watermarks, Logo/image watermarks, 9 position grid, Tile/repeat mode, Opacity control, Rotation control, Font and colour picker, Margin control, Batch image processing, ZIP download, 100% browser processing",
            "keywords": "watermark photos online, add watermark to image, batch watermark, text watermark, logo watermark, free watermark tool, watermark photos in browser"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "Watermark Adder", "item": `${window.location.origin}/watermark-adder` }
            ]
          }
        ]
      };
    } else if (currentPage === 'meme-maker') {
      title = 'Free Meme Generator — Add Text to Photos & Templates Instantly | OptiPress';
      description = 'Create memes in seconds — add Impact-style text, emoji, and custom colors to your own photos or built-in templates. Download PNG or JPG. No uploads, 100% private.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress Meme Generator",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based meme generator. Add top and bottom text, emoji, custom fonts, and outline styles to your own photos or built-in gradient templates. Renders via Canvas API — all processing is local, no uploads. Exports PNG and JPG.",
            "featureList": "Custom image upload, Built-in gradient templates, Impact bold text, Emoji quick-insert, Font family selector, Font size slider, Text color picker, Outline color and width, ALL CAPS toggle, PNG and JPG download, 100% browser processing",
            "keywords": "meme generator, free meme maker, add text to image, meme creator online, meme maker no watermark, impact font meme, create meme free"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "Meme Generator", "item": `${window.location.origin}/meme-generator` }
            ]
          }
        ]
      };
    } else if (currentPage === 'collage-maker') {
      title = 'Free Photo Collage Maker — Create Grid Collages Online | OptiPress';
      description = 'Arrange photos into beautiful collages with 10 layout presets — side-by-side, feature layouts, grids up to 3×3. Drag to reorder, adjust gap and background, download as high-res JPEG. 100% in-browser.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress Photo Collage Maker",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "applicationSubCategory": "Photo Editing",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based photo collage maker. Arrange multiple photos into grid and feature layouts using the Canvas API. 10 layout presets including uniform grids, feature layouts, and side-by-side arrangements. Drag-to-reorder photos, adjustable gap, background color, and 4 aspect ratios. Exports JPEG at up to 1920×1080px. Zero server uploads.",
            "featureList": "10 layout presets, 2x2 grid, 3x2 grid, 3x3 grid, Feature left layout, Feature right layout, Feature top layout, Drag-to-reorder photos, Adjustable gap, Background color picker, Square Landscape Portrait Widescreen aspect ratios, High-res JPEG download, 100% browser processing"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "Photo Collage Maker", "item": `${window.location.origin}/collage-maker` }
            ]
          }
        ]
      };
    } else if (currentPage === 'palette-extractor') {
      title = 'Free Color Palette Extractor — Extract Colors from Any Image | OptiPress';
      description = 'Extract dominant colors from any photo or graphic using k-means++ clustering. Copy as HEX codes, CSS variables, or download a swatch PNG. 100% in-browser, zero uploads.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress Color Palette Extractor",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "applicationSubCategory": "Design Tools",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based color palette extractor. Uses k-means++ clustering to find dominant colors in any image. Adjustable count (4–12 colors), sorted by dominance. Exports HEX codes, CSS custom properties, and a labeled swatch PNG. All processing is done client-side — no uploads.",
            "featureList": "k-means++ color clustering, 4 to 12 dominant colors, Sorted by dominance, Click to copy HEX, Copy all HEX codes, Copy CSS custom properties, Download swatch PNG, Transparent pixel support, 100% browser processing"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "Color Palette Extractor", "item": `${window.location.origin}/palette-extractor` }
            ]
          }
        ]
      };
    } else if (currentPage === 'ai-denoiser') {
      title = 'Free AI Photo Denoiser — Remove Grain & JPEG Artifacts Online | OptiPress';
      description = 'Remove sensor noise, grain, and JPEG compression artifacts from photos using a bilateral edge-preserving filter — entirely in your browser. Four strength presets, adjustable sharpening. Zero uploads, 100% private.';
      schema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "SoftwareApplication",
            "name": "OptiPress AI Photo Denoiser",
            "url": window.location.href,
            "operatingSystem": "All",
            "applicationCategory": "MultimediaApplication",
            "applicationSubCategory": "Photo Editing",
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
            "description": "Free browser-based photo denoiser. Removes sensor noise, luminance grain, and JPEG compression artifacts using a bilateral edge-preserving filter with LUT-optimised weights. Four strength presets (Light, Medium, Strong, JPEG Artifacts) and an unsharp mask sharpening pass. All processing is done client-side — no uploads.",
            "featureList": "Sensor noise removal, JPEG artifact removal, Bilateral edge-preserving filter, Light Medium Strong JPEG presets, Unsharp mask sharpening, Before/after comparison slider, PNG JPEG output, 100% browser processing, Zero server uploads"
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "OptiPress", "item": window.location.origin },
              { "@type": "ListItem", "position": 2, "name": "AI Photo Denoiser", "item": `${window.location.origin}/ai-denoiser` }
            ]
          }
        ]
      };
    } else if (currentPage === 'upscaler') {
      title = 'Free Image Upscaler — Enlarge Photos 2× 4× Without Quality Loss | OptiPress';
      description = 'Upscale any image 2× or 4× free in your browser — no uploads, no AI cloud servers. Edge sharpening, HDR colour profiles, and detail recovery for JPG, PNG & WebP. 100% private, instant results.';
      schema = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "OptiPress Image Upscaler",
        "url": window.location.href,
        "operatingSystem": "All",
        "applicationCategory": "MultimediaApplication",
        "applicationSubCategory": "Photo Editing",
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
        "description": "Free browser-based image upscaler. Increases photo resolution 2× or 4× using high-quality bicubic interpolation, a two-pass unsharp mask for edge sharpening, and S-curve HDR colour optimisation — entirely client-side. Supports JPEG, PNG, and WebP. No uploads, no account required.",
        "featureList": "2x image upscaling, 4x image upscaling, Edge sharpening unsharp mask, Standard colour profile, Vivid colour profile, HDR Plus colour profile, Adjustable sharpening strength, Before/after comparison slider, 100% local browser processing, Zero server uploads",
        "keywords": "image upscaler, upscale image online, increase image resolution, AI image enhancer, 4x upscaling, sharpen blurry photo, enlarge photo without losing quality, free image upscaler",
        "mainEntity": {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "How do I upscale an image without losing quality?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Upload your JPG, PNG, or WebP image to OptiPress, choose 2× or 4× scale, select a colour profile (Vivid or HDR Plus for sharper results), and adjust the Detail Sharpening slider. OptiPress uses bicubic interpolation combined with an unsharp mask to recover edge clarity, producing noticeably sharper output than a standard resize."
              }
            },
            {
              "@type": "Question",
              "name": "Is OptiPress image upscaling free?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes — OptiPress Image Upscaler is completely free with no account, no daily limit, and no file-size cap enforced by the app. All processing happens locally in your browser."
              }
            },
            {
              "@type": "Question",
              "name": "What is the difference between 2x and 4x upscaling?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "2× upscaling doubles each dimension (4× total pixels), suitable for web and social media. 4× upscaling quadruples each dimension (16× total pixels), ideal for large-format printing and high-resolution displays."
              }
            }
          ]
        }
      };
    } else if (currentPage === 'pdf-to-word') {
      title = 'Free PDF to Word Converter — OCR Scanned PDF to DOCX | OptiPress';
      description = 'Convert PDFs to editable Microsoft Word files locally in your browser. Automatic layout reconstruction and high-accuracy Tesseract OCR for scanned pages. 100% private, zero server uploads.';
    } else if (currentPage === 'pdf-to-jpg') {
      title = 'Free PDF to JPG Converter — Convert PDF Pages & Extract Photos | OptiPress';
      description = 'Convert PDF pages into high-resolution JPG images or extract embedded photos directly inside your browser. Offline execution, zero uploads, custom quality settings.';
    } else if (currentPage === 'images-to-pdf') {
      title = 'Free Images to PDF Converter — Convert JPG, PNG, WEBP to PDF | OptiPress';
      description = 'Convert JPG, PNG, GIF, and WEBP images to PDF locally in your browser. Reorder pages, set margin, page size and orientation. 100% private, zero uploads.';
    } else if (currentPage === 'esign-pdf') {
      title = 'Free E-Sign PDF — Sign PDF Documents Online | OptiPress';
      description = 'Draw, type, or upload your signature to sign PDF pages instantly in your browser. 100% private, client-side execution, zero server uploads.';
    } else if (currentPage === 'video-to-gif') {
      title = 'Free Video to GIF Converter — Trim & Convert Clips | OptiPress';
      description = 'Convert MP4, WebM, or MOV video clips into animated GIFs in your browser. Trim duration, adjust frame rate (FPS), scale resolution, and select colors offline. 100% private.';
    } else if (currentPage === 'video-compressor') {
      title = 'Free Video Compressor — Reduce Video File Size Online | OptiPress';
      description = 'Reduce video file size offline using hardware-accelerated browser encoders. Set custom resolution, bitrate, or use balanced presets. 100% private.';
    } else if (currentPage === 'video-trimmer') {
      title = 'Free Video Trimmer & Cutter — Trim Video Online | OptiPress';
      description = 'Trim or cut your video clips locally in your browser. Select custom start/end points with millisecond precision, keep or cut selection. 100% private.';
    } else if (currentPage === 'video-to-mp3') {
      title = 'Free Extract Audio — Convert Video to MP3 & WAV | OptiPress';
      description = 'Extract the audio track from any MP4, MOV, or WebM video offline. Instantly download high-quality lossless WAV files or compressed audio tracks. 100% private.';
    } else if (currentPage === 'video-subtitles') {
      title = 'Free Subtitle Burner — Add Subtitles to Video | OptiPress';
      description = 'Upload SRT or WebVTT captions and burn subtitles directly into your video file. Adjust text size, font color, outline stroke and backdrop. 100% private.';
    } else if (currentPage === 'audio-compressor') {
      title = 'Free Audio Compressor — Resample & Reduce Audio File Size | OptiPress';
      description = 'Compress audio files offline. Downmix stereo to mono, reduce sample rates, or set custom encoding bitrates in your browser. 100% private.';
    } else if (currentPage === 'audio-converter') {
      title = 'Free Audio Converter — Convert MP3, WAV, M4A Offline | OptiPress';
      description = 'Convert batch of audio files into WAV or compressed audio. Fast, local encoding in your browser with zero server latency. 100% private.';
    } else if (currentPage === 'audio-trimmer') {
      title = 'Free Audio Trimmer & Cutter — Slice Songs & Ringtones | OptiPress';
      description = 'Trim and cut audio files visually with amplitude waveform displays. Instant buffer-slicing for lossless WAV or compressed M4A ringtones. 100% private.';
    } else if (currentPage === 'noise-remover') {
      title = 'Free Podcast Noise Remover — On-Device Audio Cleaner | OptiPress';
      description = 'Remove background hiss, wind hum, and room noise from voice recordings offline. Uses high-pass filters and dynamic soft-knee noise gates. 100% private.';
    } else if (currentPage === 'json-formatter') {
      title = 'Free JSON Formatter & Validator — Beautify, Minify, Sort Keys | OptiPress';
      description = 'Format, validate, and minify JSON data instantly in your browser. Supports JSON Lines, alphabetical key sorting, and syntax highlighting. 100% private.';
    } else if (currentPage === 'base64') {
      title = 'Free Base64 Encoder / Decoder — Text & File | OptiPress';
      description = 'Encode text and files to Base64 or decode Base64 strings back to binary. Supports URL-safe variants and data URL schemes. 100% offline.';
    } else if (currentPage === 'regex-tester') {
      title = 'Free Regex Tester — Live Match Highlighting & Capture Groups | OptiPress';
      description = 'Write and test regular expressions with instant match highlighting, capture group extraction, and JavaScript flag controls. 100% offline.';
    } else if (currentPage === 'url-encoder') {
      title = 'Free URL Encoder / Decoder — Percent-Encoding & Query Editor | OptiPress';
      description = 'Encode and decode URLs with encodeURI or encodeURIComponent. Parse and edit query string parameters interactively. 100% offline.';
    } else if (currentPage === 'jwt-decoder') {
      title = 'Free JWT Decoder — Inspect Token Header, Payload & Signature | OptiPress';
      description = 'Decode JSON Web Tokens into color-coded header, payload, and signature sections. Auto-translates timestamps and checks expiration. 100% offline.';
    }

    document.title = title;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo', 'optipress');
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);
  }, [currentPage]);

  // Helper to add toast
  const addToast = (type: 'success' | 'error' | 'info', title: string, desc?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, desc }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Handle files selected from Compressor
  const handleFilesSelected = (files: File[]) => {
    const newItems: QueueItem[] = files.map((file) => {
      const id = Math.random().toString(36).substring(2, 9);
      return {
        id,
        file,
        status: 'pending',
        progress: 0,
        originalSize: file.size,
        originalPreviewUrl: URL.createObjectURL(file),
      };
    });

    setItems((prev) => [...prev, ...newItems]);
  };

  // Process the compression queue sequentially
  useEffect(() => {
    const pendingItem = items.find((item) => item.status === 'pending');
    
    // If no pending items or we are already compressing an item, stop
    if (!pendingItem || compressingIdRef.current) return;

    // Lock compression for this item ID
    compressingIdRef.current = pendingItem.id;

    // Set item status to compressing
    setItems((prev) =>
      prev.map((item) =>
        item.id === pendingItem.id ? { ...item, status: 'compressing', progress: 0 } : item
      )
    );

    const runCompression = async () => {
      try {
        const { compressedFile, actualQuality, convertedFormat } = await compressImageFile(pendingItem.file, {
          quality: quality === 'auto' ? 'auto' : quality / 100,
          targetFormat: targetFormat,
          onProgress: (progress) => {
            setItems((prev) =>
              prev.map((item) =>
                item.id === pendingItem.id ? { ...item, progress } : item
              )
            );
          },
        });

        const originalSize = pendingItem.originalSize;
        const compressedSize = compressedFile.size;
        const savingsPercent = Math.max(0, ((originalSize - compressedSize) / originalSize) * 100);

        setItems((prev) => {
          // Double check the item still exists in the queue before updating
          const exists = prev.some((item) => item.id === pendingItem.id);
          if (!exists) return prev;

          return prev.map((item) =>
            item.id === pendingItem.id
              ? {
                  ...item,
                  status: 'completed',
                  progress: 100,
                  compressedFile,
                  compressedSize,
                  compressedPreviewUrl: URL.createObjectURL(compressedFile),
                  savingsPercent,
                  actualQuality,
                  convertedFormat,
                }
              : item
          );
        });

        // Release the lock
        compressingIdRef.current = null;
      } catch (err) {
        console.error('Queue compression error:', err);
        setItems((prev) => {
          const exists = prev.some((item) => item.id === pendingItem.id);
          if (!exists) return prev;

          return prev.map((item) =>
            item.id === pendingItem.id
              ? { ...item, status: 'error', progress: 0, errorMsg: 'Failed to compress' }
              : item
          );
        });
        addToast('error', 'Compression Failed', `Could not compress ${pendingItem.file.name}`);
        
        // Release the lock
        compressingIdRef.current = null;
      }
    };

    runCompression();
  }, [items, quality, targetFormat]);

  // Handle re-triggering compression when quality or format changes
  const [debouncedParams, setDebouncedParams] = useState({ quality, targetFormat });

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedParams({ quality, targetFormat });
    }, 400);

    return () => clearTimeout(handler);
  }, [quality, targetFormat]);

  useEffect(() => {
    // If we have items, reset completed items to pending so they re-compress with new settings
    setItems((prev) =>
      prev.map((item) => {
        // Clean up old compressed URLs to prevent memory leak
        if (item.compressedPreviewUrl) {
          URL.revokeObjectURL(item.compressedPreviewUrl);
        }
        return {
          ...item,
          status: 'pending',
          progress: 0,
          compressedFile: undefined,
          compressedSize: undefined,
          compressedPreviewUrl: undefined,
          savingsPercent: undefined,
          errorMsg: undefined,
        };
      })
    );
    compressingIdRef.current = null; // Clear current compression locks!
    if (items.length > 0) {
      addToast('info', 'Updating Queue', 'Re-compressing images with new settings.');
    }
  }, [debouncedParams.quality, debouncedParams.targetFormat]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      items.forEach((item) => {
        if (item.originalPreviewUrl) URL.revokeObjectURL(item.originalPreviewUrl);
        if (item.compressedPreviewUrl) URL.revokeObjectURL(item.compressedPreviewUrl);
      });
    };
  }, []);

  // Download Individual Image
  const handleDownload = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item && item.compressedFile && item.compressedPreviewUrl) {
      const link = document.createElement('a');
      link.href = item.compressedPreviewUrl;
      link.download = item.compressedFile.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('success', 'Download Started', `Downloading ${item.compressedFile.name}`);
    }
  };

  // Remove individual item
  const handleRemove = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (item) {
      if (item.originalPreviewUrl) URL.revokeObjectURL(item.originalPreviewUrl);
      if (item.compressedPreviewUrl) URL.revokeObjectURL(item.compressedPreviewUrl);
      
      // If we are currently displaying this item in comparison, close it
      if (activeCompareItem?.id === id) {
        setActiveCompareItem(null);
      }
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  // Clear all items
  const handleClearAll = () => {
    items.forEach((item) => {
      if (item.originalPreviewUrl) URL.revokeObjectURL(item.originalPreviewUrl);
      if (item.compressedPreviewUrl) URL.revokeObjectURL(item.compressedPreviewUrl);
    });
    setItems([]);
    setActiveCompareItem(null);
    addToast('info', 'Queue Cleared', 'All images removed.');
  };

  // Download all completed as ZIP
  const handleDownloadAll = async () => {
    const completed = items.filter((item) => item.status === 'completed');
    if (completed.length === 0) return;

    setIsDownloadingAll(true);
    const zip = new JSZip();

    try {
      completed.forEach((item) => {
        if (item.compressedFile) {
          zip.file(item.compressedFile.name, item.compressedFile);
        }
      });

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipUrl = URL.createObjectURL(zipBlob);

      const link = document.createElement('a');
      link.href = zipUrl;
      link.download = `optipress_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Revoke zipUrl after short delay
      setTimeout(() => URL.revokeObjectURL(zipUrl), 60000);
      addToast('success', 'ZIP Downloaded', 'Successfully bundled and saved all compressed images.');
    } catch (err) {
      console.error('ZIP compilation error:', err);
      addToast('error', 'ZIP Failed', 'Could not compile images into ZIP.');
    } finally {
      setIsDownloadingAll(false);
    }
  };

  return (
    <div className="app-container">
      {/* 3D Ambient Blur Glows in Background */}
      <div className="ambient-glow-wrapper">
        <div className="ambient-glow-bubble ambient-glow-bubble-1" />
        <div className="ambient-glow-bubble ambient-glow-bubble-2" />
        <div className="ambient-glow-bubble ambient-glow-bubble-3" />
      </div>

      {/* Navbar */}
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      {/* Main Content Area */}
      <main className={`main-content ${(currentPage === 'compressor' || currentPage === 'upscaler' || currentPage === 'bg-remover' || currentPage === 'qr-code' || currentPage === 'converter' || currentPage === 'svg-optimizer' || currentPage === 'exif-stripper' || currentPage === 'meme-maker' || currentPage === 'image-resizer' || currentPage === 'gif-maker' || currentPage === 'watermark-adder' || currentPage === 'ai-denoiser' || currentPage === 'palette-extractor' || currentPage === 'collage-maker' || currentPage === 'password-gen' || currentPage === 'color-palette-gen' || currentPage === 'barcode-gen' || currentPage === 'favicon-gen' || currentPage === 'pdf-compressor' || currentPage === 'pdf-merge' || currentPage === 'pdf-split' || currentPage === 'pdf-to-word' || currentPage === 'pdf-to-jpg' || currentPage === 'images-to-pdf' || currentPage === 'esign-pdf' || currentPage === 'video-to-gif' || currentPage === 'video-compressor' || currentPage === 'video-trimmer' || currentPage === 'video-to-mp3' || currentPage === 'video-subtitles' || currentPage === 'audio-compressor' || currentPage === 'audio-converter' || currentPage === 'audio-trimmer' || currentPage === 'noise-remover' || currentPage === 'json-formatter' || currentPage === 'base64' || currentPage === 'regex-tester' || currentPage === 'url-encoder' || currentPage === 'jwt-decoder') ? 'compressor-page-active' : ''}`}>
        {currentPage === 'home' ? (
          <Home onSelectTool={(tool) => handleNavigate(tool)} />
        ) : currentPage === 'upscaler' ? (
          <ImageUpscaler addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'bg-remover' ? (
          <BackgroundRemover addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'qr-code' ? (
          <QRCodeGenerator addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'converter' ? (
          <BatchConverter addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'svg-optimizer' ? (
          <SvgOptimizer addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'exif-stripper' ? (
          <ExifStripper addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'image-resizer' ? (
          <ImageResizer addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'gif-maker' ? (
          <GifMaker addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'watermark-adder' ? (
          <WatermarkAdder addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'collage-maker' ? (
          <PhotoCollageMaker addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'palette-extractor' ? (
          <ColorPaletteExtractor addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'ai-denoiser' ? (
          <PhotoDenoiser addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'meme-maker' ? (
          <MemeGenerator addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'password-gen' ? (
          <PasswordGenerator addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'color-palette-gen' ? (
          <ColorPaletteGenerator addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'barcode-gen' ? (
          <BarcodeGenerator addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'favicon-gen' ? (
          <FaviconGenerator addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'pdf-compressor' ? (
          <PdfCompressor addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'pdf-merge' ? (
          <MergePdf addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'pdf-split' ? (
          <SplitPdf addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'pdf-to-word' ? (
          <PdfToWord addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'pdf-to-jpg' ? (
          <PdfToJpg addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'images-to-pdf' ? (
          <ImagesToPdf addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'esign-pdf' ? (
          <ESignPdf addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'video-to-gif' ? (
          <VideoToGif addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'video-compressor' ? (
          <VideoCompressor addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'video-trimmer' ? (
          <VideoTrimmer addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'video-to-mp3' ? (
          <VideoToMp3 addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'video-subtitles' ? (
          <VideoSubtitles addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'audio-compressor' ? (
          <AudioCompressor addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'audio-converter' ? (
          <AudioConverter addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'audio-trimmer' ? (
          <AudioTrimmer addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'noise-remover' ? (
          <NoiseRemover addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'json-formatter' ? (
          <JsonFormatter addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'base64' ? (
          <Base64Tool addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'regex-tester' ? (
          <RegexTester addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'url-encoder' ? (
          <UrlEncoder addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : currentPage === 'jwt-decoder' ? (
          <JwtDecoder addToast={addToast} onNavigateHome={() => handleNavigate('home')} />
        ) : (
          <div className="animate-fade-in">
            {items.length === 0 ? (
              // Empty State: side-by-side hero + upload panel
              <div className="animate-fade-in">
                <div className="compressor-split-layout">
                  {/* Left: headline + chips + illustration */}
                  <div className="csl-left">
                    <span className="cp-eyebrow">
                      <Zap size={12} /> Free Image Compressor
                    </span>
                    <h1 className="cp-hero-title">
                      Compress Images.<br />
                      <span className="cp-gradient-text">Save Space.</span>
                    </h1>
                    <p className="cp-hero-desc">
                      Reduce JPG, PNG, and WebP files by up to 90% with zero quality loss.
                      Entirely local — your files never leave your browser.
                    </p>
                    <div className="cp-chip-row">
                      <span className="cp-chip cp-chip-blue"><TrendingDown size={12} /> Up to 90% smaller</span>
                      <span className="cp-chip cp-chip-green"><Lock size={12} /> Zero uploads</span>
                      <span className="cp-chip cp-chip-amber"><Zap size={12} /> Instant results</span>
                    </div>
                    <div className="csl-illus">
                      <HeroIllustration />
                    </div>
                  </div>

                  {/* Right: dropzone + settings */}
                  <div className="csl-right">
                    <div ref={compressorRef}>
                      <Compressor
                        onFilesSelected={handleFilesSelected}
                        addToast={addToast}
                        hasItems={false}
                      />
                    </div>
                    <ControlPanel
                      quality={quality}
                      setQuality={setQuality}
                      targetFormat={targetFormat}
                      setTargetFormat={setTargetFormat}
                      hasItems={true}
                    />
                  </div>
                </div>
                <Faq />
              </div>
            ) : (
              // Active State: full-width slim dropzone at top, split sidebar grid below
              <div className="animate-fade-in">
                {/* Slim dropzone full width */}
                <div ref={compressorRef} style={{ marginBottom: '1.5rem' }}>
                  <Compressor
                    onFilesSelected={handleFilesSelected}
                    addToast={addToast}
                    hasItems={true}
                  />
                </div>

                {/* Split grid */}
                <div className="workspace-layout-grid">
                  {/* Left Column: Results queue and FAQ */}
                  <div className="workspace-main-column">
                    <ResultsList
                      items={items}
                      onDownload={handleDownload}
                      onCompare={setActiveCompareItem}
                      onRemove={handleRemove}
                      onClearAll={handleClearAll}
                      onDownloadAll={handleDownloadAll}
                      isDownloadingAll={isDownloadingAll}
                    />
                    <Faq />
                  </div>

                  {/* Right Column: Sticky Settings Panel */}
                  <aside className="workspace-sidebar-column" style={{ position: 'sticky', top: '92px' }}>
                    <ControlPanel
                      quality={quality}
                      setQuality={setQuality}
                      targetFormat={targetFormat}
                      setTargetFormat={setTargetFormat}
                      hasItems={true}
                    />
                  </aside>
                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Comparison Modal Overlay */}
      {activeCompareItem && (
        <ComparisonModal
          item={activeCompareItem}
          onClose={() => setActiveCompareItem(null)}
        />
      )}

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
