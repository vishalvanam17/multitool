import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the Images to PDF converter work?',
    answer: 'The converter combines multiple image files into a single PDF document using pdf-lib, a browser-based PDF library. Each image is processed client-side, loaded into an offscreen canvas, normalized to JPEG format (preserving transparent backgrounds on white), and embedded as a page in the PDF. All processing happens entirely in your browser — your files are never uploaded to any server.',
  },
  {
    question: 'Which image formats are supported?',
    answer: 'We support all major image formats including JPG, JPEG, PNG, WEBP, GIF, and SVG files. Our offscreen canvas pipeline converts all incoming formats into high-quality JPEG bytes before embedding, ensuring universal compatibility and rendering inside the PDF reader.',
  },
  {
    question: 'Can I change page settings like size and margin?',
    answer: 'Yes. In the options sidebar, you can set the Page Size (Fit Image, A4, or US Letter), Margins (No Margin, Small Margin 20pt, or Big Margin 45pt), and Page Orientation (Portrait or Landscape). Note that when using "Fit Image", orientation is determined automatically by each image\'s native aspect ratio.',
  },
  {
    question: 'How do I reorder the images before converting?',
    answer: 'You can drag and drop the image thumbnail cards in the grid to rearrange their order. The resulting PDF will have pages in exactly the sequence shown in the grid, from top-left to bottom-right.',
  },
  {
    question: 'Is there a limit on how many images I can convert?',
    answer: 'There is no platform-imposed limit. However, because the conversion pipeline runs in your browser\'s memory, converting a very large number of high-resolution images (e.g. hundreds of megapixels) may be limited by your device\'s hardware capability.',
  },
  {
    question: 'Is my data private and secure?',
    answer: 'Completely. All file conversions are processed locally in your browser. None of your photos, images, or generated PDFs are ever sent to a server. You can verify this by turning off your internet connection after the page loads — the tool will work perfectly offline.',
  },
];

export const ImagesToPdfFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Images to PDF FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about converting images to PDF in your browser.</p>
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
