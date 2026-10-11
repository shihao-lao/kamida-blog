import React from 'react';

const Footer = () => {
  return (
    <footer className="footer mt-20">
      <div className="footer-content">
        <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
          © {new Date().getFullYear()} Kamida&apos;s Blog. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;

