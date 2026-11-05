import { act, render, renderHook } from '@testing-library/react';
import { CART_STORAGE_KEY, CartProvider, useCart } from './CartContext';

const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;

beforeEach(() => {
  window.localStorage.clear();
});

test('starts empty and counts added items per product', () => {
  const { result } = renderHook(() => useCart(), { wrapper });
  expect(result.current.itemCount).toBe(0);

  act(() => {
    result.current.addItem('dark-chocolate');
    result.current.addItem('dark-chocolate');
    result.current.addItem('creamy-vanilla');
  });

  expect(result.current.items).toEqual({ 'dark-chocolate': 2, 'creamy-vanilla': 1 });
  expect(result.current.itemCount).toBe(3);
});

test('persists the cart to localStorage and restores it', () => {
  const first = renderHook(() => useCart(), { wrapper });
  act(() => first.result.current.addItem('wild-strawberry'));
  expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY))).toEqual({
    'wild-strawberry': 1,
  });
  first.unmount();

  const second = renderHook(() => useCart(), { wrapper });
  expect(second.result.current.itemCount).toBe(1);
});

test('clearCart empties the cart', () => {
  const { result } = renderHook(() => useCart(), { wrapper });
  act(() => result.current.addItem('dark-chocolate'));
  act(() => result.current.clearCart());
  expect(result.current.itemCount).toBe(0);
});

test.each(['not json', '[1,2,3]', 'null'])('ignores malformed saved data: %s', (saved) => {
  window.localStorage.setItem(CART_STORAGE_KEY, saved);
  const { result } = renderHook(() => useCart(), { wrapper });
  expect(result.current.itemCount).toBe(0);
});

test('useCart throws a helpful error outside CartProvider', () => {
  const Consumer = () => {
    useCart();
    return null;
  };
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  expect(() => render(<Consumer />)).toThrow(/within a CartProvider/);
  spy.mockRestore();
});
