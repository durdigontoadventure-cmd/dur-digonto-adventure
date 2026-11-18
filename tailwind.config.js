/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#2E7D32',
          blue: '#1E88E5',
          navy: '#0D3B66',
          orange: '#F9A825',
          teal: '#00897B',
          white: '#FFFFFF',
          cloud: '#F5F7FA',
          stone: '#6B7280',
          charcoal: '#1F2937',
        }
      },
      fontFamily: {
        bn: ['"Hind Siliguri"', 'sans-serif'],
        en: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(0,0,0,0.05)',
      },
    },
  },
  plugins: [],
};