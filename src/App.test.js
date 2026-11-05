import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeEach(() => {
  window.localStorage.clear();
});

test('renders every homepage section', () => {
  render(<App />);

  expect(screen.getByRole('navigation', { name: /primary navigation/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: /fuel your greatness/i })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: /product benefits/i })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: /our products/i })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: /customer testimonials/i })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: /newsletter signup/i })).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
});

test('adding products updates the cart count in the navbar', () => {
  render(<App />);
  const nav = screen.getByRole('navigation', { name: /primary navigation/i });

  expect(within(nav).getByRole('button', { name: /shopping cart, 0 items/i })).toBeInTheDocument();
  expect(screen.queryByTestId('cart-badge')).not.toBeInTheDocument();

  userEvent.click(screen.getByRole('button', { name: /add dark chocolate to cart/i }));
  expect(within(nav).getByRole('button', { name: /shopping cart, 1 item$/i })).toBeInTheDocument();
  expect(screen.getByTestId('cart-badge')).toHaveTextContent('1');

  userEvent.click(screen.getByRole('button', { name: /add wild strawberry to cart/i }));
  userEvent.click(screen.getByRole('button', { name: /add wild strawberry to cart/i }));
  expect(screen.getByTestId('cart-badge')).toHaveTextContent('3');
});
