import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the visual Audio Trimmer work?',
    answer: 'The trimmer decodes your audio file into memory and calculates an amplitude envelope to render a visual waveform. When you select a range and export, it slices the raw float samples of the audio channels instantly. This creates a new audio file starting from your set start time up to the end time.',
  },
  {
    question: 'Is my audio uploaded to a server?',
    answer: 'No. The entire buffer slicing and rendering happen completely inside your web browser. Your private recordings or music files are never sent to any external server.',
  },
  {
    question: 'How fast is the trimming process?',
    answer: 'Since it operates directly on decoded sample arrays in-memory, exporting as a lossless WAV file is instantaneous and takes less than a fraction of a second. Exporting as a compressed WebM/M4A file records the slice in a silent background context at standard playback speed.',
  },
  {
    question: 'Can I use this tool to make mobile ringtones?',
    answer: 'Yes! Simply upload your song, select a segment under 30 seconds using the waveform handles, trim it, and download it as M4A (compatible with iPhone/iOS when renamed to .m4r) or WAV/MP3 (compatible with Android).',
  },
];

export const AudioTrimmerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Audio Trimmer FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about trimming and cutting audio files locally in your browser.</p>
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
