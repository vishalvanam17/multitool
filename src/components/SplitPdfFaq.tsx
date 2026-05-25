import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the browser-based PDF splitter work?',
    answer: 'The PDF splitter parses your document locally in your browser using pdfjs-dist. When you select a range or specific pages to extract, it uses pdf-lib to isolate those page buffers and assemble them into new, independent PDF files. All operations run client-side; no data is ever uploaded to external servers.',
  },
  {
    question: 'What is the difference between "Split by Range" and "Extract Pages"?',
    answer: '"Split by Range" allows you to define page ranges (e.g. Range 1: pages 1-3, Range 2: pages 4-5) to export separate files, or slice in blocks of equal page counts. "Extract Pages" allows you to select custom individual pages visually or via a list (e.g., 1, 3, 5-8) to either extract them as single-page files or merge them into a single PDF.',
  },
  {
    question: 'Is my confidential data private when splitting PDFs?',
    answer: 'Yes, 100% private. All processing, parsing, rendering, and exporting of the pages occurs directly in your local browser session. You can even load this website, disconnect your Wi-Fi, and split your PDFs fully offline. Your confidential documents never leave your machine.',
  },
  {
    question: 'Is there a page count or file size limit for splitting?',
    answer: 'There is no built-in file size limit or page cap. However, because everything is computed inside your browser\'s memory, processing very large PDFs (e.g. hundreds of megabytes or thousands of pages) depends on your device\'s hardware capability and may temporarily cause lag.',
  },
  {
    question: 'Can I split password-protected or encrypted PDF documents?',
    answer: 'OptiPress opens PDFs with ignoreEncryption enabled, allowing you to split files with printing or editing restrictions. However, if the PDF is strongly encrypted with an open-password (requiring a password to view the content), you must remove the password before uploading it for splitting.',
  },
];

export const SplitPdfFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Split PDF FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about splitting and extracting PDF pages locally.</p>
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
