import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How is my privacy protected?',
    answer: 'OptiPress processes all image compression entirely in your browser using local Web Workers. Your files are never uploaded to any server. Your original and compressed images never leave your local machine, keeping your data 100% private.'
  },
  {
    question: 'What image formats are supported?',
    answer: 'We support standard web formats including JPEG, PNG, and WebP. You can compress individual images, convert between formats, or batch compress multiple images simultaneously.'
  },
  {
    question: 'Does the compression quality degrade my images?',
    answer: 'OptiPress uses intelligent lossy and lossless algorithms to reduce file sizes while maintaining maximum visual quality. You can use the compression slider to fine-tune the balance between file size and quality, and use the interactive "Compare" tool to verify details side-by-side.'
  },
  {
    question: 'Is there a limit to how many files I can upload?',
    answer: 'No. You can upload as many files as you like. However, because all processing is performed locally inside your browser tab, extremely large batches or files exceeding 50MB each may consume substantial memory. We recommend processing extremely large files in smaller batches.'
  },
  {
    question: 'How does the "Download All" option work?',
    answer: 'If you upload and compress multiple files, clicking "Download All" will instantly bundle all the compressed images into a single, standard .zip file directly within your browser. There is no waiting for a server to zip the files.'
  }
];

export const Faq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section cp-faq animate-fade-in-up" style={{ animationDelay: '0.2s' }} aria-label="Frequently asked questions about image compression">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="cp-faq-subtitle">Everything you need to know about browser-based image compression.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div key={i} className={`faq-item ${open ? 'open' : ''}`}
              itemScope itemProp="mainEntity" itemType="https://schema.org/Question">
              <button className="faq-trigger" onClick={() => setOpenIndex(open ? null : i)} aria-expanded={open}>
                <span itemProp="name">{item.question}</span>
                <ChevronDown size={18} className="faq-chevron" />
              </button>
              <div className="faq-content-wrapper" style={{ maxHeight: open ? '500px' : '0' }}
                itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <div className="faq-content"><p itemProp="text">{item.answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
