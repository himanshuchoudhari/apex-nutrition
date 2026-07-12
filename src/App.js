import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import Products from './components/Products';
import Testimonials from './components/Testimonials';
import Newsletter from './components/Newsletter';
import Footer from './components/Footer';

/**
 * App
 * Root component that assembles the Apex Nutrition homepage.
 * Each section is a self-contained component with its own styles.
 */
const App = () => (
  <>
    <Navbar />
    <main>
      <Hero />
      <Features />
      <Products />
      <Testimonials />
      <Newsletter />
    </main>
    <Footer />
  </>
);

export default App;
