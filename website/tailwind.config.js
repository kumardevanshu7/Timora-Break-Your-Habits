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
        ink: '#111113',
        muted: '#6B7280',
        paper: '#FFFFFF',
        floor: '#F7F7F8',
      },
      boxShadow: {
        studio: '0 24px 60px rgba(17, 17, 19, 0.08), 0 2px 8px rgba(17, 17, 19, 0.04)',
        pill: '0 10px 30px rgba(17, 17, 19, 0.14)',
        chip: '0 8px 24px rgba(17, 17, 19, 0.06), 0 1px 2px rgba(17, 17, 19, 0.04)',
      },
    },
  },
  plugins: [],
};
