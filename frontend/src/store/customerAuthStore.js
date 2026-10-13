import { create } from 'zustand';
import useCartStore from './cartStore';

/**
 * Verifica si un JWT (almacenado en localStorage) está expirado.
 * Retorna null si expiró o si el dato es inválido.
 */
const getValidCustomer = () => {
  try {
    const raw = localStorage.getItem('customerInfo');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.token) return null;

    // Decodificar el payload del JWT sin verificar firma (solo para checar exp en cliente)
    const [, payloadB64] = data.token.split('.');
    const payload = JSON.parse(atob(payloadB64));
    const nowSec = Math.floor(Date.now() / 1000);

    if (payload.exp && payload.exp < nowSec) {
      // Token expirado — limpiar almacenamiento
      localStorage.removeItem('customerInfo');
      return null;
    }

    return data;
  } catch {
    localStorage.removeItem('customerInfo');
    return null;
  }
};

const useCustomerAuthStore = create((set) => ({
  customer: getValidCustomer(),
  isAuthModalOpen: false,
  authModalTab: 'login', // 'login' | 'register'

  openAuthModal: (tab = 'login') => set({ isAuthModalOpen: true, authModalTab: tab }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),

  loginCustomer: (customerData) => {
    localStorage.setItem('customerInfo', JSON.stringify(customerData));
    set({ customer: customerData, isAuthModalOpen: false });
  },

  logoutCustomer: () => {
    localStorage.removeItem('customerInfo');
    useCartStore.getState().clearCart();
    set({ customer: null });
  },

  updateCustomerProfile: (updatedData) => {
    set((state) => {
      const merged = { ...state.customer, ...updatedData };
      localStorage.setItem('customerInfo', JSON.stringify(merged));
      return { customer: merged };
    });
  }
}));

export default useCustomerAuthStore;
