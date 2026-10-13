import { create } from 'zustand';

const API_BASE = 'http://localhost:5000/api';

const useSettingsStore = create((set, get) => ({
  // Valores por defecto mientras se carga o si falla el fetch
  freeShippingThreshold: 50000,
  flatShippingCost: 3500,
  transferDiscountPercent: 10,
  loginDiscountPercent: 5,
  storeName: 'ATELIER Boutique',
  whatsappNumber: '+54 9 11 4455-6677',
  address: 'Av. Alvear 1750, Recoleta, Buenos Aires',
  isLoaded: false,

  // Cargar configuración desde el servidor (pública, sin auth)
  fetchSettings: async () => {
    try {
      const res = await fetch(`${API_BASE}/settings`);
      if (res.ok) {
        const data = await res.json();
        set({
          freeShippingThreshold: data.freeShippingThreshold ?? 50000,
          flatShippingCost: data.flatShippingCost ?? 3500,
          transferDiscountPercent: data.transferDiscountPercent ?? 10,
          loginDiscountPercent: data.loginDiscountPercent ?? 5,
          storeName: data.storeName ?? 'ATELIER Boutique',
          whatsappNumber: data.whatsappNumber ?? '+54 9 11 4455-6677',
          address: data.address ?? 'Av. Alvear 1750, Recoleta, Buenos Aires',
          isLoaded: true
        });
      }
    } catch (err) {
      console.warn('[SettingsStore] No se pudo cargar la configuración de tienda:', err.message);
      set({ isLoaded: true }); // Usar defaults
    }
  },

  // Actualizar configuración desde admin (con token)
  saveSettings: async (updatedSettings, token) => {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(updatedSettings)
    });
    if (!res.ok) throw new Error('Error al guardar configuración');
    const data = await res.json();
    // Actualizar el store local inmediatamente
    set({
      freeShippingThreshold: data.settings.freeShippingThreshold,
      flatShippingCost: data.settings.flatShippingCost,
      transferDiscountPercent: data.settings.transferDiscountPercent,
      loginDiscountPercent: data.settings.loginDiscountPercent,
      storeName: data.settings.storeName,
      whatsappNumber: data.settings.whatsappNumber,
      address: data.settings.address
    });
    return data;
  }
}));

export default useSettingsStore;
