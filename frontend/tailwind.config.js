export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vanilla: '#FBF8F3',
        mocha: '#382923',
        muted: '#7D6E65',
        divider: '#EBE0D6',
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'sans-serif'],
        serif: ['Playfair Display', 'Cormorant Garamond', 'serif'],
      }
    },
  },
  plugins: [],
}
