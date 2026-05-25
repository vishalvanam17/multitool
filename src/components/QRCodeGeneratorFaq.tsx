import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How do I create a free QR code online?',
    answer: 'Select a type from the selector above (URL, WiFi, vCard, Email, etc.), fill in the content fields, and the QR code appears instantly in the preview panel on the right. Click Download PNG to save a 1024px high-resolution image, or Download SVG for a vector file. No account, no watermark, no expiry — completely free.',
  },
  {
    question: 'What types of QR codes can I create with OptiPress?',
    answer: 'OptiPress supports 16 QR code types: URL (website link), plain Text, Email (with pre-filled subject and body), Phone, SMS, WhatsApp, vCard contact card (v3.0 format), MeCard (compact format for Asian scanners), WiFi network credentials, GPS Location, Calendar Event (iCal VCALENDAR), Twitter/X profile, Instagram, LinkedIn, YouTube, and Facebook.',
  },
  {
    question: 'Do the QR codes expire?',
    answer: 'No — never. OptiPress generates static QR codes where all data is encoded directly into the dot pattern. There is no server, redirect link, or tracking URL involved. The code works regardless of whether OptiPress is online, has unlimited scans, and will continue functioning indefinitely.',
  },
  {
    question: 'How do I create a WiFi QR code?',
    answer: 'Select "WiFi" from the Tech group in the type selector. Enter your network name (SSID), password, and security type — choose WPA/WPA2 for most modern routers. The QR code generates automatically. When someone scans it with their phone camera, they are prompted to join the network without typing the password manually. Leave the password blank for open (no-password) networks.',
  },
  {
    question: 'What is the difference between a static and a dynamic QR code?',
    answer: 'Static QR codes (like those OptiPress generates) encode data permanently in the pattern — they never expire and require no server, but changing the content means printing a new code. Dynamic QR codes store a redirect URL on a third-party server so the destination can be changed after printing; however, they require a paid monthly subscription and stop working if the service shuts down.',
  },
  {
    question: 'What size should a QR code be for printing?',
    answer: 'The minimum reliable print size is 2 × 2 cm (about 0.8 × 0.8 in) for scanning within 20 cm. For business cards and A5 flyers aim for 3 × 3 cm; for A4 posters and signage use at least 5 × 5 cm to ensure scanning from 50 cm or more. Always download as SVG from OptiPress for print — SVG is vector-based and stays perfectly sharp at any size without pixelation.',
  },
  {
    question: 'Can I add a logo to the center of a QR code?',
    answer: 'Yes. In the Customize Design panel, click "Upload Logo" and choose a PNG, JPG, or SVG file. The logo is composited into the center of the QR canvas with a white padding border. For best results, set Error Correction to H (30% recovery) before uploading — this ensures the code remains scannable even with the logo covering the central modules. The logo occupies approximately 22% of the total QR area.',
  },
  {
    question: 'Can I use colored QR codes and will they still scan?',
    answer: 'Yes. You can freely change both the foreground (dot) color and background color in the Customize panel. The key requirement is sufficient contrast — dark foreground on a light background. Avoid light-on-light or very similar brightness levels, as low-contrast QR codes fail in poor lighting conditions. Bold color combinations (e.g. deep navy on white, or dark green on cream) scan reliably with all major smartphone cameras.',
  },
  {
    question: 'What do the error correction levels L, M, Q, H mean?',
    answer: 'Error correction allows a QR code to remain scannable even if part of the pattern is physically damaged, dirty, or covered. L (Low) recovers up to 7% — produces the smallest, least dense code, best for clean digital use. M (Medium) recovers 15% — the recommended default. Q (Quartile) recovers 25% — good for outdoor signage. H (High) recovers 30% — required when adding a center logo. Higher correction levels produce a denser QR code with more modules.',
  },
  {
    question: 'Is my data private when using OptiPress?',
    answer: 'Yes, completely. All QR code generation runs entirely in your browser using JavaScript — the URLs, contact details, WiFi passwords, or any other content you enter are never transmitted to a server. OptiPress has no backend for QR generation. The encoded data exists only in your browser session and in the image file you download.',
  },
];

export const QRCodeGeneratorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section qrg-faq animate-fade-in-up" aria-label="Frequently asked questions about QR code generation">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="qrg-faq-subtitle">Everything about generating, customizing, and using QR codes for free.</p>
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
