/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        periwinkle: {
          50: '#F6F7FF',
          100: '#ECEFFF',
          200: '#DCE0FA',
          300: '#C7CEFC',
          400: '#A5B1F9',
        },
        royal: {
          DEFAULT: '#2B44CC',
          hover: '#2238B0',
          deep: '#18246A',
          dark: '#141D52',
        },
        coral: {
          DEFAULT: '#F05A1F',
          hover: '#DA4B13',
          soft: '#FFF1EB',
        },
        surface: {
          DEFAULT: '#F6F7FF',
          card: '#FFFFFF',
        },
        ink: {
          DEFAULT: '#3B4266',
          dark: '#182046',
          muted: '#6B7299',
        },
        line: '#E1E5FA',
      },
      fontFamily: {
        heading: ['Manrope', 'Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(43, 68, 204, 0.08), 0 1px 3px rgba(24, 32, 70, 0.04)',
        elevated: '0 18px 40px -12px rgba(43, 68, 204, 0.16), 0 4px 12px rgba(24, 32, 70, 0.06)',
        glass: '0 20px 50px -15px rgba(43, 68, 204, 0.18)',
      },
    },
  },
  plugins: [],
};
