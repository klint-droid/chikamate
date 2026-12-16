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
        kenburns: {
          '0%': { transform: 'scale(1.04) translate(0%, 0%)' },
          '100%': { transform: 'scale(1.18) translate(-2.5%, -1.5%)' },
        },
        drift: {
          '0%': { transform: 'translateY(0) translateX(0)', opacity: '0' },
          '10%': { opacity: '0.9' },
          '90%': { opacity: '0.7' },
          '100%': { transform: 'translateY(-110vh) translateX(30px)', opacity: '0' },
        },
        bob: {
          '0%, 100%': { transform: 'translateY(0) rotate(-4deg)' },
          '50%': { transform: 'translateY(-14px) rotate(4deg)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(250%)' },
        },
        tipIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'pop-in': 'popIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'float-up': 'floatUp 3.2s ease-out forwards',
        kenburns: 'kenburns 14s ease-in-out infinite alternate',
        drift: 'drift linear infinite',
        bob: 'bob 3.4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        'tip-in': 'tipIn 0.5s ease-out forwards',
      },
    },
  },
  plugins: [],
};
