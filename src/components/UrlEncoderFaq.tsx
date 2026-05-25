import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What is URL encoding (percent-encoding)?',
    answer: 'URL encoding replaces unsafe or reserved characters in a URL with a percent sign (%) followed by two hexadecimal digits representing the character\'s byte value. For example, a space becomes %20 and an ampersand becomes %26. This ensures URLs are transmitted correctly across the internet.',
  },
  {
    question: 'What is the difference between encodeURI and encodeURIComponent?',
    answer: 'encodeURI encodes a full URL but preserves characters that have special meaning in URLs (like ://?#&=). encodeURIComponent encodes everything except letters, digits, and a few safe characters (- _ . ~ ! * \' ( )), making it ideal for encoding individual query parameter values.',
  },
  {
    question: 'How does the Query Parameters editor work?',
    answer: 'Paste any URL with query parameters (e.g. https://example.com?name=John&age=30) and the tool will automatically parse the query string into an editable key-value grid. You can modify, add, or remove parameters, and the encoded URL is rebuilt live in the output field.',
  },
  {
    question: 'Is this tool safe to use with authentication tokens or API keys?',
    answer: 'Yes. All URL encoding and decoding operations run entirely in your browser. No data is transmitted to any server, so your tokens, keys, and sensitive parameters remain completely private.',
  },
];

export const UrlEncoderFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="URL Encoder FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about URL encoding and decoding.</p>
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
