import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'Is the meme generator completely free?',
    answer: 'Yes — OptiPress Meme Generator is 100% free with no account, no watermark, and no daily limit. All rendering happens in your browser using the Canvas API, so no image is ever uploaded to a server.'
  },
  {
    question: 'Can I use my own photo as the background?',
    answer: 'Absolutely. Click the upload area or drag and drop any JPG, PNG, or WebP image onto it. The canvas resizes to match your image aspect ratio (up to 900px wide) so nothing gets cropped or stretched.'
  },
  {
    question: 'Why does the text look blurry on my downloaded meme?',
    answer: 'This usually happens when the canvas size is small. Try uploading a higher-resolution source image, or use the Wide Dark template (900 × 450 px) for more canvas real estate. The PNG download preserves every pixel at full resolution.'
  },
  {
    question: 'What is the best font for classic meme-style text?',
    answer: 'Impact is the traditional meme font — bold condensed letterforms with strong contrast. For modern or ironic memes, Comic Sans MS is popular. If you need something more readable on complex backgrounds, try Arial Black.'
  },
  {
    question: 'How do I add an emoji to my meme?',
    answer: 'Click any emoji in the quick-insert panel below the text inputs. The emoji is inserted at the cursor position in whichever text area was focused last (the label shows "top" or "bottom"). You can also type or paste emoji directly into the text areas.'
  },
  {
    question: 'What does the Outline Width slider do?',
    answer: 'It adds a contrasting stroke around each letter. The outline is drawn at double the slider value (so the fill text appears sharp on top). Set it to 0 to disable the outline entirely, or increase it for text that needs to pop on busy backgrounds.'
  },
  {
    question: 'Should I download as PNG or JPG?',
    answer: 'Use PNG for the highest fidelity — it is lossless, so gradients, text edges, and solid colors are preserved perfectly. Use JPG if file size matters and the meme contains a photo background; JPG compresses photo content more efficiently but introduces slight ringing artifacts on sharp text edges.'
  },
  {
    question: 'Can I use these memes commercially?',
    answer: 'The generator itself places no restrictions on your output. However, if you use a photo that you did not take yourself, the copyright of that source photo still applies. Templates built into OptiPress use only generated gradients and solid colors, making them free for any use.'
  }
];

export const MemeGeneratorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section meme-faq animate-fade-in-up" aria-label="Frequently asked questions about the meme generator">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="meme-faq-subtitle">Everything you need to know about creating memes with OptiPress.</p>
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
