import React from 'react';
import { useCart } from '../../context/CartContext';
import './Products.css';
import productLineup from '../../assets/images/product-lineup.png';

/**
 * PRODUCTS_DATA — product cards with nutrition stats & pricing.
 */
const PRODUCTS_DATA = [
  {
    id: 'dark-chocolate',
    emoji: '🍫',
    name: 'Dark Chocolate',
    flavor: 'Rich Cocoa Blend',
    badge: 'Best Seller',
    protein: '28g',
    sugar: '0g',
    calories: '120',
    price: '$49.99',
    originalPrice: '$64.99',
  },
  {
    id: 'creamy-vanilla',
    emoji: '🍦',
    name: 'Creamy Vanilla',
    flavor: 'Madagascar Vanilla',
    badge: 'New',
    protein: '28g',
    sugar: '0g',
    calories: '118',
    price: '$49.99',
    originalPrice: '$64.99',
  },
  {
    id: 'wild-strawberry',
    emoji: '🍓',
    name: 'Wild Strawberry',
    flavor: 'Natural Berry',
    badge: null,
    protein: '26g',
    sugar: '1g',
    calories: '122',
    price: '$47.99',
    originalPrice: '$59.99',
  },
];

/**
 * Products
 * Showcase section with a product lineup image and individual
 * purchasable product cards showing nutrition facts & price.
 */
const Products = () => {
  const { addItem } = useCart();

  return (
    <section id="products" className="products" aria-label="Our products">
      <div className="container">
        {/* Header */}
        <div className="products__header animate-fade-in-up">
          <p className="section-label">Our Products</p>
          <h2 className="section-title">
            Premium <span className="text-gold">Protein</span> Line
          </h2>
          <p className="section-subtitle">
            Three incredible flavours — same uncompromised quality. Find the one that fuels your
            fire.
          </p>
        </div>

        {/* Showcase Image */}
        <div className="products__showcase animate-scale-in">
          <img
            src={productLineup}
            alt="Apex Nutrition product lineup — Dark Chocolate, Vanilla, and Strawberry flavours"
            className="products__showcase-image"
            loading="lazy"
          />
        </div>

        {/* Product Cards */}
        <div className="products__grid">
          {PRODUCTS_DATA.map(
            (
              { id, emoji, name, flavor, badge, protein, sugar, calories, price, originalPrice },
              i,
            ) => (
              <article
                className={`product-card animate-fade-in-up delay-${(i + 1) * 100}`}
                key={id}
              >
                {badge && <span className="product-card__badge">{badge}</span>}

                <span className="product-card__emoji" aria-hidden="true">
                  {emoji}
                </span>
                <h3 className="product-card__name">{name}</h3>
                <p className="product-card__flavor">{flavor}</p>

                <div className="product-card__stats">
                  <div>
                    <span className="product-card__stat-value">{protein}</span>
                    <span className="product-card__stat-label">Protein</span>
                  </div>
                  <div>
                    <span className="product-card__stat-value">{sugar}</span>
                    <span className="product-card__stat-label">Sugar</span>
                  </div>
                  <div>
                    <span className="product-card__stat-value">{calories}</span>
                    <span className="product-card__stat-label">Calories</span>
                  </div>
                </div>

                <div className="product-card__price">
                  <span className="product-card__price-current">{price}</span>
                  <span className="product-card__price-original">{originalPrice}</span>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  aria-label={`Add ${name} to cart`}
                  onClick={() => addItem(id)}
                >
                  Add to Cart
                </button>
              </article>
            ),
          )}
        </div>
      </div>
    </section>
  );
};

export default Products;
