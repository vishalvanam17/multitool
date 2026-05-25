import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the E-Sign PDF tool work?',
    answer: 'The tool lets you draw, type, or upload a signature and visually place it anywhere on your document. When you compile the document, pdf-lib overlays the signature onto the target PDF pages at the exact coordinates and size you specify. All operations run 100% locally in your browser — your files are never uploaded to any server.',
  },
  {
    question: 'Is it safe to sign my sensitive documents here?',
    answer: 'Yes, completely safe. Unlike cloud-based PDF signers that require uploading files to external servers, OptiPress is offline-first. Your files, drawings, and signatures are processed entirely in your browser\'s memory. None of your data is sent to our servers or third parties.',
  },
  {
    question: 'What are the methods for creating a signature?',
    answer: 'You can create a signature in three ways: Draw (draw with your mouse, trackpad, or touch screen using black, blue, or red ink), Type (type your name and choose from multiple elegant cursive signature styles), or Upload (upload a pre-existing signature image — transparent PNGs are highly recommended).',
  },
  {
    question: 'Can I add multiple signatures or place them on different pages?',
    answer: 'Yes. Once you create a signature, it is saved in your sidebar palette. You can click or drag it to place it as many times as you want across any page in the PDF. Each placed signature block can be dragged, resized, or deleted independently.',
  },
  {
    question: 'Does signing a PDF lock it or flatten form fields?',
    answer: 'Yes. To secure the document and prevent unauthorized modifications to the placed signature, form fields are flattened during compilation. This merges interactive form fields and signatures directly into the page content, turning the PDF into a static document suitable for sharing.',
  },
  {
    question: 'Will my signature remain crisp when scaled?',
    answer: 'Yes. Drawn and typed signatures are generated at high resolution onto a canvas before being embedded as transparent PNG images. They remain sharp and clear when scaled up or down in size.',
  },
];

export const ESignPdfFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="E-Sign PDF FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about digitally signing PDFs locally.</p>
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
