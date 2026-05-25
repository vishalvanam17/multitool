import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'What is EXIF metadata and why is it a privacy risk?',
    answer: 'EXIF (Exchangeable Image File Format) is metadata automatically embedded by your camera or phone every time you take a photo. It records the camera make and model, lens details, exposure settings, date and time, and — most critically — GPS coordinates of exactly where the photo was taken. When you share a photo on social media, by email, or in a document, this hidden data travels with it unless removed. Anyone who receives the file can extract the precise location where the photo was taken.',
  },
  {
    question: 'Does stripping EXIF degrade image quality?',
    answer: 'No — for JPEG and PNG files, OptiPress uses binary surgery rather than re-encoding. It removes the metadata marker segments from the file while leaving the compressed image data completely untouched. The resulting file is visually identical to the original. For WebP and other formats, a canvas re-export is used at 95% quality, which may cause a minor reduction in file size with imperceptible quality difference.',
  },
  {
    question: 'What metadata does OptiPress remove from JPEG files?',
    answer: 'From JPEG files, OptiPress removes: APP1 segments (EXIF data — camera model, GPS coordinates, date taken, orientation, lens settings), XMP metadata (Adobe editing history, copyright labels), APP13/IPTC data (byline, caption, copyright, keywords), APP14 Adobe metadata, and JPEG comments. The JFIF header (APP0) and ICC color profile are preserved to maintain color accuracy.',
  },
  {
    question: 'What can the GPS tag reveal about me?',
    answer: 'A GPS tag in a photo records the exact latitude and longitude where the shutter was pressed, accurate to within a few meters. A sequence of geotagged photos can reveal your home address, workplace, children\'s school, medical appointments, and travel patterns. Even a single photo shared publicly can reveal where you live if it was taken at home. Many data brokers and scrapers specifically collect GPS data from public photos.',
  },
  {
    question: 'What photo formats are supported?',
    answer: 'JPEG and JPG files are fully supported with lossless binary stripping and detailed metadata preview (camera, GPS, date, software). PNG files are supported with binary chunk removal (tEXt, zTXt, iTXt, eXIf, tIME). WebP, HEIC, AVIF, BMP, and other formats use a canvas re-export which removes all metadata. All stripping happens entirely in your browser.',
  },
  {
    question: 'Does my photo get uploaded anywhere?',
    answer: 'No. OptiPress processes your photos entirely in your browser using JavaScript ArrayBuffer operations and the Canvas API. Your photos, their metadata, and the GPS coordinates they contain are never transmitted to any server. The files exist only in your browser session. This makes OptiPress safe for sensitive photos — medical images, personal documents, location-sensitive content.',
  },
  {
    question: 'Can I strip only GPS without removing all EXIF?',
    answer: 'Currently, OptiPress removes the entire EXIF APP1 segment as a unit, which includes GPS, camera model, and all other EXIF tags together. Surgical removal of only the GPS sub-IFD while preserving all other EXIF is a more advanced operation. For most privacy use cases, removing all EXIF is the recommended approach — it eliminates all personally identifiable metadata in one step.',
  },
  {
    question: 'Why is the stripped file smaller than the original?',
    answer: 'EXIF and other metadata can add anywhere from a few kilobytes to several hundred kilobytes to a JPEG file. A typical smartphone photo from an iPhone or Samsung may contain 50–150 KB of metadata — GPS history, thumbnail images embedded in the EXIF, editing software records, and lengthy XMP XML. Removing all of this can produce a noticeable file size reduction with zero loss of visual quality.',
  },
];

export const ExifStripperFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section exif-faq animate-fade-in-up" aria-label="Frequently asked questions about EXIF metadata stripping">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="exif-faq-subtitle">How EXIF metadata exposes your privacy and how stripping protects it.</p>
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
                style={{ maxHeight: open ? '500px' : '0' }}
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
