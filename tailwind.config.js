/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        pixel: ['"Press Start 2P"', 'ui-monospace', 'monospace'],
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        lab: {
          bg: '#0b0f1a',
          panel: '#111829',
          line: '#1e2a44',
          accent: '#5ef2ff',
          accent2: '#8b5cf6',
          coin: '#ffcf4d',
          text: '#e7ecf4',
          muted: '#8d9bb5',
        },
      },
      boxShadow: {
        pixel: '0 0 0 2px #0b0f1a, 0 0 0 4px #1e2a44',
      },
      keyframes: {
        coinBounce: {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '40%': { transform: 'translateY(-6px) scale(1.15)' },
          '70%': { transform: 'translateY(0) scale(0.95)' },
        },
      },
      animation: {
        coinBounce: 'coinBounce 500ms ease',
      },
    },
  },
  plugins: [],
};
