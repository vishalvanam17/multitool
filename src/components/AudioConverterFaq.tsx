import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the offline Audio Converter work?',
    answer: 'The converter decodes your uploaded audio files locally using the browser\'s built-in Web Audio API decoding engine. It then structures the decoded buffer data into your selected target format (such as WAV or M4A) and downloads the results. The entire process runs locally in-browser without sending your data to any remote server.',
  },
  {
    question: 'Which formats are supported for conversion?',
    answer: 'You can convert from almost any input audio container (MP3, WAV, M4A, OGG, AAC, FLAC) into standard output containers like WAV (Lossless PCM) or browser-supported compressed containers (M4A/AAC or WebM/Opus) depending on your device. The converter dynamically detects what encoders your browser supports.',
  },
  {
    question: 'Does the tool support batch conversion?',
    answer: 'Yes! You can select or drop multiple audio files at once. You can customize the target format for the entire batch and download all converted tracks individually or as a single compiled ZIP archive.',
  },
  {
    question: 'Why are some files converted instantly while others take time?',
    answer: 'Converting to WAV (Lossless) is instantaneous because it just writes the PCM samples into a binary buffer. Converting to M4A/WebM uses the browser\'s media recorder, which records the stream at normal playback speed. Muted audio ensures conversions run silently in the background.',
  },
];

export const AudioConverterFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Audio Converter FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about converting audio formats locally in your browser.</p>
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
