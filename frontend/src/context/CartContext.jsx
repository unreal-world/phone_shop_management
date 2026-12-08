import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import cartApi from '../api/cartApi';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [rawTotal, setRawTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const applyCartData = (data) => {
    setItems(data?.items || []);
    setRawTotal(data?.rawTotal || 0);
  };

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setRawTotal(0);
      return;
    }

    setLoading(true);
    try {
      const res = await cartApi.getCart();
      applyCartData(res.data?.data);
    } catch {
      setItems([]);
      setRawTotal(0);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId, quantity = 1) => {
    const res = await cartApi.addItem(productId, quantity);
    applyCartData(res.data?.data);
    return res.data;
  };

  const updateCartItem = async (productId, quantity) => {
    const res = await cartApi.updateItem(productId, quantity);
    applyCartData(res.data?.data);
    return res.data;
  };

  const removeCartItem = async (productId) => {
    const res = await cartApi.removeItem(productId);
    applyCartData(res.data?.data);
    return res.data;
  };

  const clearLocalCart = () => {
    setItems([]);
    setRawTotal(0);
  };

  const itemCount = items.reduce((sum, item) => sum + (item.quantity || 0), 0);

  return (
    <CartContext.Provider
      value={{
        items,
        rawTotal,
        itemCount,
        loading,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
