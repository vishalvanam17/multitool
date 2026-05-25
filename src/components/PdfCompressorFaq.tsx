import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the PDF compressor work?',
    answer: 'The compressor renders each page of your PDF to a canvas, then re-encodes the pages as JPEG images at the selected quality level, and assembles them into a new PDF using pdf-lib. This gives 40–80% file size reductions for typical PDFs. All processing happens entirely in your browser — your files are never uploaded.',
  },
  {
    question: 'Which compression level should I choose?',
    answer: 'Use Recommended for most PDFs — it gives excellent compression with good visual quality, making it ideal for email attachments and sharing. Use Extreme when file size is the only priority (e.g. upload limits) and quality loss is acceptable. Use Less Compression when the PDF contains fine details, charts, or small text that must remain crisp.',
  },
  {
    question: 'Will my text still be selectable after compression?',
    answer: 'No. This compressor works by rendering each page as a JPEG image and rebuilding the PDF from those images. Text, links, and vector elements are rasterized into the image. If you need to keep text selectable, use a server-side tool like Ghostscript or Adobe Acrobat\'s built-in compressor, which can re-compress embedded images while preserving the document structure.',
  },
  {
    question: 'Why is the compressed file sometimes larger than the original?',
    answer: 'Some PDFs are already well-optimised — for example, PDFs containing only text and simple vector graphics compress very efficiently in their original form. Re-rendering as JPEG images can add overhead for these files. The tool shows you before and after sizes so you can decide whether to keep the compressed version.',
  },
  {
    question: 'Can I compress multiple PDFs at once?',
    answer: 'Yes. You can upload multiple PDF files at once — drop them all into the upload area or select multiple files from the file browser. Each PDF is compressed sequentially using the same selected compression level. Download each file individually or download all compressed PDFs as a ZIP.',
  },
  {
    question: 'Is my PDF data private?',
    answer: 'Yes, completely. All PDF rendering and compression happens in your browser using PDF.js and pdf-lib — two open-source JavaScript libraries. Your PDF files are never transmitted to any server. You can even disconnect from the internet after the page loads and compression will continue to work.',
  },
  {
    question: 'What PDF features are preserved after compression?',
    answer: 'Page dimensions and layout are preserved exactly. Annotations, form fields, hyperlinks, bookmarks, and embedded fonts are removed since pages are converted to images. The resulting PDF is ideal for archiving, emailing, or uploading — but not for forms or documents where interactivity is needed.',
  },
];

export const PdfCompressorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfc-faq animate-fade-in-up" aria-label="PDF Compressor FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfc-faq-subtitle">Everything you need to know about compressing PDFs in your browser.</p>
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
