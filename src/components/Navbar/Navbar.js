import React, { useState, useEffect, useCallback } from 'react';
import { useCart } from '../../context/CartContext';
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
  const { itemCount } = useCart();

  /* ---- scroll listener ---- */
  const handleScroll = useCallback(() => {
    setIsScrolled(window.scrollY > 40);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  /* ---- close mobile menu on Escape ---- */
  useEffect(() => {
    if (!isMobileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen]);

  /* ---- close mobile menu on anchor click ---- */
  const closeMobile = () => setIsMobileOpen(false);

  const cartLabel = `Shopping cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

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
          <button type="button" className="navbar__cart-btn" aria-label={cartLabel}>
            <span aria-hidden="true">🛒</span>
            {itemCount > 0 && (
              <span className="navbar__cart-badge" aria-hidden="true" data-testid="cart-badge">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </button>
          <span className="sr-only" role="status">
            {itemCount > 0 ? cartLabel : ''}
          </span>
          <a href="#products" className="btn btn-primary navbar__shop-btn">
            Shop Now
          </a>
        </div>

        {/* Hamburger Toggle */}
        <button
          type="button"
          className={`navbar__hamburger ${isMobileOpen ? 'navbar__hamburger--open' : ''}`}
          onClick={() => setIsMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileOpen}
          aria-controls="mobile-menu"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <div
        id="mobile-menu"
        className={`navbar__mobile-menu ${isMobileOpen ? 'navbar__mobile-menu--open' : ''}`}
        hidden={!isMobileOpen}
      >
        {NAV_LINKS.map(({ label, href }) => (
          <a
            key={href}
            className="navbar__mobile-link"
            href={href}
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
