import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    question: 'How does the offline Video Compressor work?',
    answer: 'The compressor loads your video and draws each frame onto an HTML5 canvas at your selected resolution. It then captures this canvas stream and compiles it along with the audio track into a new compressed container using the browser\'s native MediaRecorder API. This utilizes your computer\'s hardware-accelerated video encoders for high-speed, local compression.',
  },
  {
    question: 'Is my video sent to any server for compression?',
    answer: 'No. The entire compression process takes place offline directly inside your web browser\'s memory. Your video file is never uploaded to the internet, ensuring 100% privacy and security for sensitive documents, recordings, or personal clips.',
  },
  {
    question: 'Why does the compression take as long as the video length?',
    answer: 'Because the MediaRecorder API records the video stream in real-time as it plays, the process runs at the speed of the video playback. To make this as convenient as possible, we mute the video so it compresses silently in the background while you navigate other tabs.',
  },
  {
    question: 'Which compression formats are supported?',
    answer: 'Supported formats depend on your web browser. Chrome and Firefox support highly efficient WebM (VP8/VP9) formats, while Safari and iOS devices support MP4 (H.264). The tool automatically detects your browser\'s capabilities and presents the best options.',
  },
  {
    question: 'How do target bitrates and quality presets affect file size?',
    answer: 'Video bitrate determines how much data is spent per second of video. Choosing a "Low" preset reduces both resolution and bitrate, creating a much smaller file at the cost of some visual sharpness. "High" preset maintains maximum clarity but yields a larger output file. You can also customize the resolution and bitrate manually to meet specific size targets.',
  },
  {
    question: 'Why doesn\'t the output file size match my target size exactly?',
    answer: 'The browser\'s video encoder determines how to distribute data based on the complexity of the video (motion, color variations, etc.). The target size calculation serves as a guidance value for the encoder\'s bitrate; the final compressed size may vary slightly depending on how the encoder compresses the visual patterns.',
  },
];

export const VideoCompressorFaq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="faq-section pdfm-faq animate-fade-in-up" aria-label="Video Compressor FAQ">
      <h2 className="faq-title">Frequently Asked Questions</h2>
      <p className="pdfm-faq-subtitle">Everything you need to know about compressing video files locally in your browser.</p>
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
