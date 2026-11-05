# Apex Nutrition

[![CI](https://github.com/himanshuchoudhari/apex-nutrition/actions/workflows/ci.yml/badge.svg)](https://github.com/himanshuchoudhari/apex-nutrition/actions/workflows/ci.yml)

A responsive, dark-themed landing page for **Apex Nutrition**, a premium whey protein brand. Built with React 19 and plain CSS design tokens.

## Features

- **Hero** with cinematic background, floating product shot and social-proof stats
- **Benefits grid**: six feature cards highlighting the formula
- **Product cards** with nutrition facts, pricing and a working **Add to Cart**
- **Shopping cart count** in the navbar, persisted in `localStorage` so it survives reloads
- **Testimonials** with star ratings
- **Newsletter signup** with inline validation and success messaging
- **Responsive navbar** with scroll-aware glass backdrop and a mobile menu (closes on Escape)
- **Accessible by default**: semantic landmarks, visible focus rings, screen-reader announcements and `prefers-reduced-motion` support

## Tech stack

| Area      | Choice                                         |
| --------- | ---------------------------------------------- |
| UI        | React 19 (Create React App / `react-scripts`)  |
| Styling   | Plain CSS with custom-property design tokens   |
| State     | React Context (`CartContext`)                  |
| Testing   | Jest + React Testing Library                   |
| CI        | GitHub Actions (Node 20 and 22)                |

## Getting started

Requires Node.js 20 or newer.

```bash
git clone https://github.com/himanshuchoudhari/apex-nutrition.git
cd apex-nutrition
npm install
npm start
```

The app runs at [http://localhost:3000](http://localhost:3000) and reloads on save.

## Scripts

| Command           | What it does                                              |
| ----------------- | --------------------------------------------------------- |
| `npm start`       | Start the development server                              |
| `npm test`        | Run tests in interactive watch mode                       |
| `npm run test:ci` | Run all tests once with a coverage report (used in CI)    |
| `npm run build`   | Create an optimised production build in `build/`          |

## Project structure

```
src/
├── App.js                  # Assembles the page sections inside CartProvider
├── context/
│   └── CartContext.js      # Cart state, localStorage persistence, useCart hook
├── components/
│   ├── Navbar/             # Fixed nav, cart badge, mobile menu
│   ├── Hero/
│   ├── Features/
│   ├── Products/           # Product cards + Add to Cart
│   ├── Testimonials/
│   ├── Newsletter/         # Email capture with validation
│   └── Footer/
├── styles/
│   ├── variables.css       # Design tokens: colours, type scale, spacing, motion
│   └── global.css          # Reset, buttons, utilities, animations
└── assets/images/
```

Each component folder holds its `.js`, `.css` and an `index.js` re-export. Page content such as products, features and testimonials lives in data arrays at the top of each component, so you can edit copy without touching markup.

## Customising

- **Brand colours, fonts and spacing**: edit `src/styles/variables.css`.
- **Products**: edit `PRODUCTS_DATA` in `src/components/Products/Products.js`. Each product needs a unique `id`, which is used as its cart key.
- **Newsletter provider**: `handleSubmit` in `src/components/Newsletter/Newsletter.js` has a `TODO` marking where to call Mailchimp, ConvertKit or your own API.

## Roadmap

- [ ] Cart drawer listing items, quantities and subtotal
- [ ] Connect the newsletter form to an email service
- [ ] Checkout flow
- [ ] Replace placeholder footer links with real pages

## Deployment

`npm run build` outputs static files to `build/`, which can be hosted on any static host (Vercel, Netlify, GitHub Pages, etc.). See the [CRA deployment guide](https://create-react-app.dev/docs/deployment) for host-specific steps.
