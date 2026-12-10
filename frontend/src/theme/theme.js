// Paleta de colores de la tienda, editable desde Admin → Configuración.
// Cada clave se guarda en StoreSettings.theme y se aplica como variable CSS.

export const DEFAULT_THEME = {
  background: '#FBF8F3',
  surface: '#FFFFFF',
  surfaceSoft: '#F6EFE9',
  primary: '#382923',
  primaryHover: '#261C18',
  textMuted: '#7D6E65',
  border: '#EBE0D6',
  accent: '#BF775D',
  alert: '#B81D24',
};

// Etiquetas para el editor del admin, en el orden en que se muestran.
export const THEME_FIELDS = [
  { key: 'background', label: 'Fondo principal', help: 'Fondo de todas las páginas.' },
  { key: 'surface', label: 'Tarjetas y modales', help: 'Fondo de tarjetas, carrito y ventanas.' },
  { key: 'surfaceSoft', label: 'Fondo suave', help: 'Bloques destacados y estados hover.' },
  { key: 'primary', label: 'Color primario', help: 'Botones, títulos y textos destacados.' },
  { key: 'primaryHover', label: 'Primario (hover)', help: 'Botones al pasar el mouse.' },
  { key: 'textMuted', label: 'Texto secundario', help: 'Descripciones, precios tachados y ayudas.' },
  { key: 'border', label: 'Bordes', help: 'Líneas divisorias y bordes de inputs.' },
  { key: 'accent', label: 'Acento', help: 'Detalles decorativos y etiquetas.' },
  { key: 'alert', label: 'Alerta / ofertas', help: 'Stock bajo, descuentos y avisos urgentes.' },
];

// Paletas sugeridas para empezar rápido.
// Paletas sugeridas. Las cuatro pastel/oscuro vienen del diseño "Coco La Rioja —
// Tienda 3D" de Stitch (valores tomados de la pantalla).
export const THEME_PRESETS = [
  { name: 'Atelier (original)', theme: DEFAULT_THEME },
  {
    name: 'Rosa Pastel',
    theme: { background: '#FCF8F7', surface: '#FFFFFF', surfaceSoft: '#F6E8EB', primary: '#735A5E', primaryHover: '#5C4649', textMuted: '#8E7C80', border: '#EEDFE2', accent: '#798A80', alert: '#D2607A' },
  },
  {
    name: 'Salvia Pastel',
    theme: { background: '#F6F9F6', surface: '#FFFFFF', surfaceSoft: '#E3EFE6', primary: '#4A5F52', primaryHover: '#384A3F', textMuted: '#77887C', border: '#D8E6DC', accent: '#E5B7C1', alert: '#C2525F' },
  },
  {
    name: 'Lavanda Pastel',
    theme: { background: '#F9F7FC', surface: '#FFFFFF', surfaceSoft: '#ECE7F6', primary: '#5E5280', primaryHover: '#483E66', textMuted: '#857C99', border: '#E3DDF0', accent: '#B9A8E0', alert: '#C9506B' },
  },
  {
    name: '3D Oscuro',
    theme: { background: '#141216', surface: '#1F1C22', surfaceSoft: '#2A262E', primary: '#F3D5DD', primaryHover: '#FBE7EC', textMuted: '#A99FA6', border: '#37323C', accent: '#9CC5AE', alert: '#F07A8C' },
  },
];

const HEX = /^#[0-9a-fA-F]{6}$/;

export const normalizeTheme = (theme = {}) => {
  const out = { ...DEFAULT_THEME };
  for (const key of Object.keys(DEFAULT_THEME)) {
    const v = theme?.[key];
    if (typeof v === 'string' && HEX.test(v.trim())) out[key] = v.trim().toUpperCase();
  }
  return out;
};

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// Blanco o casi negro, el que tenga más contraste con el color dado.
export const readableOn = (hex) => (luminance(hex) > 0.4 ? '#1A1512' : '#FFFFFF');

const STORAGE_KEY = 'atelier-theme';

export const applyTheme = (theme) => {
  const t = normalizeTheme(theme);
  const root = document.documentElement.style;
  root.setProperty('--color-bg-base', t.background);
  root.setProperty('--color-surface', t.surface);
  root.setProperty('--color-surface-soft', t.surfaceSoft);
  root.setProperty('--color-text-main', t.primary);
  root.setProperty('--color-primary-hover', t.primaryHover);
  root.setProperty('--color-on-primary', readableOn(t.primary));
  root.setProperty('--color-text-muted', t.textMuted);
  root.setProperty('--color-border', t.border);
  root.setProperty('--color-accent-secondary', t.accent);
  root.setProperty('--color-accent-alert', t.alert);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.background);
  return t;
};

// Guarda la última paleta para pintarla al instante en la próxima visita
// (evita el "parpadeo" con los colores por defecto mientras carga la API).
export const cacheTheme = (theme) => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeTheme(theme))); } catch { /* sin storage */ }
};

export const loadCachedTheme = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeTheme(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};
