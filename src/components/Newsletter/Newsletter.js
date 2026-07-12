import React, { useState } from 'react';
import './Newsletter.css';

/**
 * Newsletter
 * Email capture CTA with a simple inline form and gold
 * radial-glow accent behind the card.
 */
const Newsletter = () => {
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: integrate with email service (Mailchimp, ConvertKit, etc.)
    alert(`Thanks for subscribing, ${email}!`);
    setEmail('');
  };

  return (
    <section id="newsletter" className="newsletter" aria-label="Newsletter signup">
      <div className="container">
        <div className="newsletter__card animate-fade-in-up">
          <span className="newsletter__icon" aria-hidden="true">📬</span>

          <h2 className="newsletter__title">
            Get <span className="text-gold">20% Off</span> Your First Order
          </h2>
          <p className="newsletter__description">
            Join 50,000+ athletes who get exclusive deals, early access to new
            flavours, and expert nutrition tips delivered straight to their inbox.
          </p>

          <form className="newsletter__form" onSubmit={handleSubmit}>
            <input
              id="newsletter-email"
              className="newsletter__input"
              type="email"
              placeholder="Enter your email"
              aria-label="Email address"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">
              Subscribe
            </button>
          </form>

          <p className="newsletter__disclaimer">
            No spam, ever. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </section>
  );
};

export default Newsletter;
