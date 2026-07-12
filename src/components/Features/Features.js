import React from 'react';
import './Features.css';

/**
 * FEATURES_DATA — each entry renders as a hoverable benefit card.
 */
const FEATURES_DATA = [
  {
    icon: '⚡',
    title: 'Fast Absorption',
    description:
      'Micro-filtered whey isolate delivers amino acids to your muscles within 30 minutes of consumption.',
  },
  {
    icon: '🧬',
    title: 'Pure Isolate Formula',
    description:
      '28 g of protein per scoop with zero sugar, zero fillers. Only the purest whey isolate makes the cut.',
  },
  {
    icon: '🏋️',
    title: 'Peak Performance',
    description:
      'Loaded with 6.4 g of BCAAs and glutamine to accelerate recovery and maximise muscle growth.',
  },
  {
    icon: '🌿',
    title: 'Clean Ingredients',
    description:
      'No artificial colours, no soy, no gluten. Third-party tested and certified for banned substances.',
  },
  {
    icon: '🍫',
    title: 'Amazing Taste',
    description:
      'Rich, creamy flavours developed by food scientists — protein shakes you actually look forward to.',
  },
  {
    icon: '🔬',
    title: 'Lab Verified',
    description:
      'Every batch is independently tested for purity, potency, and heavy metals. Full transparency.',
  },
];

/**
 * Features
 * Six-card grid highlighting product benefits with
 * icon, title, and description.
 */
const Features = () => (
  <section id="features" className="features" aria-label="Product benefits">
    <div className="container">
      {/* Header */}
      <div className="features__header animate-fade-in-up">
        <p className="section-label">Why Apex</p>
        <h2 className="section-title">
          Engineered for <span className="text-gold">Elite Performance</span>
        </h2>
        <p className="section-subtitle">
          Every ingredient is chosen with one purpose — helping you perform at
          your absolute best, day after day.
        </p>
      </div>

      {/* Cards Grid */}
      <div className="features__grid">
        {FEATURES_DATA.map(({ icon, title, description }, index) => (
          <article
            className={`feature-card animate-fade-in-up delay-${(index + 1) * 100}`}
            key={title}
          >
            <div className="feature-card__icon" aria-hidden="true">
              {icon}
            </div>
            <h3 className="feature-card__title">{title}</h3>
            <p className="feature-card__description">{description}</p>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default Features;
