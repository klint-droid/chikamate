/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      keyframes: {
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.8) translateY(6px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        floatUp: {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.85)' },
          '15%': { opacity: '1', transform: 'translateY(0px) scale(1.05)' },
          '85%': { opacity: '1', transform: 'translateY(-6px) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(-14px) scale(0.9)' },
        },
      },
      animation: {
        'pop-in': 'popIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'float-up': 'floatUp 3.2s ease-out forwards',
      },
    },
  },
  plugins: [],
};
