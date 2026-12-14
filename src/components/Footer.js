import React from 'react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        <p className="text-sm">
          © {new Date().getFullYear()} Kamida&apos;s Blog. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
