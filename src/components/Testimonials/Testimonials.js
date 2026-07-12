import React from 'react';
import './Testimonials.css';

/**
 * TESTIMONIALS_DATA — customer reviews with ratings.
 */
const TESTIMONIALS_DATA = [
  {
    stars: 5,
    quote:
      "I've tried dozens of protein powders over the years, but Apex is on another level. The Dark Chocolate flavour is genuinely delicious and mixes like a dream — no clumps, ever.",
    name: 'Marcus Chen',
    role: 'Competitive CrossFit Athlete',
    initial: 'M',
  },
  {
    stars: 5,
    quote:
      "As a nutritionist, I recommend Apex to all my clients. The ingredient transparency is outstanding — no fillers, no sketchy extras. Just pure, clean protein.",
    name: 'Dr. Sarah Patel',
    role: 'Sports Nutritionist',
    initial: 'S',
  },
  {
    stars: 5,
    quote:
      "Since switching to Apex six months ago, my recovery time has noticeably improved. I PR'd my deadlift last week and I genuinely credit my nutrition stack.",
    name: 'James Okoro',
    role: 'Powerlifting & Strength Coach',
    initial: 'J',
  },
];

/**
 * StarRating — renders filled gold stars.
 */
const StarRating = ({ count }) => (
  <div className="testimonial-card__stars" aria-label={`${count} out of 5 stars`}>
    {Array.from({ length: count }, (_, i) => (
      <span key={i} aria-hidden="true">★</span>
    ))}
  </div>
);

/**
 * Testimonials
 * Three review cards with star rating, quote, and author info.
 */
const Testimonials = () => (
  <section id="testimonials" className="testimonials" aria-label="Customer testimonials">
    <div className="container">
      {/* Header */}
      <div className="testimonials__header animate-fade-in-up">
        <p className="section-label">Testimonials</p>
        <h2 className="section-title">
          Trusted by <span className="text-gold">Athletes</span>
        </h2>
        <p className="section-subtitle">
          Don't just take our word for it — hear from the athletes, coaches, and
          nutritionists who fuel their performance with Apex.
        </p>
      </div>

      {/* Cards */}
      <div className="testimonials__grid">
        {TESTIMONIALS_DATA.map(({ stars, quote, name, role, initial }, i) => (
          <article
            className={`testimonial-card animate-fade-in-up delay-${(i + 1) * 100}`}
            key={name}
          >
            <StarRating count={stars} />
            <blockquote className="testimonial-card__quote">"{quote}"</blockquote>
            <div className="testimonial-card__author">
              <div className="testimonial-card__avatar" aria-hidden="true">
                {initial}
              </div>
              <div>
                <p className="testimonial-card__name">{name}</p>
                <p className="testimonial-card__role">{role}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default Testimonials;
