import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How are color harmonies calculated?',
    answer: 'Each harmony is based on classical color theory using the HSL (Hue, Saturation, Lightness) color model. The seed color\'s hue is rotated around the color wheel by specific angles — for example, analogous colors are ±30° and ±60° from the seed, while complementary is exactly 180°. Lightness and saturation are kept consistent to maintain visual cohesion.',
  },
  {
    question: 'What is the difference between analogous and monochromatic?',
    answer: 'Analogous colors share nearby hues on the color wheel (adjacent colors), producing naturally harmonious, low-contrast palettes. Monochromatic palettes use a single hue but vary the lightness — from dark shades to light tints — keeping everything in one color family. Analogous offers more variety; monochromatic offers more consistency.',
  },
  {
    question: 'Which harmony works best for UI design?',
    answer: 'For most UIs, analogous or monochromatic palettes are safest — they feel cohesive and professional. Complementary palettes (opposite hues) work well for call-to-action contrast. Triadic and tetradic are better suited for playful, vibrant designs. Split-complementary gives high contrast with more balance than straight complementary.',
  },
  {
    question: 'How do I use the CSS Variables export in my project?',
    answer: 'Copy the CSS export and paste it inside your root stylesheet or a :root block. You can then reference colors with var(--color-1), var(--color-2), etc. Rename them to something meaningful for your project — e.g. --color-primary, --color-accent — before using them in production.',
  },
  {
    question: 'What do HSL values mean?',
    answer: 'HSL stands for Hue (0–360°, the color angle on the wheel), Saturation (0–100%, how vivid vs. grey), and Lightness (0–100%, from black to white). HSL is more intuitive than HEX or RGB because you can adjust any one dimension independently — for example, making a color lighter without changing its hue.',
  },
  {
    question: 'Can I start from a specific brand color?',
    answer: 'Yes — type any valid 6-digit hex code directly into the hex input field, or click the color swatch to open the browser color picker. The palette regenerates instantly as you adjust the seed color. This makes it easy to build a full palette around an existing brand color.',
  },
  {
    question: 'Does this tool store my colors or palette data?',
    answer: 'No. Everything runs entirely in your browser. No color data, palette history, or preferences are ever sent to a server. Refreshing the page resets to the default seed — there is no account or cloud storage.',
  },
];

export const ColorPaletteGeneratorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section cpg-faq animate-fade-in-up" aria-label="Color Palette Generator FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="cpg-faq-subtitle">Everything you need to know about generating color palettes from color theory.</p>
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
