import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'Is my JSON data secure when using this formatter?',
    answer: 'Yes, 100%. The formatting and validation happen entirely inside your browser using JavaScript. No data is sent to external servers, ensuring your sensitive configuration files, credentials, or API responses remain completely confidential and secure.',
  },
  {
    question: 'How does the live validation work?',
    answer: 'As you type or modify the JSON string, the tool parses it using standard JSON guidelines. If there are syntax errors, it pinpoints the exact line and character column where the error occurred and highlights it, helping you debug trailing commas, missing quotes, or unmatched brackets.',
  },
  {
    question: 'What are JSON Lines (JSONL) and does this tool support them?',
    answer: 'JSON Lines is a text format where each line is a valid JSON value. It is widely used for logs and large dataset exports. When you check the "Parse JSON Lines (JSONL)" option in the settings, the formatter processes each line individually and formats the entire document as a readable list of JSON objects.',
  },
  {
    question: 'Why would I want to sort keys alphabetically?',
    answer: 'Sorting JSON keys alphabetically makes it easier to visually compare two JSON structures or run file comparison (diff) tools. It standardizes the order of properties regardless of how they were originally generated.',
  },
];

export const JsonFormatterFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="JSON Formatter FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about formatting and validating JSON structures locally.</p>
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
