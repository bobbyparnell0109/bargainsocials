/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary accent — "bay" teal-green. Reads as savings + trust,
        // deliberately not the default Tailwind blue.
        bay: {
          50: '#ecfdf6',
          100: '#d1fae9',
          200: '#a7f3d6',
          300: '#6ee7bf',
          400: '#34d3a3',
          500: '#12b886',
          600: '#059f70',
          700: '#047f5c',
          800: '#06644a',
          900: '#06523e',
          950: '#022e23',
        },
        // Secondary accent — used for discount badges and "hot" signals.
        flame: {
          50: '#fff4ed',
          100: '#ffe6d5',
          200: '#ffc8aa',
          300: '#ffa274',
          400: '#ff6f3c',
          500: '#fe4a16',
          600: '#ef2f0c',
          700: '#c61f0c',
          800: '#9d1a12',
          900: '#7e1912',
          950: '#440a06',
        },
        ink: {
          50: '#f6f7f8',
          100: '#eceef1',
          200: '#d5dae1',
          300: '#b0bac7',
          400: '#8595a8',
          500: '#66778d',
          600: '#516074',
          700: '#424e5e',
          800: '#3a4350',
          900: '#343b45',
          950: '#1d222a',
        },
      },
      fontFamily: {
        sans: [
          'Inter var',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(29 34 42 / 0.05), 0 1px 8px -2px rgb(29 34 42 / 0.08)',
        pop: '0 12px 40px -8px rgb(29 34 42 / 0.25)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 150ms ease-out',
        'slide-up': 'slide-up 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
