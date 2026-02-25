import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dark palette inspired by Token Terminal
        background: '#0c0c0c',
        surface: '#141414',
        'surface-elevated': '#1a1a1a',
        border: '#2a2a2a',
        muted: '#6b7280',
        accent: '#2dd4bf', // teal-400
        gain: '#2dd4bf', // teal for positive
        loss: '#f87171', // red-400
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        // Neumorphic raised shadows for main cards
        neu: '8px 8px 16px rgba(0, 0, 0, 0.4), -8px -8px 16px rgba(255, 255, 255, 0.03)',
        'neu-lg': '12px 12px 24px rgba(0, 0, 0, 0.4), -12px -12px 24px rgba(255, 255, 255, 0.03)',
        'neu-xl': '16px 16px 32px rgba(0, 0, 0, 0.4), -16px -16px 32px rgba(255, 255, 255, 0.03)',
        // Inset for inputs
        'neu-inset': 'inset 5px 5px 10px rgba(0, 0, 0, 0.3), inset -5px -5px 10px rgba(255, 255, 255, 0.02)',
        'neu-inset-lg': 'inset 8px 8px 16px rgba(0, 0, 0, 0.3), inset -8px -8px 16px rgba(255, 255, 255, 0.02)',
        // Glow effects
        'glow-accent': '0 0 20px rgba(45, 212, 191, 0.4)',
      },
    },
  },
  plugins: [],
} satisfies Config;
