import React, { useState, useEffect, useCallback } from 'react';
import './Navbar.css';

/**
 * NAV_LINKS — central config for navigation items.
 * Each entry maps a label to its anchor target.
 */
const NAV_LINKS = [
  { label: 'Products',     href: '#products' },
  { label: 'Benefits',     href: '#features' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact',      href: '#newsletter' },
];

/**
 * Navbar
 * Fixed top navigation with scroll-aware glass backdrop,
 * gold-accent logo, and a mobile hamburger drawer.
 */
const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  /* ---- scroll listener ---- */
  const handleScroll = useCallback(() => {
    setIsScrolled(window.scrollY > 40);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  /* ---- close mobile menu on anchor click ---- */
  const closeMobile = () => setIsMobileOpen(false);

  return (
    <nav
      id="navbar"
      className={`navbar ${isScrolled ? 'navbar--scrolled' : ''}`}
      role="navigation"
      aria-label="Primary navigation"
    >
      <div className="container navbar__inner">
        {/* Logo */}
        <a href="#hero" className="navbar__logo" aria-label="Apex Nutrition home">
          <span className="navbar__logo-icon" aria-hidden="true">A</span>
          <span>
            Apex <span className="text-gold">Nutrition</span>
          </span>
        </a>

        {/* Desktop Links */}
        <ul className="navbar__links">
          {NAV_LINKS.map(({ label, href }) => (
            <li key={href}>
              <a className="navbar__link" href={href}>
                {label}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop CTA */}
        <div className="navbar__cta">
          <button className="navbar__cart-btn" aria-label="Shopping cart">
            🛒
            <span className="navbar__cart-badge" aria-label="3 items in cart">3</span>
          </button>
          <a href="#products" className="btn btn-primary" style={{ padding: '0.65rem 1.4rem' }}>
            Shop Now
          </a>
        </div>

        {/* Hamburger Toggle */}
        <button
          className={`navbar__hamburger ${isMobileOpen ? 'navbar__hamburger--open' : ''}`}
          onClick={() => setIsMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <div
        className={`navbar__mobile-menu ${isMobileOpen ? 'navbar__mobile-menu--open' : ''}`}
        role="menu"
      >
        {NAV_LINKS.map(({ label, href }) => (
          <a
            key={href}
            className="navbar__mobile-link"
            href={href}
            role="menuitem"
            onClick={closeMobile}
          >
            {label}
          </a>
        ))}
        <a href="#products" className="btn btn-primary" onClick={closeMobile}>
          Shop Now
        </a>
      </div>
    </nav>
  );
};

export default Navbar;
