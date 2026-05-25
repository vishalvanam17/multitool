import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does offline Video Trimming & Cutting work?',
    answer: 'The Video Trimmer loads your video file locally in your browser. When you click "Trim Video", it sets the playhead to your chosen start time and captures the frames rendered on an HTML5 Canvas up to the end time. It records this Canvas stream along with the audio track using the browser\'s native MediaRecorder API, saving it as a new trimmed video clip. Everything runs fully offline.',
  },
  {
    question: 'Are my videos uploaded to a server?',
    answer: 'No. The entire process takes place in your browser memory (client-side). Your video files never leave your computer, ensuring complete privacy, security, and fast extraction with zero bandwidth cost.',
  },
  {
    question: 'Why does the trimming process take some time?',
    answer: 'Because the MediaRecorder API captures the video stream in real-time, the trimming process takes as long as the duration of the trimmed segment (e.g., trimming a 10-second clip takes exactly 10 seconds). The video is played silently in the background while processing so it won\'t interrupt you.',
  },
  {
    question: 'What output formats are supported?',
    answer: 'The output container formats depend on your web browser. Chrome and Firefox support highly efficient WebM (VP8/VP9) formats, while Safari and iOS support MP4 (H.264). The tool auto-detects your browser\'s encoders and lists compatible formats automatically.',
  },
  {
    question: 'Can I trim videos down to millisecond accuracy?',
    answer: 'Yes. You can use the visual timeline slider for quick adjustments or use the numeric input boxes to set the start and end times with precision down to decimals of a second.',
  },
];

export const VideoTrimmerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Video Trimmer FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about trimming and cutting video clips locally in your browser.</p>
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
