import { create } from 'zustand';
import useSettingsStore from './settingsStore';

const useCartStore = create((set, get) => ({
  isOpen: false,
  isCheckoutOpen: false,
  items: JSON.parse(sessionStorage.getItem('atelier_cart') || '[]'),
  lastOrder: null,

  // UI Toggles
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  
  openCheckout: () => set({ isCheckoutOpen: true, isOpen: false }),
  closeCheckout: () => set({ isCheckoutOpen: false }),

  // Cart operations
  addItem: (item) => {
    const { items } = get();
    const existingIndex = items.findIndex(
      (i) => i.product === item.product && i.color === item.color && i.size === item.size
    );

    let newItems;
    if (existingIndex > -1) {
      newItems = items.map((i, idx) =>
        idx === existingIndex ? { ...i, quantity: i.quantity + item.quantity } : i
      );
    } else {
      newItems = [...items, item];
    }

    sessionStorage.setItem('atelier_cart', JSON.stringify(newItems));
    set({ items: newItems });
  },

  removeItem: (product, color, size) => {
    const { items } = get();
    const newItems = items.filter(
      (i) => !(i.product === product && i.color === color && i.size === size)
    );
    sessionStorage.setItem('atelier_cart', JSON.stringify(newItems));
    set({ items: newItems });
  },

  updateQuantity: (product, color, size, qty) => {
    if (qty <= 0) {
      get().removeItem(product, color, size);
      return;
    }
    const { items } = get();
    const newItems = items.map((i) =>
      i.product === product && i.color === color && i.size === size
        ? { ...i, quantity: qty }
        : i
    );
    sessionStorage.setItem('atelier_cart', JSON.stringify(newItems));
    set({ items: newItems });
  },

  clearCart: () => {
    sessionStorage.removeItem('atelier_cart');
    set({ items: [] });
  },

  setLastOrder: (order) => set({ lastOrder: order }),

  // Computations — usan settingsStore para valores dinámicos
  getSubtotal: () => {
    const { items } = get();
    return items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  },

  getShippingCost: () => {
    const subtotal = get().getSubtotal();
    if (subtotal === 0) return 0;
    const { freeShippingThreshold, flatShippingCost } = useSettingsStore.getState();
    return subtotal >= freeShippingThreshold ? 0 : flatShippingCost;
  },

  getMissingForFreeShipping: () => {
    const subtotal = get().getSubtotal();
    const { freeShippingThreshold } = useSettingsStore.getState();
    return Math.max(0, freeShippingThreshold - subtotal);
  },

  getTotalItemsCount: () => {
    const { items } = get();
    return items.reduce((sum, item) => sum + item.quantity, 0);
  },

  /**
   * Descuento de bienvenida del 5% — solo se aplica si:
   * 1. El usuario está logeado
   * 2. loginDiscountUsed === false (nunca lo usó antes)
   * discountJustApplied se activa en la sesión actual cuando acaba de logearse por primera vez.
   */
  getMemberDiscount: (isLoggedIn, loginDiscountUsed) => {
    // Si no está logeado → sin descuento
    if (!isLoggedIn) return 0;
    // Si ya usó el descuento en un login anterior → sin descuento
    if (loginDiscountUsed) return 0;
    const subtotal = get().getSubtotal();
    const { loginDiscountPercent } = useSettingsStore.getState();
    return Math.round(subtotal * (loginDiscountPercent / 100));
  }
}));

export default useCartStore;
