import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does offline Subtitle Burning work?',
    answer: 'The subtitle burner loads your video file and parses your uploaded subtitle file (SRT or VTT) locally. When you click "Burn Subtitles", it renders the video frame-by-frame onto a canvas and overlays the active subtitle text with your customized styles (size, outline, background). It records this composite stream and the audio using the browser\'s native MediaRecorder API to produce a final video file with hardcoded subtitles.',
  },
  {
    question: 'What subtitle formats are supported?',
    answer: 'We support standard SubRip (.srt) and WebVTT (.vtt) caption file formats. Both formats are parsed in the browser and can be edited directly inside our visual editor list before burning.',
  },
  {
    question: 'Can I edit the subtitles inside the tool?',
    answer: 'Yes! The workspace features an interactive subtitle timeline editor in the sidebar. You can edit the text of any line, adjust start/end timestamps down to milliseconds, delete caption lines, or add new subtitles from scratch.',
  },
  {
    question: 'Is my privacy protected?',
    answer: 'Yes. The entire video rendering, text overlay, and encoding happen in your web browser\'s memory. Your video file and subtitle tracks are never uploaded to any remote servers.',
  },
  {
    question: 'How can I customize the appearance of subtitles?',
    answer: 'You can adjust the font size, text color, outline (stroke) color, and background shadow box opacity in the settings panel to make sure captions remain readable on any video backdrop.',
  },
];

export const VideoSubtitlesFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Subtitle Burner FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about editing and burning subtitles into video files locally in your browser.</p>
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
