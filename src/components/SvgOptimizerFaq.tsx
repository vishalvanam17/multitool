import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What does the SVG Optimizer remove?',
    answer: 'By default, OptiPress removes: XML declarations (<?xml...?>), DOCTYPE declarations, HTML comments, metadata/title/desc elements, editor-specific namespaces and attributes (Inkscape, Adobe Illustrator, Sketch, Serif/Affinity), empty <g> groups, and redundant default attribute values like opacity="1" or visibility="visible". Each of these can be toggled individually in the settings panel.',
  },
  {
    question: 'Will optimization change how my SVG looks?',
    answer: 'No. The optimizations applied are purely structural — they remove invisible data that has no effect on the rendered output. The SVG will display identically before and after optimization. The only exception is if you intentionally use IDs in your CSS or JavaScript; in that case, leave the "Remove IDs" option off (it is off by default).',
  },
  {
    question: 'Why are Inkscape and Illustrator SVGs so large?',
    answer: 'SVG editors embed large amounts of application metadata into the file: Inkscape stores its document settings in <sodipodi:namedview>, Adobe Illustrator stores grid settings and workspace data, and Sketch/Affinity embed font references and export settings. None of this data is needed for display. These namespaced elements and attributes are the primary target of the "Remove editor data" optimization, which alone can reduce file size by 30–60% on files exported from these tools.',
  },
  {
    question: 'What does numeric precision mean for SVGs?',
    answer: 'SVG path data uses floating-point numbers to describe curves and coordinates. Editors often export numbers with 6+ decimal places (e.g., "M 123.456789 456.123456") when 2–3 decimal places are indistinguishable to the human eye. Setting precision to 3 shortens these to "M 123.457 456.123", reducing file size while preserving visual fidelity. For icons and logos, a precision of 2 is usually sufficient. For precise technical diagrams, use 4–5.',
  },
  {
    question: 'Is it safe to remove the XML declaration and DOCTYPE?',
    answer: 'Yes, in virtually all modern usage. The XML declaration (<?xml version="1.0" encoding="UTF-8"?>) is required only in rare XML processing pipelines. The DOCTYPE is a legacy element never needed in modern SVGs. Both are completely ignored by web browsers and SVG renderers. Removing them is safe for SVGs used on the web, inline in HTML, or as app icons.',
  },
  {
    question: 'Can I paste the optimized SVG directly into HTML?',
    answer: 'Yes. Optimized SVGs from OptiPress are valid inline SVG. Click the copy button on any optimized file to copy the SVG code to your clipboard, then paste it directly into your HTML file between <body> tags. Inline SVG is ideal for icons and illustrations since it can be styled and animated with CSS.',
  },
  {
    question: 'What is the difference between minify and not minify?',
    answer: 'Minified SVG collapses all whitespace between tags into a single line, reducing file size slightly. Non-minified output keeps readable whitespace with line breaks between elements, which is better for manual editing. For production web use, always minify. For SVG files you plan to edit or inspect, leave minification off.',
  },
  {
    question: 'Does my SVG get uploaded anywhere?',
    answer: 'No. All optimization runs entirely in your browser using the DOM API and XMLSerializer — no data ever leaves your machine. Your SVG files, their content, and any paths or coordinates they contain are processed locally and only exist in your browser session. This makes OptiPress safe for confidential design files.',
  },
];

export const SvgOptimizerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section svgo-faq animate-fade-in-up" aria-label="Frequently asked questions about SVG optimization">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="svgo-faq-subtitle">How SVG optimization works and what each setting does.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div
              key={i}
              className={`faq-item ${open ? 'open' : ''}`}
              itemScope
              itemProp="mainEntity"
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
                style={{ maxHeight: open ? '500px' : '0' }}
                itemScope
                itemProp="acceptedAnswer"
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
