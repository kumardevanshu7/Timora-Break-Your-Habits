/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Fraunces"', 'Georgia', 'serif'],
      },
      colors: {
        cream: '#F7F6F2',
        ink: '#171717',
      },
      boxShadow: {
        pill: '0 8px 28px rgba(17, 24, 39, 0.08), 0 1px 3px rgba(17, 24, 39, 0.04)',
        card: '0 2px 12px rgba(17, 24, 39, 0.04)',
        fab: '0 10px 26px rgba(114, 224, 152, 0.45), 0 2px 6px rgba(17, 24, 39, 0.06)',
        saiyan: '0 0 22px rgba(251, 191, 36, 0.55), 0 0 8px rgba(253, 224, 71, 0.7)',
      },
    },
  },
  plugins: [],
};
