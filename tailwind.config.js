/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  safelist: ['btn', 'btn-primary', 'btn-secondary', 'btn-ghost', 'btn-blue', 'btn-danger', 'choice'],
  theme: {
    extend: {
      colors: {
        navy: { 900: '#131f24', 800: '#1c2b33', 700: '#24373f' },
        brand: { 500: '#58cc02', 600: '#46a302' },
        violet: { soft: '#ce82ff' },
        duo: { blue: '#1cb0f6', blueDark: '#1899d6', red: '#ff4b4b', redDark: '#ea2b2b', orange: '#ff9600', gold: '#ffc800', goldDark: '#e5b400', purple: '#ce82ff' },
      },
      keyframes: { bob: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } }, pop: { '0%': { transform: 'scale(.8)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } } },
      animation: { bob: 'bob 1.4s ease-in-out infinite', pop: 'pop .25s ease-out' },
    },
  },
  plugins: [],
};
