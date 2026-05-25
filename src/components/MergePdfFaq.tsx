import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the PDF merger work?',
    answer: 'The merger combines multiple PDF files into a single document using pdf-lib, a browser-based PDF library. Each PDF\'s pages are copied sequentially into a new document in the order you arrange them. All processing happens entirely in your browser — your files are never uploaded to any server.',
  },
  {
    question: 'Is there a limit on how many PDFs I can merge?',
    answer: 'There is no hard limit. However, merging very large PDFs or many files with high-resolution pages may be slow as all processing happens in your browser\'s memory. For typical use (5–20 files), merging is fast and reliable.',
  },
  {
    question: 'Can I change the order of PDFs before merging?',
    answer: 'Yes. Drag and drop the PDF thumbnail cards in the grid to reorder them. The merged PDF will contain pages in exactly the order the cards appear — left to right, top to bottom.',
  },
  {
    question: 'Will the merged PDF preserve hyperlinks and annotations?',
    answer: 'Hyperlinks and annotations embedded in the original PDFs are preserved during merging. However, document-level bookmarks (table of contents / outlines) are not automatically combined — the merged document will not have a combined bookmark tree.',
  },
  {
    question: 'Can I merge password-protected PDFs?',
    answer: 'The merger attempts to open PDFs with the ignoreEncryption flag, which works for PDFs that have restrictions but no open-password. Strongly encrypted PDFs that require a password to open will fail with an error — remove the password before merging.',
  },
  {
    question: 'Is my data private?',
    answer: 'Completely. All merging happens in your browser using pdf-lib and PDF.js — two open-source JavaScript libraries. Your PDF files are never sent to any server. You can disconnect from the internet after the page loads and merging will still work.',
  },
];

export const MergePdfFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Merge PDF FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about merging PDFs in your browser.</p>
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
