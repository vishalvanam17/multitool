import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the offline Audio Compressor work?',
    answer: 'The compressor loads your audio track and decodes its samples. If you choose "Lossless WAV", it resamples the audio and downmixes channels in memory to create a smaller WAV file instantly. If you choose "Compressed", it plays the audio silently through a Web Audio stream and encodes it at a lower bitrate (e.g. 64kbps) using the browser\'s native MediaRecorder API.',
  },
  {
    question: 'Is my audio file sent to any server?',
    answer: 'No. The entire compression process takes place 100% offline inside your browser\'s memory. Your audio is never uploaded to the internet, guaranteeing complete privacy.',
  },
  {
    question: 'What are the main compression settings?',
    answer: 'You can downmix Stereo to Mono (which instantly cuts the file size in half by removing the second channel) and reduce the sample rate (e.g. from 48kHz to 22.05kHz, which cuts size by another 54%). For compressed M4A/WebM files, you can also select the target encoding bitrate.',
  },
  {
    question: 'Why is WAV compression instant, but M4A/WebM compression takes time?',
    answer: 'WAV compression is a mathematical downsampling of PCM sample arrays which runs in-memory in less than a second. M4A/WebM compression requires running the browser\'s media encoder, which processes the audio stream at playback speed. We run the encoding silently in the background so you won\'t hear it.',
  },
];

export const AudioCompressorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Audio Compressor FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about compressing audio tracks locally in your browser.</p>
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
