import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What image formats can I convert between?',
    answer: 'OptiPress Batch Converter supports PNG, JPG, WEBP, and AVIF as output formats, and accepts any image format as input — including PNG, JPG, WEBP, AVIF, GIF, BMP, TIFF, and ICO. Simply drop your files, choose the output format, and convert.',
  },
  {
    question: 'How many images can I convert at once?',
    answer: 'There is no hard limit — you can convert as many images as your browser can handle in memory. Practically, hundreds of images work well. All conversions run sequentially in your browser, so very large batches may take a few minutes depending on file sizes.',
  },
  {
    question: 'Why should I convert to WEBP?',
    answer: 'WEBP produces files 25–34% smaller than JPEG at equivalent quality, and 26% smaller than PNG for images without transparency. It is the recommended format for web images — supported by all modern browsers (Chrome, Firefox, Safari 14+, Edge). Use WEBP for any image you display on a website or in a web app.',
  },
  {
    question: 'What is AVIF and when should I use it?',
    answer: 'AVIF (AV1 Image File Format) is the newest image format with the best compression — typically 50% smaller than JPEG at the same perceived quality. It supports transparency, HDR, and wide colour gamuts. Use AVIF for maximum compression on modern sites. Browser support covers Chrome 85+, Firefox 93+, and Safari 16+. AVIF encoding may not be available on all browsers.',
  },
  {
    question: 'Does converting to PNG increase file size?',
    answer: 'PNG is a lossless format, so converting a JPEG to PNG will almost always increase the file size. PNG is best used for images that require transparency, sharp edges, or pixel-perfect preservation of the original data. If size is the priority, use WEBP or JPG instead.',
  },
  {
    question: 'Will converting to JPG remove transparency?',
    answer: 'Yes. JPG does not support transparency. When converting a PNG with a transparent background to JPG, OptiPress fills the transparent areas with white. If you need to preserve transparency, convert to PNG or WEBP instead.',
  },
  {
    question: 'Does any data get uploaded to a server?',
    answer: 'No — all conversion happens entirely in your browser using the Canvas API. Your images are never uploaded to any server and no data is transmitted. Your files exist only in your browser session and in the downloaded output.',
  },
  {
    question: 'How do I download all converted images at once?',
    answer: 'After conversion is complete, click the "Download ZIP" button in the action bar. All converted images are bundled into a single ZIP file named optipress_converted_[timestamp].zip, which is generated locally and downloaded immediately.',
  },
];

export const BatchConverterFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section bconv-faq animate-fade-in-up" aria-label="Frequently asked questions about batch image conversion">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="bconv-faq-subtitle">Common questions about converting images between PNG, JPG, WEBP, and AVIF.</p>
      <div className="faq-list" itemScope itemType="https://schema.org/FAQPage">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIndex === i;
          return (
            <div
              key={i}
              className={`faq-item ${open ? 'open' : ''}`}
              itemScope
              itemProp="mainEntity"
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
                itemScope
                itemProp="acceptedAnswer"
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
