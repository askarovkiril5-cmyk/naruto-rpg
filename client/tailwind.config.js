/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      colors: {
        ninja: {
          dark: '#0e1117',
          card: '#161b22',
          accent: '#f59e0b',
          chakra: '#06b6d4',
        }
      }
    },
  },
  plugins: [],
}
