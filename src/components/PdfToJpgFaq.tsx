import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the PDF to JPG converter work?',
    answer: 'The converter operates entirely in your browser. When you select Page to JPG, it renders each page of your PDF on a high-resolution HTML5 canvas using pdfjs-dist and exports it as a JPEG image. When you select Extract Images, it scans the PDF\'s inner resources to find and extract embedded photos in their native dimensions. The results are packaged into a single ZIP file locally using JSZip.',
  },
  {
    question: 'What is the difference between converting pages to JPG and extracting images?',
    answer: 'Converting pages to JPG turns every page of the PDF into a separate image file, preserving all text, graphics, and layout exactly as they appear. Extracting images scans the document for embedded photos (like pictures inside a textbook or report) and extracts only those individual image assets at their original size, ignoring page margins and text.',
  },
  {
    question: 'Are my confidential documents uploaded to a server?',
    answer: 'No. OptiPress is built on a secure client-side architecture. All rendering, image extraction, and ZIP compression occur directly on your computer inside your browser session. Your documents never leave your machine, ensuring absolute data privacy.',
  },
  {
    question: 'What do the Normal, High, and Maximum quality settings mean?',
    answer: 'These settings control the resolution and quality of the output JPEG. Normal renders at a scale of 1.5 (~108DPI) and 80% JPEG quality, suitable for quick sharing. High renders at a scale of 2.2 (~158DPI) and 90% quality, suitable for standard reading. Maximum renders at a scale of 3.0 (~216DPI) and 95% quality, yielding ultra-sharp images ideal for zooming or printing.',
  },
  {
    question: 'Will I get a single image or a ZIP file?',
    answer: 'If your PDF contains only one page (or if only a single embedded image is extracted), it will download directly as a single .jpg file. If the output contains multiple pages or images, they will be bundled together and downloaded as a single .zip file containing all the individual JPEGs.',
  },
];

export const PdfToJpgFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="PDF to JPG FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about exporting PDF pages as JPEGs locally.</p>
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
