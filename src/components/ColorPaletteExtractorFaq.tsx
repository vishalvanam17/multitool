import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What algorithm is used to extract the palette?',
    answer: 'OptiPress uses k-means++ clustering on the image pixels. The image is first downsampled to at most 160×160px for speed, then k-means runs for up to 15 iterations to find stable cluster centroids. k-means++ initialization spreads the starting centroids across the color space, which avoids poor local minima and produces more representative colors compared to random initialization.',
  },
  {
    question: 'How many colors should I extract?',
    answer: 'For most photos, 6–8 colors captures the dominant palette without too much repetition. Simple graphics, illustrations, or flat-design images work well with 4–6 colors. Complex scenes with rich gradients (sunsets, forest canopies) may benefit from 10–12 to capture the full range. If nearby swatches look near-identical, reduce the count.',
  },
  {
    question: 'Why does the palette sometimes include near-identical shades?',
    answer: "k-means partitions color space into exactly k clusters. If the image has large areas of slightly different shades of the same hue (like a blue sky with gradient), multiple clusters will land in that region. Reduce the color count to merge them, or increase it to differentiate regions you care about. The algorithm is faithfully representing what's in the image.",
  },
  {
    question: 'Are the colors sorted in any particular order?',
    answer: "Yes — colors are sorted by dominance (highest pixel-count cluster first). The leftmost swatch is the color that covers the largest area of the image. This makes it easy to identify the primary, secondary, and accent tones of any photo at a glance.",
  },
  {
    question: 'What does clicking a swatch do?',
    answer: 'Clicking any swatch copies its HEX code to your clipboard. The swatch label briefly changes to "Copied!" to confirm. You can also copy all HEX codes at once, copy them as CSS custom property declarations (--color-1: #...; etc.), or download the full palette as a PNG swatch strip.',
  },
  {
    question: 'Can I extract colors from a PNG with transparency?',
    answer: 'Yes. Transparent pixels (alpha < 128) are automatically skipped during sampling. Only fully or mostly opaque pixels contribute to the palette. This means logos and icons with transparent backgrounds produce accurate palettes based solely on their visible colors.',
  },
  {
    question: 'Is my image uploaded anywhere?',
    answer: 'No. The entire process runs in your browser. The image is drawn to an off-screen canvas for pixel sampling, and all k-means computation happens in JavaScript on your device. No image data is ever sent to a server.',
  },
];

export const ColorPaletteExtractorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section cpe-faq animate-fade-in-up" aria-label="Frequently asked questions about color palette extraction">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="cpe-faq-subtitle">Everything you need to know about browser-based color palette extraction.</p>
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
