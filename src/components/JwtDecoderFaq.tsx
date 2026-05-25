import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What is a JSON Web Token (JWT)?',
    answer: 'A JWT is a compact, URL-safe token format used for securely transmitting information between parties. It consists of three Base64URL-encoded parts separated by dots: a Header (algorithm and token type), a Payload (claims like issuer, subject, and expiration), and a Signature (cryptographic verification hash).',
  },
  {
    question: 'Can this tool verify JWT signatures?',
    answer: 'This tool decodes and inspects the JWT structure (header and payload) without requiring a secret key. It shows the signature algorithm and raw signature data, and checks whether the token has expired based on the exp claim. Full cryptographic verification requires the server\'s secret key, which should never be shared client-side.',
  },
  {
    question: 'Is it safe to paste my JWT token here?',
    answer: 'Yes. The entire decoding process runs 100% offline inside your browser. Your JWT token is never sent to any server. However, remember that JWTs often contain sensitive information — avoid sharing them in public channels regardless of where you decode them.',
  },
  {
    question: 'What are common JWT claims like iat, exp, and sub?',
    answer: 'iat (Issued At) is the Unix timestamp when the token was created. exp (Expiration Time) is when the token expires. sub (Subject) identifies the principal (usually a user ID). iss (Issuer) identifies who created the token. aud (Audience) specifies the intended recipient. These are all standard registered claims defined in RFC 7519.',
  },
];

export const JwtDecoderFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="JWT Decoder FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about decoding and inspecting JWT tokens.</p>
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
