import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the live regex matching work?',
    answer: 'As you type your regular expression pattern and test string, the tool compiles the regex using JavaScript\'s built-in RegExp constructor and runs it against the test text. All matches are highlighted in real-time, and capture groups are extracted and displayed in a detailed matches table.',
  },
  {
    question: 'What regex flags are supported?',
    answer: 'The tool supports all standard JavaScript regex flags: g (global — find all matches), i (case-insensitive), m (multiline — ^ and $ match line boundaries), s (dotAll — . matches newlines), and u (unicode — enables full Unicode matching including surrogate pairs).',
  },
  {
    question: 'Why does my regex show an error?',
    answer: 'The most common causes are unescaped special characters (like parentheses, brackets, or backslashes), unmatched grouping constructs, or invalid quantifier syntax. The error message displayed below the pattern input will indicate exactly what the JavaScript engine could not parse.',
  },
  {
    question: 'Is this tool safe for testing against sensitive data?',
    answer: 'Yes. All regex compilation and matching runs entirely inside your browser. No text or patterns are sent to any server, ensuring your data stays completely private.',
  },
];

export const RegexTesterFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Regex Tester FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about testing regular expressions in your browser.</p>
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
