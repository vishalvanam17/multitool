import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How do I create a collage?',
    answer: 'Drop or select multiple photos on the upload screen — they are added to the collage immediately. Then choose a layout from the 10 presets in the settings panel, adjust the gap and background color to your taste, and click Download to save the finished collage as a high-resolution JPEG.',
  },
  {
    question: 'Can I change the order of photos in the collage?',
    answer: 'Yes. The photo strip below the canvas shows all your loaded images in numbered order. Drag any thumbnail left or right to reorder it — the collage canvas updates instantly. The slot number on each thumbnail tells you which cell in the layout that photo fills.',
  },
  {
    question: 'What happens if I have more photos than slots in the layout?',
    answer: 'Extra photos remain in your photo strip but are not drawn on the canvas — they are dimmed to indicate they are unused. If you switch to a layout with more cells, the extra photos fill the new slots automatically. No photo is ever deleted when you change layouts.',
  },
  {
    question: 'What resolution is the downloaded collage?',
    answer: 'Output resolution depends on the aspect ratio you choose: Square (1200×1200px), Landscape 4:3 (1600×1200px), Portrait 3:4 (1200×1600px), and Widescreen 16:9 (1920×1080px). All sizes are suitable for print at small-to-medium sizes and crisp for digital use. The file is saved as JPEG at 95% quality.',
  },
  {
    question: 'What does the Gap slider control?',
    answer: 'Gap sets the space (in pixels, at output resolution) between photos and between photos and the canvas edge. At Gap = 0 photos fill the entire canvas with no borders. Increasing the gap adds breathing room between cells and shows the background color between photos — useful for a clean framed look.',
  },
  {
    question: 'Can I add more photos after I start?',
    answer: 'Yes. Click the "+" button at the end of the photo strip, or drag and drop more images directly onto the canvas area. New photos are appended to the end of the strip and fill any empty slots in the current layout.',
  },
  {
    question: 'Are my photos uploaded to any server?',
    answer: 'No. All collage creation happens entirely in your browser using the Canvas API. Your photos are loaded into browser memory, drawn to an off-screen canvas for the download, and never sent to any server. You can use OptiPress Photo Collage Maker with no internet connection after the page loads.',
  },
];

export const PhotoCollageMakerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section pcm-faq animate-fade-in-up" aria-label="Frequently asked questions about photo collage maker">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pcm-faq-subtitle">Everything you need to know about making photo collages in your browser.</p>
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
