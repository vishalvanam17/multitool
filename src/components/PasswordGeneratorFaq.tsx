import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'Are the generated passwords cryptographically secure?',
    answer: 'Yes. Passwords are generated using the Web Crypto API\'s crypto.getRandomValues(), which produces cryptographically strong random values — the same method used in professional password managers. This is far superior to Math.random(), which is not suitable for security-sensitive use.',
  },
  {
    question: 'Does OptiPress store or transmit my passwords?',
    answer: 'Never. The generator runs entirely in your browser using local JavaScript. No password, setting, or fingerprint is ever sent to any server. You can even turn off your internet connection and it will continue to work perfectly.',
  },
  {
    question: 'How long should my password be?',
    answer: 'For most accounts, 16 characters with mixed uppercase, lowercase, numbers, and symbols is excellent. For high-value accounts (email, banking, password manager master password), use 24+ characters. Short passwords under 8 characters can be cracked even when complex.',
  },
  {
    question: 'What does "exclude similar characters" do?',
    answer: 'It removes characters that look visually alike in many fonts: i, I, l, L, 1, o, O, and 0. This is useful when you need to type the password manually and want to avoid confusion — for example when reading it off a screen to enter into a device.',
  },
  {
    question: 'How does the strength meter work?',
    answer: 'Strength is scored based on length and character variety. Passwords score higher for: being 8+ characters (+1), 12+ characters (+1), 16+ characters (+1), mixing uppercase and lowercase (+1), including numbers (+1), and including symbols (+1). Scores of 0–2 map to Weak, 3 to Fair, 4–5 to Strong, and 6 to Very Strong.',
  },
  {
    question: 'Can I generate multiple passwords at once?',
    answer: 'Yes — use the "How many?" selector to generate 1–10 passwords simultaneously with the same settings. Each password is independently randomized. You can copy them individually or use "Copy All" to copy the entire list to your clipboard, one per line.',
  },
  {
    question: 'Which character sets should I enable?',
    answer: 'For maximum security, enable all four: uppercase (A–Z), lowercase (a–z), numbers (0–9), and symbols (!@#$%). If your service restricts special characters, stick to uppercase + lowercase + numbers — still strong at 16+ characters. Avoid disabling lowercase, as it significantly reduces character space.',
  },
];

export const PasswordGeneratorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pwd-faq animate-fade-in-up" aria-label="Password Generator FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pwd-faq-subtitle">Everything you need to know about generating secure passwords in your browser.</p>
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
