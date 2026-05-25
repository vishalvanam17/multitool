import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does AI background removal work in the browser?',
    answer: 'OptiPress uses a lightweight ONNX machine-learning model that performs semantic segmentation — it identifies the foreground subject and separates it from the background with pixel-level precision. All computation runs on your device via WebAssembly; your image is never uploaded or sent to any server.',
  },
  {
    question: 'Why does processing take time on the first use?',
    answer: 'The very first time you remove a background, OptiPress downloads the AI model files (~15 MB) from a public CDN and caches them in your browser. This is a one-time cost — on all subsequent uses the model loads from cache and processing typically finishes in a few seconds.',
  },
  {
    question: 'Is my photo kept private?',
    answer: 'Completely private. The only external request is the one-time model download from jsDelivr CDN. Your actual photos are never uploaded, never sent to any server, and never stored anywhere outside your own device. You can even use it offline after the page has loaded and the model is cached.',
  },
  {
    question: 'What image formats and sizes are supported?',
    answer: 'The background remover accepts JPEG, PNG, and WebP files. There is no enforced file-size limit, though very large images (above 10 MP) may be slower to process since inference runs on your device CPU. The output is always a PNG with full alpha-channel transparency.',
  },
  {
    question: 'Can I add a custom background color after removal?',
    answer: 'Yes. In the settings panel you can choose from Transparent (gives you a clean PNG with an alpha channel), White, Black, Light Gray, or any custom hex color using the color picker. When you download, OptiPress automatically composites your chosen background onto the result.',
  },
  {
    question: 'How accurate is the background removal?',
    answer: 'Accuracy depends on image content and contrast. The model excels at portraits, product shots, and subjects on clearly distinct backgrounds — it preserves hair, fur, and fine edges well. For complex scenes with low contrast between subject and background, some manual touch-up may be needed after export.',
  },
];

export const BgRemoverFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="faq-section bgr-faq animate-fade-in-up" aria-label="Frequently asked questions about background removal">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="bgr-faq-subtitle">Everything you need to know about free browser-based AI background removal.</p>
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
