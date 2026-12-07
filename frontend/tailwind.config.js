/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#334155', // Slate 700
          foreground: '#FFFFFF',
          hover: '#1E293B',   // Slate 800
        },
        secondary: {
          DEFAULT: '#475569', // Slate 600
          foreground: '#FFFFFF',
        },
        accent: {
          DEFAULT: '#0F172A', // Slate 900
          foreground: '#FFFFFF',
          hover: '#1E293B',   // Slate 800
        },
        background: '#F1F5F9', // Slate 100
        foreground: '#0F172A', // Slate 900
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#0F172A',
        },
        muted: {
          DEFAULT: '#E2E8F0', // Slate 200
          foreground: '#475569', // Slate 600
        },
        border: '#CBD5E1',    // Slate 300
        destructive: {
          DEFAULT: '#DC2626',
          foreground: '#FFFFFF',
        },
        ring: '#475569',      // Slate 600
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'sm': '0 1px 2px rgba(15,23,42,0.06)',
        'md': '0 4px 6px rgba(15,23,42,0.08)',
        'lg': '0 10px 15px rgba(15,23,42,0.1)',
        'xl': '0 20px 25px rgba(15,23,42,0.12)',
      },
    },
  },
  plugins: [],
};
