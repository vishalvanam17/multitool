import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What is Base64 encoding and why is it used?',
    answer: 'Base64 is a binary-to-text encoding scheme that converts binary data into an ASCII string. It is commonly used for embedding images inside CSS or HTML, transmitting binary data over text-based protocols like email (MIME), and storing complex data inside JSON or XML documents.',
  },
  {
    question: 'Is my data safe when using this tool?',
    answer: 'Absolutely. All encoding and decoding happens entirely inside your browser using JavaScript. No data is transmitted to any server — your files, text, and images remain 100% private and local on your device.',
  },
  {
    question: 'What is URL-Safe Base64?',
    answer: 'Standard Base64 uses the characters + and / which have special meaning in URLs. URL-Safe Base64 replaces + with - and / with _ to make the encoded string safe for use in URLs and query parameters without additional percent-encoding.',
  },
  {
    question: 'Can I encode large files?',
    answer: 'Yes, the tool reads files into memory using the browser FileReader API. However, very large files (over 100MB) may cause the browser tab to slow down due to memory constraints. For most practical use cases like images, documents, and config files, encoding is instant.',
  },
];

export const Base64ToolFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Base64 Tool FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about Base64 encoding and decoding in the browser.</p>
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
