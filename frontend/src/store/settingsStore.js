import { create } from 'zustand';
import { API_BASE } from '../config/api';
import { applyTheme, cacheTheme, loadCachedTheme } from '../theme/theme';

// Pintar la última paleta conocida antes de que responda la API
const initialTheme = applyTheme(loadCachedTheme() || undefined);


const useSettingsStore = create((set, get) => ({
  // Valores por defecto mientras se carga o si falla el fetch
  freeShippingThreshold: 50000,
  flatShippingCost: 3500,
  transferDiscountPercent: 10,
  loginDiscountPercent: 5,
  storeName: 'ATELIER Boutique',
  whatsappNumber: '+54 9 11 4455-6677',
  address: 'Av. Alvear 1750, Recoleta, Buenos Aires',
  theme: initialTheme,
  isLoaded: false,

  // Cargar configuración desde el servidor (pública, sin auth)
  fetchSettings: async () => {
    try {
      const res = await fetch(`${API_BASE}/settings`);
      if (res.ok) {
        const data = await res.json();
        const theme = applyTheme(data.theme);
        cacheTheme(theme);
        set({
          theme,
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

  // Vista previa en vivo desde el editor del admin (no guarda)
  previewTheme: (theme) => applyTheme(theme),
  // Volver a la paleta guardada (al salir del editor sin guardar)
  resetPreview: () => applyTheme(get().theme),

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
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Error al guardar configuración');
    }
    const data = await res.json();
    const theme = applyTheme(data.settings.theme);
    cacheTheme(theme);
    // Actualizar el store local inmediatamente
    set({
      freeShippingThreshold: data.settings.freeShippingThreshold,
      flatShippingCost: data.settings.flatShippingCost,
      transferDiscountPercent: data.settings.transferDiscountPercent,
      loginDiscountPercent: data.settings.loginDiscountPercent,
      storeName: data.settings.storeName,
      whatsappNumber: data.settings.whatsappNumber,
      address: data.settings.address,
      theme
    });
    return data;
  }
}));

export default useSettingsStore;
