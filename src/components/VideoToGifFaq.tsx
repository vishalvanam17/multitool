import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the Video to GIF Converter work?',
    answer: 'The converter uses your browser\'s native HTML5 video capability to read frames at your chosen rate (FPS) and size, then encodes them into a GIF89a animated image using a fast, client-side pairwise nearest-neighbor quantization algorithm. Everything runs 100% locally in your browser — no video data is ever sent to a server.',
  },
  {
    question: 'Are there any video size or length limits?',
    answer: 'Because encoding animated GIFs requires a significant amount of memory, we recommend keeping clips under 15–20 seconds. Extremely long or high-resolution videos (like 4K files) may cause your browser tab to lag or run out of memory. Trimming the video using our start and end sliders before conversion is highly recommended.',
  },
  {
    question: 'Which video formats are supported?',
    answer: 'Any video format supported by your web browser can be converted. This typically includes MP4 (H.264), WebM, and OGG formats. Specialized formats like MKV, AVI, or HEVC (H.265) may not load depending on whether your OS and browser have the required decoding codecs installed.',
  },
  {
    question: 'Can I speed up or slow down the output GIF?',
    answer: 'Yes! We offer speed controls ranging from 0.5x (slow motion) up to 2x (fast motion). The delay between frames is adjusted automatically so the animation plays at the correct speed you specify.',
  },
  {
    question: 'Why is the generated GIF file size so large?',
    answer: 'GIF is a legacy format created in 1987 that does not use modern temporal video compression. Every frame is stored as a full color-mapped image. To decrease file size, you can reduce the output resolution (e.g. 240px or 320px width), lower the Frame Rate (FPS) setting, or shorten the length of the video trim window.',
  },
  {
    question: 'Can I choose how many colors are in the GIF?',
    answer: 'Yes. You can select color limits from 32 colors up to 256 colors. Lower color depths reduce file sizes substantially, making it easier to share, while 256 colors provides the highest visual fidelity.',
  },
];

export const VideoToGifFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Video to GIF FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about converting videos to GIFs offline.</p>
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
