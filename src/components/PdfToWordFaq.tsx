import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the PDF to Word converter work?',
    answer: 'The converter operates entirely in your browser. For standard, digitally generated PDFs, it extracts the selectable text character blocks using pdfjs-dist and rebuilds paragraphs. For scanned files or images, it renders the pages onto a high-resolution canvas and runs on-device OCR using Tesseract.js to extract the text. The parsed text is then compiled into a valid Word document (.docx) using JSZip.',
  },
  {
    question: 'What is the difference between standard text extraction and OCR?',
    answer: 'Standard text extraction is extremely fast, 100% offline, and works on digital PDFs that already have selectable text. OCR (Optical Character Recognition) is required for scanned documents or PDFs created from photographs. OCR analyzes the pixels of the page images to mathematically recognize characters, allowing you to convert scanned text into editable paragraphs.',
  },
  {
    question: 'Are my confidential documents uploaded to a server?',
    answer: 'No. OptiPress is a client-side platform. All conversions, including text extraction, canvas page rendering, and Tesseract OCR recognition occur directly on your computer inside your browser session. Your document data is never sent to any server, keeping your private documents completely secure.',
  },
  {
    question: 'Can I perform OCR in other languages?',
    answer: 'Yes. The OCR engine defaults to English but is compatible with multiple standard languages. Tesseract.js automatically downloads the required language data model files dynamically when you trigger the conversion in Spanish, French, or German, and caches them locally for subsequent runs.',
  },
  {
    question: 'Will the output DOCX preserve the exact original layout and images?',
    answer: 'This browser-based utility is designed to extract text paragraphs and compile them cleanly into editable Microsoft Word (.docx) paragraphs. While it preserves text headings, linebreaks, and spacing, it does not currently attempt to reconstruct complex PDF columns, tables, float overlays, or extract embedded images. It is optimized for retrieving editable text fields.',
  },
];

export const PdfToWordFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="PDF to Word FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about converting PDFs to Word documents locally.</p>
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
