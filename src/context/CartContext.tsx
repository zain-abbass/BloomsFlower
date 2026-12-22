import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
}

export interface AddToCartInput extends Omit<CartItem, 'quantity'> {
  isAvailable?: boolean;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  isDrawerOpen: boolean;
  lastAddedAt: number;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addItem: (item: AddToCartInput, quantity?: number, openDrawerAfterAdd?: boolean) => boolean;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'blooms_flower_cart_v1';
const MAX_QUANTITY = 100;

const CartContext = createContext<CartContextValue | null>(null);

function readInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CartItem =>
          Boolean(item) &&
          typeof item.productId === 'string' &&
          item.productId.trim().length > 0 &&
          typeof item.slug === 'string' &&
          typeof item.name === 'string' &&
          typeof item.price === 'number' &&
          Number.isFinite(item.price) &&
          item.price >= 0 &&
          typeof item.quantity === 'number' &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
      )
      .map((item) => ({
        ...item,
        quantity: Math.min(MAX_QUANTITY, item.quantity),
      }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [lastAddedAt, setLastAddedAt] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private-browsing errors gracefully.
    }
  }, [items]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  const addItem = useCallback(
    (item: AddToCartInput, quantity = 1, openDrawerAfterAdd = false): boolean => {
      if (item.isAvailable === false) {
        return false;
      }
      if (!Number.isFinite(item.price) || item.price < 0) {
        return false;
      }
      const parsedQty = Number.isFinite(quantity) ? Math.floor(quantity) : 1;
      if (parsedQty < 1) {
        return false;
      }
      const safeQty = Math.min(MAX_QUANTITY, parsedQty);

      setItems((prev) => {
        const existing = prev.find((entry) => entry.productId === item.productId);
        if (existing) {
          return prev.map((entry) =>
            entry.productId === item.productId
              ? {
                  ...entry,
                  name: item.name,
                  slug: item.slug,
                  price: item.price,
                  imageUrl: item.imageUrl,
                  quantity: Math.min(MAX_QUANTITY, entry.quantity + safeQty),
                }
              : entry
          );
        }
        return [
          ...prev,
          {
            productId: item.productId,
            slug: item.slug,
            name: item.name,
            price: item.price,
            imageUrl: item.imageUrl,
            quantity: safeQty,
          },
        ];
      });

      setLastAddedAt(Date.now());
      if (openDrawerAfterAdd) {
        setIsDrawerOpen(true);
      }
      return true;
    },
    []
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (!Number.isFinite(quantity)) return;
    const nextQty = Math.floor(quantity);
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((entry) => entry.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((entry) =>
        entry.productId === productId
          ? { ...entry, quantity: Math.min(MAX_QUANTITY, nextQty) }
          : entry
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((entry) => entry.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      subtotal,
      isDrawerOpen,
      lastAddedAt,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalItems,
      subtotal,
      isDrawerOpen,
      lastAddedAt,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return ctx;
}
