import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What type of noise does the denoiser remove?',
    answer: 'The AI Photo Denoiser targets three main noise types: sensor noise (random color speckles from high-ISO shooting), luminance grain (bright/dark dots from low-light photography), and JPEG compression artifacts (blockiness and color smearing). The "JPEG Artifacts" strength preset is specifically tuned for compression artifacts, while Light, Medium, and Strong target sensor and grain noise.',
  },
  {
    question: 'Which strength preset should I choose?',
    answer: 'Use "Light" for subtle grain on well-lit shots or when you want to preserve maximum texture. "Medium" is the best all-rounder for typical indoor and mobile photos. "Strong" works on heavily noisy high-ISO or dark shots — expect some softening of fine details. "JPEG Artifacts" is designed specifically for over-compressed photos: it removes blockiness and color smearing with a gentle, edge-preserving pass.',
  },
  {
    question: 'Will denoising blur or soften my photo?',
    answer: 'The bilateral filter used here is edge-preserving — it smooths noise only in uniform areas and maintains hard edges like text, hair, and building lines. However, any noise removal involves some trade-off with micro-detail. The Sharpening slider counteracts this: after denoising, it applies an unsharp mask to restore edge clarity without reintroducing noise.',
  },
  {
    question: 'Why does the Strong preset sometimes reduce the output resolution?',
    answer: 'Each preset applies a "maxDim" cap: Light caps at 1800px, Medium at 1600px, Strong at 1400px, JPEG at 1600px. This keeps processing time practical in the browser — the bilateral filter scales quadratically with pixel count. For Strong denoising on a 6000px image, the cap prevents a 30-second wait. The output dimensions are shown in the slider header after processing.',
  },
  {
    question: 'How long does denoising take?',
    answer: 'Processing time depends on image size and strength. A 1200×800px image takes roughly 2–4 seconds. A 1600×1200px image (the Medium preset cap) takes 5–10 seconds. The progress bar in the Denoise button updates in real time. Processing happens entirely in your browser on the main thread — the page may feel unresponsive during the pass, but it will complete.',
  },
  {
    question: 'Is my photo uploaded anywhere?',
    answer: 'No — denoising is 100% local. Your photo is loaded into an in-browser canvas, processed using JavaScript typed arrays, and written back to a canvas for export. Nothing ever leaves your device. There is no server, no account, and no file size reported to any analytics service.',
  },
  {
    question: 'What output format does the denoiser produce?',
    answer: 'The output format matches your input: JPEG photos are saved as JPEG (at 93% quality to preserve the denoised detail), and PNG photos are saved as lossless PNG. The filename gets a "-denoised" suffix so your original is not overwritten.',
  },
];

export const PhotoDenoiserFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section dn-faq animate-fade-in-up" aria-label="Frequently asked questions about AI photo denoising">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="dn-faq-subtitle">Everything you need to know about browser-based photo denoising.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div
              key={i}
              className={`faq-item ${open ? 'open' : ''}`}
              itemScope
              itemProp="mainEntity"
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
                style={{ maxHeight: open ? '500px' : '0' }}
                itemScope
                itemProp="acceptedAnswer"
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
