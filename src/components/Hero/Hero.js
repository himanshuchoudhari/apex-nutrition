import React from 'react';
import './Hero.css';
import heroBg from '../../assets/images/hero-bg.png';
import heroProduct from '../../assets/images/hero-product.png';

/**
 * STATS_DATA — hero social-proof numbers.
 */
const STATS_DATA = [
  { number: '28g',  label: 'Protein Per Scoop' },
  { number: '500K+', label: 'Happy Athletes' },
  { number: '4.9★',  label: 'Average Rating' },
];

/**
 * Hero
 * Full-viewport hero with cinematic background, floating product,
 * animated badge, and social-proof stats bar.
 */
const Hero = () => (
  <section id="hero" className="hero" aria-label="Hero banner">
    {/* Background */}
    <div className="hero__bg" aria-hidden="true">
      <img
        src={heroBg}
        alt=""
        className="hero__bg-image"
        loading="eager"
      />
      <div className="hero__bg-overlay" />
      <div className="hero__bg-grain" />
    </div>

    {/* Content */}
    <div className="container hero__content">
      {/* Left — Copy */}
      <div className="animate-fade-in-up">
        <div className="hero__badge">
          <span className="hero__badge-dot" aria-hidden="true" />
          New Formula — Now Available
        </div>

        <h1 className="hero__title">
          Fuel Your <span className="text-gold">Greatness</span>
        </h1>

        <p className="hero__description">
          Ultra-pure whey isolate engineered for peak performance. Zero sugar,
          fast absorption, and 28 g of protein in every scoop — trusted by
          500,000+ athletes worldwide.
        </p>

        <div className="hero__actions">
          <a href="#products" className="btn btn-primary">
            Shop Products →
          </a>
          <a href="#features" className="btn btn-outline">
            Learn More
          </a>
        </div>

        <div className="hero__stats">
          {STATS_DATA.map(({ number, label }) => (
            <div className="hero__stat" key={label}>
              <span className="hero__stat-number">{number}</span>
              <span className="hero__stat-label">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right — Product Visual */}
      <div className="hero__visual animate-scale-in delay-300">
        <div className="hero__product-glow" aria-hidden="true" />
        <img
          src={heroProduct}
          alt="Apex Nutrition ISO-Gold Whey protein tub"
          className="hero__product-image"
          loading="eager"
        />
      </div>
    </div>

    {/* Scroll Indicator */}
    <div className="hero__scroll-indicator" aria-hidden="true">
      <span>Scroll</span>
      <span className="hero__scroll-line" />
    </div>
  </section>
);

export default Hero;
