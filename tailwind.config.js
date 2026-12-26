/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: { 50: '#fbf3f4', 100: '#f3e2e5', 200: '#e4c2c9', 400: '#9c5363', 600: '#732938', 700: '#5c1f2e', 800: '#451620', 900: '#320f17' },
        gold: { 50: '#fbf8f1', 100: '#f4ecd9', 200: '#e6d2a8', 300: '#d5b981', 400: '#c5a46d', 500: '#b08e55', 600: '#8d6f3f' },
        ivory: { 50: '#fdfbf8', 100: '#f8f4ee', 200: '#f1ebe1', 300: '#e6dcd0' },
        charcoal: { DEFAULT: '#231f20', muted: '#5b5355', soft: '#857c7e' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        blackletter: ['"Old English Text MT"', '"Cloister Black"', 'UnifrakturMaguntia', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        glass: '0 8px 32px rgba(45, 25, 30, 0.07), 0 1px 1px rgba(255,255,255,0.8) inset',
        'glass-lg': '0 24px 64px rgba(45, 25, 30, 0.12), 0 1px 1px rgba(255,255,255,0.85) inset',
        'glass-dark': '0 20px 60px rgba(20, 8, 12, 0.35)',
      },
      backdropBlur: { glass: '22px' },
    },
  },
  plugins: [],
}
