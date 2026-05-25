import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What barcode formats does this generator support?',
    answer: 'OptiPress Barcode Generator supports CODE-128 (any ASCII text), EAN-13 (13-digit product codes), UPC-A (12-digit retail), EAN-8 (8-digit compact), CODE-39 (alphanumeric), and ITF-14 (shipping containers). CODE-128 is the most flexible — it encodes any ASCII character and is ideal for internal labels and inventory.',
  },
  {
    question: 'What is a CODE-128 barcode and when should I use it?',
    answer: 'CODE-128 is a high-density 1D barcode that encodes the full ASCII character set including letters, numbers, and symbols. It is the best choice for custom internal labels, asset tracking, shipping labels, and any application where you control the data format. Unlike EAN or UPC, CODE-128 has no fixed length requirement.',
  },
  {
    question: 'How do I create an EAN-13 barcode for a product?',
    answer: 'Select EAN-13 from the format selector and enter your 13-digit GTIN number. The first 12 digits are your product code (country prefix + company prefix + item number), and the 13th is a check digit calculated automatically. If you enter only 12 digits, the check digit is appended for you. To get a registered GS1 company prefix, you must apply through your national GS1 member organization.',
  },
  {
    question: 'What is the difference between EAN-13 and UPC-A?',
    answer: 'UPC-A is a 12-digit format used primarily in North America for retail products. EAN-13 is the international standard (a superset of UPC-A) used worldwide — a UPC-A code is simply an EAN-13 with a leading zero. Modern barcode scanners at point-of-sale systems read both formats. Use UPC-A for US/Canadian retail and EAN-13 for global distribution.',
  },
  {
    question: 'Can I download the barcode for print use?',
    answer: 'Yes. Download as PNG for digital use (product listings, websites) or SVG for print and signage. The SVG is vector-based and stays perfectly sharp at any size — recommended for printing on labels, packaging, and retail shelf tags. The PNG is generated at 2× resolution for high-DPI screens.',
  },
  {
    question: 'Is my barcode data sent to a server?',
    answer: 'No. All barcode generation happens entirely in your browser using the Canvas API and pure JavaScript encoding. The text or product codes you enter are never transmitted to any server. The tool works fully offline once the page is loaded.',
  },
  {
    question: 'How do I set the bar height and quiet zone?',
    answer: 'Use the Height slider to adjust the bar height between 40–160px. The quiet zone (white margin on each side required by the barcode standard) is always included automatically — scanners require a minimum quiet zone of 10× the narrowest bar width. Reducing the quiet zone below spec can cause scan failures, so it is not configurable.',
  },
];

export const BarcodeGeneratorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section bcg-faq animate-fade-in-up" aria-label="Barcode Generator FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="bcg-faq-subtitle">Everything you need to know about generating barcodes in your browser.</p>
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
