import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What types of watermarks can I add?',
    answer: 'OptiPress Watermark Adder supports two types: Text watermarks (custom text, font, size, and colour) and Logo/Image watermarks (upload a PNG, JPG, or SVG file as the stamp). Both types support opacity control, rotation, margin, and the choice of 9 fixed positions or a tiled repeat pattern across the entire image.',
  },
  {
    question: 'Does adding a watermark reduce image quality?',
    answer: 'The watermark is composited using the Canvas API and then exported at high quality (92% for JPEG, lossless for PNG). JPEG output will involve a single re-encode, which may introduce a very minor quality change indistinguishable to the eye. PNG files are exported losslessly. The original file is never modified — OptiPress creates a new output file.',
  },
  {
    question: 'How do I watermark multiple images at once?',
    answer: 'Drop or select any number of images and configure your watermark settings. Then click "Apply Watermark" — OptiPress processes every image sequentially in your browser. When done, download files individually or click "Download ZIP" to get all watermarked images in a single archive.',
  },
  {
    question: 'What does the Tile option do?',
    answer: 'When Tile is enabled, the watermark is repeated in a grid pattern across the entire image rather than stamped once at a specific corner or centre. This is commonly used for proof-of-ownership watermarks that are harder to crop out. The Rotation slider works with Tile to angle the repeated stamp diagonally.',
  },
  {
    question: 'How do I add a transparent logo watermark?',
    answer: 'Upload a PNG logo with a transparent background using the Logo / Image tab. The transparency in your PNG is preserved — OptiPress composites the logo directly onto the image. Set the Opacity slider below 100% to make the logo semi-transparent over the photo. For best results, use a white or light logo PNG on dark photos, or a dark logo on light photos.',
  },
  {
    question: 'Are my images uploaded to any server?',
    answer: 'No. All watermarking is performed entirely in your browser using the Canvas API. Your images, logo files, and output files are never sent to any server. Everything is processed locally in memory and the result is offered as a browser download. This makes OptiPress safe for confidential or sensitive photos.',
  },
  {
    question: 'Can I re-apply watermarks with different settings?',
    answer: 'Yes — simply adjust your settings and click "Apply Watermark" again. The button re-processes all images with the currently active settings, replacing the previous output. This lets you iterate on position, opacity, and size until the result looks right before downloading.',
  },
];

export const WatermarkAdderFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section wm-faq animate-fade-in-up" aria-label="Frequently asked questions about watermark adding">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="wm-faq-subtitle">Everything you need to know about adding watermarks to your images.</p>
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
