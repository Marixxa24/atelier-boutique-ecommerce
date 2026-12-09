// URL base de la API. En producción se define con VITE_API_URL (ej. https://api.mitienda.com/api).
export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

// Origen del servidor (sin /api), útil para recursos estáticos.
export const API_ORIGIN = API_BASE.replace(/\/api$/, '');
