import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export const CART_STORAGE_KEY = 'apex-nutrition:cart';

const CartContext = createContext(null);

/**
 * Reads the saved cart from localStorage. Storage can be unavailable
 * (private mode, blocked cookies) or hold malformed data, so any failure
 * falls back to an empty cart.
 */
const loadCart = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
};

/**
 * CartProvider
 * Holds cart quantities keyed by product id and persists them
 * to localStorage so the cart survives page reloads.
 */
export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(loadCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable — cart still works for this session */
    }
  }, [items]);

  const addItem = useCallback((id) => {
    setItems((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  }, []);

  const clearCart = useCallback(() => setItems({}), []);

  const value = useMemo(() => {
    const itemCount = Object.values(items).reduce(
      (sum, qty) => sum + (Number.isFinite(qty) ? qty : 0),
      0
    );
    return { items, itemCount, addItem, clearCart };
  }, [items, addItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

/**
 * useCart — access the cart from any component inside CartProvider.
 */
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
