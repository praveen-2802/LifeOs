/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Manrope', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ivory: '#FAF9F6',
        card: '#FFFFFF',
        sand: '#F1EEE7',
        mist: '#F6F4EF',
        sage: {
          50: '#F4F6F2',
          100: '#E7ECE3',
          200: '#CFD9C9',
          300: '#B6BEA5',
          400: '#A3AE99',
          500: '#8A9B83',
          600: '#6F8168',
          700: '#586853',
          800: '#424F3E',
          900: '#2E382C',
        },
        champagne: {
          100: '#F5EEDF',
          200: '#EADFCC',
          300: '#D8C5A1',
          400: '#C5A365',
          500: '#A98A4E',
        },
        ink: {
          DEFAULT: '#292B29',
          soft: '#777872',
          faint: '#A5A69F',
        },
        line: '#E9E6DF',
        ok: '#6B9B7A',
        warn: '#C5A365',
        err: '#D47777',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(41,43,41,0.04), 0 4px 16px rgba(41,43,41,0.05)',
        lifted: '0 2px 4px rgba(41,43,41,0.05), 0 12px 32px rgba(41,43,41,0.09)',
        modal: '0 24px 64px rgba(41,43,41,0.18)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
