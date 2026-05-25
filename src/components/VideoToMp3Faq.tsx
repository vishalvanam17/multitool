import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does browser-local Audio Extraction work?',
    answer: 'The tool reads your uploaded video file into local memory, decodes its audio track using the browser\'s native Web Audio API decoder, and writes the raw PCM audio samples into a high-quality audio file. Because this uses your browser\'s pre-compiled C++ decoding libraries, the process takes less than a second and runs 100% offline.',
  },
  {
    question: 'Is my audio uploaded to a server?',
    answer: 'No. The entire extraction and conversion happen on your own computer. Your files never touch the internet, offering complete privacy and offline usability.',
  },
  {
    question: 'What is the difference between WAV (Lossless) and compressed audio?',
    answer: 'WAV is a lossless, uncompressed audio format that preserves CD-quality sound exactly as it was encoded in the original video. It is processed instantly. Compressed formats (such as WebM or M4A/AAC) yield much smaller file sizes but discard some minor frequency data. We support both instant lossless WAV and compressed audio files.',
  },
  {
    question: 'Why is WAV extraction so fast compared to video compression?',
    answer: 'WAV extraction decodes the entire audio track block-by-block in-memory without playing it back in real-time. Since there are no frames to render to canvas and encode, it completes in a fraction of a second, whereas video compression is limited by real-time playback speeds.',
  },
];

export const VideoToMp3Faq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Audio Extractor FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about extracting audio tracks from videos offline.</p>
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
