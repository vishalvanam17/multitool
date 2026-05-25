import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div>
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            OptiPress
          </p>
          <p>
            Secure, browser-side image compression. None of your data ever leaves your computer.
          </p>
        </div>
        <div className="footer-links">
          <a href="#privacy" className="footer-link" onClick={(e) => e.preventDefault()}>Privacy</a>
          <a href="#terms" className="footer-link" onClick={(e) => e.preventDefault()}>Terms</a>
          <a href="#about" className="footer-link" onClick={(e) => e.preventDefault()}>About</a>
        </div>
      </div>
      <div style={{ maxWidth: '1120px', margin: '1.5rem auto 0', paddingTop: '1.5rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center', opacity: 0.5, fontSize: '0.75rem' }}>
        &copy; {new Date().getFullYear()} OptiPress. Built with privacy by design.
      </div>
    </footer>
  );
};
