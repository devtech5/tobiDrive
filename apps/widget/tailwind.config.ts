import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'primary-btn': 'var(--color-btn)',
        'primary-icon': 'var(--color-icon)',
        'primary-text': 'var(--color-text)',
        'primary-bg': 'var(--color-bg)',
      },
      fontFamily: {
        widget: 'var(--font-family)',
      },
    },
  },
  plugins: [],
} satisfies Config
