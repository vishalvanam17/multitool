import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What is the difference between Fit, Fill, Crop, and Stretch modes?',
    answer: 'Fit scales your image down until both dimensions fit inside the target box — your image will never be cropped and always stays fully visible, but may have empty space. Fill scales it up until both dimensions cover the target, centered — no empty space but edges may be slightly cut off. Crop is like Fill but lets you choose which part to keep (top, center, bottom, etc.). Stretch ignores the aspect ratio entirely and forces the image to exactly the specified dimensions, which may distort it.'
  },
  {
    question: 'How do I resize an image to exactly 1080 × 1080 pixels for Instagram?',
    answer: 'Set resize mode to Pixels, enter 1080 for both width and height, and choose Crop as the fit mode. Select Center as the crop anchor so the main subject stays centered. Then click Resize All. The output will be a perfect 1080 × 1080 square regardless of the original aspect ratio.'
  },
  {
    question: 'What does the aspect ratio lock do?',
    answer: 'When locked, changing the width automatically recalculates the height to preserve the original proportions of the first image you loaded — and vice versa. This prevents your image from looking squashed or stretched. Unlock it when you intentionally want different proportions.'
  },
  {
    question: 'Can I resize a batch of different-sized images at once?',
    answer: 'Yes. Drop as many images as you like — each one uses the same target dimensions you set. In Percentage mode, each image scales proportionally from its own original size, so a 4000 × 3000 image and a 800 × 600 image both get scaled to 50% of their respective sizes.'
  },
  {
    question: 'Does resizing reduce image quality?',
    answer: 'Scaling down (making an image smaller) always results in some quality loss, but for web use it is not perceptible. Scaling up (Stretch or Fill beyond the original size) will make the image appear softer because canvas interpolation cannot create detail that was not there. For upscaling, use the dedicated Image Upscaler tool which applies sharpening passes to recover edge detail.'
  },
  {
    question: 'Which output format should I choose?',
    answer: 'Keep Original to leave the format unchanged. Choose WEBP for the smallest file size while maintaining quality — ideal for web use. PNG for lossless transparency support. JPG for photos where you need broad compatibility and smaller size than PNG. WEBP is generally the best choice for modern web images.'
  },
  {
    question: 'What are the aspect ratio presets?',
    answer: 'The presets (1:1 Square, 16:9, 4:3, etc.) are shortcuts that calculate the correct height for your current width when Crop mode is selected. For example, clicking 16:9 with a width of 1280 will automatically set the height to 720. You can then adjust the width to any value and the ratio stays correct.'
  },
  {
    question: 'Is there a file size limit?',
    answer: 'No server-side limit — all processing happens in your browser using the Canvas API. Very large images (e.g., 50+ megapixel camera RAWs or 10,000 × 10,000 px PNGs) may take a few seconds to process and can use significant RAM. For most photos (under 25 MP), processing is nearly instant.'
  }
];

export const ImageResizerFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section irs-faq animate-fade-in-up" aria-label="Frequently asked questions about image resizing">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="irs-faq-subtitle">Everything you need to know about resizing and cropping images in-browser.</p>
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
