import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartProvider } from '../../context/CartContext';
import Navbar from './Navbar';

const renderNavbar = () =>
  render(
    <CartProvider>
      <Navbar />
    </CartProvider>
  );

beforeEach(() => {
  window.localStorage.clear();
});

test('hamburger toggles the mobile menu', () => {
  renderNavbar();
  const toggle = screen.getByRole('button', { name: /toggle navigation menu/i });
  const menu = document.getElementById('mobile-menu');

  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(menu).not.toBeVisible();

  userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(menu).toBeVisible();

  userEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('Escape key closes the mobile menu', () => {
  renderNavbar();
  const toggle = screen.getByRole('button', { name: /toggle navigation menu/i });

  userEvent.click(toggle);
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('clicking a mobile link closes the menu', () => {
  renderNavbar();
  const toggle = screen.getByRole('button', { name: /toggle navigation menu/i });

  userEvent.click(toggle);
  const mobileLinks = screen.getAllByRole('link', { name: 'Testimonials' });
  userEvent.click(mobileLinks[mobileLinks.length - 1]);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('adds a glass backdrop after scrolling', () => {
  renderNavbar();
  const nav = screen.getByRole('navigation', { name: /primary navigation/i });
  expect(nav).not.toHaveClass('navbar--scrolled');

  window.scrollY = 100;
  fireEvent.scroll(window);
  expect(nav).toHaveClass('navbar--scrolled');

  window.scrollY = 0;
  fireEvent.scroll(window);
  expect(nav).not.toHaveClass('navbar--scrolled');
});

test('shows a capped cart badge for large quantities', () => {
  window.localStorage.setItem('apex-nutrition:cart', JSON.stringify({ 'dark-chocolate': 150 }));
  renderNavbar();
  expect(screen.getByTestId('cart-badge')).toHaveTextContent('99+');
  expect(screen.getByRole('button', { name: /shopping cart, 150 items/i })).toBeInTheDocument();
});
