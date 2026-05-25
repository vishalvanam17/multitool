import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What is image upscaling and how does OptiPress do it?',
    answer: 'Image upscaling increases a photo\'s pixel dimensions — for example, doubling a 500×400 image to 1000×800. OptiPress uses high-quality bicubic interpolation via the HTML5 Canvas API, then applies a two-pass box-blur unsharp mask to recover edge sharpness and fine detail. All processing runs entirely in your browser — no AI cloud server is involved.'
  },
  {
    question: 'Can I upscale an image without losing quality?',
    answer: 'Yes. OptiPress\'s edge-sharpening algorithm identifies object boundaries and boosts contrast along edges, preventing the blurring that standard resize operations produce. The Vivid and HDR Plus color profiles further enhance perceived sharpness by boosting midtone contrast and saturation. Results are visibly crisper than a standard browser resize.'
  },
  {
    question: 'What is the difference between 2× and 4× upscaling?',
    answer: '2× upscaling doubles each dimension, producing 4× more total pixels (e.g., 800×600 → 1600×1200). 4× upscaling quadruples each dimension, creating 16× more pixels (800×600 → 3200×2400). Choose 2× for web and social media use, and 4× when preparing images for large-format printing or high-resolution displays.'
  },
  {
    question: 'What do Standard, Vivid, and HDR Plus color profiles do?',
    answer: 'Standard preserves the original color tones with no adjustments. Vivid applies a sine-curve contrast boost to all colour channels, enriching saturation and perceived depth — ideal for landscapes and product photos. HDR Plus adds a gamma midtone lift on top of the Vivid contrast curve, brightening shadows and creating a high-dynamic-range appearance without overexposing highlights.'
  },
  {
    question: 'Is my image private when I use OptiPress Upscaler?',
    answer: 'Completely private. OptiPress processes every image locally inside your browser tab using standard Web APIs. Your photo is never sent to any server, never stored in the cloud, and never leaves your device. You can even use it offline after the page has loaded.'
  },
  {
    question: 'What image formats and file sizes are supported?',
    answer: 'OptiPress Upscaler accepts JPEG, PNG, and WebP files up to 100 MB. Very large images (above 50 MB or 8000px on a side) may be slow to process because all computation happens on your device\'s CPU. The output file is saved in the same format as the input.'
  },
];

export const UpscalerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section up-faq animate-fade-in-up" aria-label="Frequently asked questions about image upscaling">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="up-faq-subtitle">Everything you need to know about free browser-based image upscaling.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div key={i} className={`faq-item ${open ? 'open' : ''}`}
              itemScope itemProp="mainEntity" itemType="https://schema.org/Question">
              <button className="faq-trigger" onClick={() => setOpenIndex(open ? null : i)} aria-expanded={open}>
                <span itemProp="name">{item.question}</span>
                <ChevronDown size={18} className="faq-chevron" />
              </button>
              <div className="faq-content-wrapper" style={{ maxHeight: open ? '500px' : '0' }}
                itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <div className="faq-content"><p itemProp="text">{item.answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
