// Los colores de marca salen de variables CSS para que cada tienda
// pueda cambiarlos desde Admin → Configuración → Colores de la marca.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vanilla: 'var(--color-bg-base)',
        surface: 'var(--color-surface)',
        mocha: 'var(--color-text-main)',
        'mocha-hover': 'var(--color-primary-hover)',
        'on-primary': 'var(--color-on-primary)',
        muted: 'var(--color-text-muted)',
        divider: 'var(--color-border)',
        accent: 'var(--color-accent-secondary)',
        alert: 'var(--color-accent-alert)',
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'sans-serif'],
        serif: ['Playfair Display', 'Cormorant Garamond', 'serif'],
      }
    },
  },
  plugins: [],
}
