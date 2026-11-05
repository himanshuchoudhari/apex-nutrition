import React, { useState } from 'react';
import './Newsletter.css';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Newsletter
 * Email capture CTA with a simple inline form and gold
 * radial-glow accent behind the card.
 */
const Newsletter = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribedEmail, setSubscribedEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = email.trim();

    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    // TODO: integrate with email service (Mailchimp, ConvertKit, etc.)
    setError('');
    setSubscribedEmail(trimmed);
    setEmail('');
  };

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (error) setError('');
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

          <form className="newsletter__form" onSubmit={handleSubmit} noValidate>
            <input
              id="newsletter-email"
              className="newsletter__input"
              type="email"
              placeholder="Enter your email"
              aria-label="Email address"
              autoComplete="email"
              required
              value={email}
              onChange={handleChange}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'newsletter-error' : undefined}
            />
            <button className="btn btn-primary" type="submit">
              Subscribe
            </button>
          </form>

          {error && (
            <p
              id="newsletter-error"
              className="newsletter__message newsletter__message--error"
              role="alert"
            >
              {error}
            </p>
          )}
          <p className="newsletter__message newsletter__message--success" role="status">
            {subscribedEmail &&
              `Thanks for subscribing! Your 20% discount code is on its way to ${subscribedEmail}.`}
          </p>

          <p className="newsletter__disclaimer">
            No spam, ever. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </section>
  );
};

export default Newsletter;
