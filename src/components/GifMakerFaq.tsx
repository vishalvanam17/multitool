import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What image formats can I use to create a GIF?',
    answer: 'OptiPress GIF Maker accepts JPG, PNG, WebP, and any other browser-decodable image format. Each image is decoded to raw pixel data via the Canvas API before encoding — so format does not matter as long as your browser can open it.',
  },
  {
    question: 'Is there a limit on the number of frames?',
    answer: 'There is no hard cap, but GIF files grow roughly linearly with frame count. For smooth web animations, 10–30 frames is a good range. Very long sequences (100+ frames) will produce large files (several MB) and may take a few seconds to encode.',
  },
  {
    question: 'What does the Max Width setting do?',
    answer: 'Max Width scales all frames down proportionally so that no frame exceeds the specified width. Smaller frames produce smaller GIF files and encode faster. Setting it to "Original" preserves the source image dimensions.',
  },
  {
    question: 'What is Frame Delay?',
    answer: 'Frame delay controls how long each frame is shown before advancing to the next one. 100 ms (10 fps) is the GIF standard default and works well for most animations. Faster delays (50 ms / 20 fps) create smoother motion; slower delays (500 ms+) are good for slideshows.',
  },
  {
    question: 'Why does my GIF look fewer colors than the original photos?',
    answer: 'The GIF format is limited to a maximum of 256 colors per frame. OptiPress uses median-cut quantisation to select the best 256-color palette for each frame, which preserves perceptual quality — but photographs with subtle gradients will show some banding compared to the original JPEG or PNG.',
  },
  {
    question: 'Can I make a GIF that plays only once?',
    answer: 'Yes. Change the Loop setting to "Play Once" before clicking Generate. The GIF will play through all frames exactly one time and stop on the last frame. The default "Loop Forever" makes it repeat indefinitely.',
  },
  {
    question: 'Are my images uploaded to a server?',
    answer: 'No. All processing — frame loading, scaling, colour quantisation, and GIF encoding — happens entirely in your browser using the Canvas API and pure TypeScript. Your images are never sent anywhere.',
  },
  {
    question: 'Can I reorder the frames before generating?',
    answer: 'Yes. Drag any frame thumbnail to reorder it, or use the up and down arrow buttons on each card. The preview animation updates automatically to reflect the new order.',
  },
];

export const GifMakerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section gif-faq animate-fade-in-up" aria-label="Frequently asked questions about GIF creation">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="gif-faq-subtitle">Everything you need to know about making animated GIFs in your browser.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div key={i} className={`faq-item ${open ? 'open' : ''}`}
              itemScope itemProp="mainEntity" itemType="https://schema.org/Question">
              <button className="faq-trigger" onClick={() => setOpenIndex(open ? null : i)} aria-expanded={open}>
                <span itemProp="name">{item.question}</span>
                <ChevronDown size={18} className="faq-chevron" />
              </button>
              <div className="faq-content-wrapper" style={{ maxHeight: open ? '500px' : '0' }}
                itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <div className="faq-content"><p itemProp="text">{item.answer}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
