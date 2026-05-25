import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the on-device Podcast Noise Remover work?',
    answer: 'The noise remover runs completely in your web browser. It decodes your audio file and routes the signals through multiple digital signal processing (DSP) nodes: a Low-Cut High-Pass filter (which cuts low-frequency air conditioner rumble), a High-Cut Low-Pass filter (which cuts high-frequency line hiss), and an Envelope Noise Gate (which silences the sound during speech pauses). These run inside an OfflineAudioContext, rendering the results instantly.',
  },
  {
    question: 'Is my voice data sent to a server?',
    answer: 'No. The entire process takes place in your local browser memory. Your voice recordings, podcast files, or music tracks are never uploaded to the internet, providing absolute confidentiality.',
  },
  {
    question: 'What is a Noise Gate threshold?',
    answer: 'A Noise Gate sets a threshold level (in decibels, e.g. -40dB). Any audio signal whose volume level falls below this threshold is automatically muted or heavily attenuated. This effectively eliminates background hum, breath sounds, and ambient room noise when you are not speaking.',
  },
  {
    question: 'How do Low-Cut and High-Cut filters help?',
    answer: 'Low-Cut filters remove very low frequencies (below 80-120Hz) which contain microphone handling thumps, wind rumble, and heating/ventilation hums. High-Cut filters cut frequencies above 8000Hz, removing hiss and electrical whistles without affecting the clarity of human speech.',
  },
];

export const NoiseRemoverFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Podcast Noise Remover FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about removing background noise from audio clips locally in your browser.</p>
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
