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
          50: '#fdf2f4',
          100: '#fbe6eb',
          200: '#f7d0d9',
          300: '#f0aab9',
          400: '#e3768f',
          500: '#d04d6d',
          600: '#b83253',
          700: '#992341',
          800: '#802039',
          900: '#6d1e33',
        },
        sky: {
          50: '#fdf2f4',
          100: '#fbe6eb',
          200: '#f7d0d9',
          300: '#f0aab9',
          400: '#e3768f',
          500: '#d04d6d',
          600: '#b83253',
          700: '#992341',
          800: '#802039',
          900: '#6d1e33',
        },
      },
    },
  },
  plugins: [],
};

