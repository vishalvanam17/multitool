import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What files does the Favicon Generator produce?',
    answer: 'It generates a complete icon set: favicon.ico (16×16, 32×32, 48×48 combined), individual PNGs at 16, 32, 48, 96, 128, and 256px, apple-touch-icon.png (180×180 for iOS home screen), android-chrome-192x192.png and android-chrome-512x512.png (for PWA manifests), mstile-144x144.png (Windows tiles), and a site.webmanifest JSON file. Everything is bundled in a single ZIP download.',
  },
  {
    question: 'What image formats can I upload?',
    answer: 'Any image format your browser supports: PNG, JPG, JPEG, WebP, GIF, SVG, BMP, or AVIF. For best results use a square PNG with a transparent background — typically 512×512 or larger. The tool scales it down to all the required sizes automatically.',
  },
  {
    question: 'What is favicon.ico and why does it still matter?',
    answer: 'favicon.ico is the original browser tab icon format, supported since IE 5. Unlike PNG favicons, a single .ico file can contain multiple sizes (16, 32, 48px) so the OS and browser pick the sharpest version for each use case — browser tab, bookmark, desktop shortcut. Modern browsers also support PNG favicons, but favicon.ico is required for maximum compatibility, especially with older browsers and RSS readers.',
  },
  {
    question: 'What is the apple-touch-icon and when is it used?',
    answer: 'Apple touch icons (180×180px) are used when a user adds your website to their iPhone or iPad home screen. iOS uses this icon as the app tile — it is automatically rounded and given a gloss effect (on older iOS). If you do not provide one, iOS crops a screenshot of your page instead, which usually looks poor. Declare it in your HTML with <link rel="apple-touch-icon" href="/apple-touch-icon.png">.',
  },
  {
    question: 'How do I add the generated icons to my website?',
    answer: 'Place all the downloaded files in the root of your website. The ZIP includes an html-snippet.txt file with ready-to-paste <head> tags: favicon.ico for all browsers, favicon-32x32.png for modern browsers, apple-touch-icon.png for iOS, site.webmanifest for PWAs, and browserconfig.xml for Windows tiles. Copy and paste them directly into your HTML <head>.',
  },
  {
    question: 'Should I use a transparent background or a solid color?',
    answer: 'It depends on where the icon appears. Browser tabs render favicon.ico on a white or gray background, so transparent usually looks fine. Apple touch icons are displayed on a white background if transparent, which can look washed-out for light logos — use the background color picker to add a brand-colored background. For Windows tiles (mstile), a transparent background uses the system accent color.',
  },
  {
    question: 'Is my image uploaded to a server?',
    answer: 'No. All image processing happens entirely in your browser using the Canvas API. Your image is never transmitted to any server. The tool works fully offline once the page loads.',
  },
];

export const FaviconGeneratorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section fvg-faq animate-fade-in-up" aria-label="Favicon Generator FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="fvg-faq-subtitle">Everything you need to know about generating favicons and app icons in your browser.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div
              key={i}
              className={`faq-item ${open ? 'open' : ''}`}
              itemScope itemProp="mainEntity"
              itemType="https://schema.org/Question"
            >
              <button
                className="faq-trigger"
                onClick={() => setOpenIndex(open ? null : i)}
                aria-expanded={open}
              >
                <span itemProp="name">{item.question}</span>
                <ChevronDown size={18} className="faq-chevron" />
              </button>
              <div
                className="faq-content-wrapper"
                style={{ maxHeight: open ? '400px' : '0' }}
                itemScope itemProp="acceptedAnswer"
                itemType="https://schema.org/Answer"
              >
                <div className="faq-content">
                  <p itemProp="text">{item.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
