import React from 'react';
import './Footer.css';

/**
 * FOOTER_COLUMNS — link groups rendered in the footer grid.
 */
const FOOTER_COLUMNS = [
  {
    title: 'Products',
    links: ['Whey Isolate', 'Plant Protein', 'Pre-Workout', 'Creatine', 'BCAAs'],
  },
  {
    title: 'Company',
    links: ['About Us', 'Careers', 'Lab Reports', 'Sustainability', 'Press'],
  },
  {
    title: 'Support',
    links: ['Help Center', 'Shipping', 'Returns', 'Track Order', 'Contact'],
  },
];

/**
 * SOCIAL_LINKS — social platform icons.
 */
const SOCIAL_LINKS = [
  { label: 'Instagram', emoji: '📸' },
  { label: 'Twitter',   emoji: '🐦' },
  { label: 'YouTube',   emoji: '▶️' },
  { label: 'TikTok',    emoji: '🎵' },
];

/**
 * Footer
 * Full-width footer with brand info, navigation columns,
 * social icons, and legal links.
 */
const Footer = () => (
  <footer className="footer" role="contentinfo">
    <div className="container">
      {/* Grid */}
      <div className="footer__grid">
        {/* Brand Column */}
        <div>
          <div className="footer__brand-logo">
            <span className="footer__brand-icon" aria-hidden="true">A</span>
            <span>
              Apex <span className="text-gold">Nutrition</span>
            </span>
          </div>
          <p className="footer__brand-description">
            Premium sports nutrition engineered for athletes who refuse to
            compromise. Fuel your greatness with science-backed supplements.
          </p>
          <div className="footer__socials">
            {SOCIAL_LINKS.map(({ label, emoji }) => (
              <a
                key={label}
                href="#!"
                className="footer__social-link"
                aria-label={label}
              >
                {emoji}
              </a>
            ))}
          </div>
        </div>

        {/* Link Columns */}
        {FOOTER_COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h4 className="footer__column-title">{title}</h4>
            <nav className="footer__column-links" aria-label={`${title} links`}>
              {links.map((link) => (
                <a key={link} href="#!" className="footer__link">
                  {link}
                </a>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom Bar */}
      <div className="footer__bottom">
        <p className="footer__copyright">
          © {new Date().getFullYear()} Apex Nutrition. All rights reserved.
        </p>
        <div className="footer__legal-links">
          <a href="#!" className="footer__legal-link">Privacy Policy</a>
          <a href="#!" className="footer__legal-link">Terms of Service</a>
          <a href="#!" className="footer__legal-link">Cookie Policy</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
